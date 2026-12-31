/* Y코인 상점 · loaded only by an explicit shop request. */
(function () {
  'use strict';
  const Y=window.YG, S=Y && Y.shop;
  if(!S || !S.__x || S.__x.ov || /[?&]overlay=1(?:&|$)/.test(location.search)) return;
  const X=S.__x, Z=S.__x3, B=X.bridge;
  // Miniature only. Live and overlay scoreboards have separate rules.
  const scoreSheet=typeof document!=='undefined' && document.getElementById?.('ysk-sbs');
  if (scoreSheet && !scoreSheet.textContent) scoreSheet.textContent=`/* shop card sample: scoreboard skins (scoreboards thread). Team colours are fixed sample colours. */
.sh-sbst { --hc: #d71920; --ac: #1d4ed8; --bg: #1a1030; --tb: #0e1422; --pl: rgba(14,20,34,.92); --dg: #fff; --tk: #fff;
  position: relative; display: inline-flex; align-items: center; width: 150px; height: 44px; padding: 0 6px; border-radius: 8px; overflow: hidden; background: var(--bg); font-weight: 900; isolation: isolate; }
.sh-sbst .t { --c: var(--hc); flex: 1; height: 24px; display: grid; place-items: center; font-style: normal; font-size: 10px; letter-spacing: .04em; color: var(--tk); background: var(--tb); border-radius: 4px 0 0 4px; }
.sh-sbst .t.a { --c: var(--ac); border-radius: 0 4px 4px 0; }
.sh-sbst .d { width: 20px; height: 30px; display: grid; place-items: center; font-size: 19px; color: var(--dg); background: var(--pl); }
.sh-sbst em { width: 12px; height: 30px; background: var(--pl); position: relative; } .sh-sbst em::after { content: ""; position: absolute; left: 3px; top: 11px; width: 6px; height: 6px; border-radius: 50%; background: #e5e7eb; }
.sh-sbst u { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
/* basic looks */
.sh-sbst.k-base { --bg: linear-gradient(135deg, #2a1748, #120a24);  }
.sh-sbst.k-base .t.a { background: radial-gradient(ellipse 60% 90% at 20% 50%, color-mix(in srgb, var(--c) 50%, transparent), transparent); }
.sh-sbst.k-minimal { --bg: #f4f6fb; --tb: transparent; --tk: #0b1020; --pl: transparent; --dg: #0b1020; box-shadow: inset 0 0 0 1px #d5dbe6; }
.sh-sbst.k-gloss {  --pl: linear-gradient(180deg, #3b2a6e, #1a1036); }
.sh-sbst.k-slim .t, .sh-sbst.k-slim .d, .sh-sbst.k-slim em { height: 18px; } .sh-sbst.k-slim { --tb: #111827; --pl: #f4f6fb; --dg: #0b1020; } .sh-sbst.k-slim .t { box-shadow: inset 3px 0 0 var(--c); }
.sh-sbst.k-split .t { height: 32px; background: var(--c); font-style: italic; } .sh-sbst.k-split { --pl: transparent; }
.sh-sbst.k-flat {  --pl: #14161c; }
.sh-sbst.k-bcast { --tb: linear-gradient(180deg, #1b2438, #0c1222); --pl: #fff; --dg: #0b1020; } .sh-sbst.k-bcast .t { box-shadow: inset 4px 0 0 var(--c); } .sh-sbst.k-bcast .t.a { box-shadow: inset -4px 0 0 var(--c); }
/* animated */
@keyframes shSk { from { transform: translateY(0); } to { transform: translateY(var(--sy, 20px)); } }
@keyframes shBl { 50% { opacity: .3; } }
.sh-sbst.k-arcade { --bg: #0d0b24;  --pl: #000; --dg: #ffe066; font-family: ui-monospace, Consolas, monospace; } .sh-sbst.k-arcade .d { text-shadow: 2px 2px 0 #e0306a; } .sh-sbst.k-arcade u { background: radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1.5px 1.5px at 70% 70%, #81e6ff, transparent); animation: shBl 1s steps(1) infinite; }
.sh-sbst.k-neon { --bg: #0a0414; --tb: transparent; --pl: transparent; --dg: #fff; } .sh-sbst.k-neon .t { box-shadow: inset 0 0 0 1.5px var(--c), 0 0 6px var(--c); border-radius: 5px; } .sh-sbst.k-neon .d { text-shadow: 0 0 6px #ff3df2, 0 0 12px #ff3df2; animation: shBl 2.4s infinite; } .sh-sbst.k-neon .d.a { text-shadow: 0 0 6px #2bf0ff, 0 0 12px #2bf0ff; }
.sh-sbst.k-led { --bg: #07080a; --tb: #050505; --pl: #050505; --dg: #ffb21e; --tk: #ffcf5a; font-family: ui-monospace, Consolas, monospace; } .sh-sbst.k-led .d { text-shadow: 0 0 6px #ff9500; }
.sh-sbst.k-synth { --bg: linear-gradient(180deg, #1a0638, #b8236b 70%, #ff8a3d); --tb: rgba(20,4,40,.8); --pl: rgba(14,2,30,.85); --dg: #8fc7ff; } .sh-sbst.k-synth u { top: 60%; background: linear-gradient(90deg, rgba(255,80,220,.8) 1px, transparent 1px) 0 0 / 12px 100%, linear-gradient(0deg, rgba(255,80,220,.8) 1px, transparent 1px) 0 0 / 100% 6px; --sy: 6px; animation: shSk .6s linear infinite; }
.sh-sbst.k-chrome { --tb: linear-gradient(180deg, #f6f8fb, #8b939e 50%, #d5dae1); --tk: #1b2230; --pl: linear-gradient(180deg, #4b525d, #14171c 50%, #3a404a); }
.sh-sbst.k-flame { --bg: radial-gradient(120% 90% at 50% 130%, #c42204, #2a0703 70%); --tb: #2a0a05; --pl: #3a0c04; --dg: #ffb21e; } .sh-sbst.k-flame u { top: auto; height: 16px; background: radial-gradient(6px 14px at 15% 100%, #ffb21e, transparent), radial-gradient(7px 16px at 45% 100%, #ff5a1f, transparent), radial-gradient(6px 13px at 75% 100%, #ffd23e, transparent); animation: shBl .7s infinite; }
.sh-sbst.k-storm { --bg: linear-gradient(180deg, #2a3348, #0a0d16); --tb: #151a28; --pl: #0f1420; --dg: #f4f8ff; } .sh-sbst.k-storm u { top: -20px; background: repeating-linear-gradient(105deg, transparent 0 8px, rgba(170,200,255,.3) 8px 9px, transparent 9px 18px); animation: shSk .5s linear infinite; }
.sh-sbst.k-holo { --bg: #06182e; --tb: rgba(10,30,60,.6); --pl: rgba(4,14,32,.6); --dg: #f2feff; } .sh-sbst.k-holo u { background: linear-gradient(100deg, rgba(255,0,200,.25), rgba(0,255,240,.25), rgba(255,240,0,.2)) 0 0 / 300% 100%; animation: shBl 3s infinite; }
.sh-sbst.k-night { --bg: radial-gradient(90% 70% at 50% 130%, #14532d, #050914 70%);  --pl: #0f1b33; } .sh-sbst.k-night u { background: linear-gradient(160deg, rgba(255,252,230,.35), transparent 40%), linear-gradient(200deg, rgba(255,252,230,.35), transparent 40%); animation: shBl 3s infinite; }
.sh-sbst.k-aurora { --bg: linear-gradient(180deg, #030a1a, #0b2433); --tb: rgba(4,16,32,.7); --pl: rgba(3,12,26,.7); --dg: #f2fffb; } .sh-sbst.k-aurora u { background: linear-gradient(180deg, transparent, rgba(52,255,170,.45) 40%, rgba(120,140,255,.35) 60%, transparent); animation: shBl 4s infinite; }
.sh-sbst.k-gold { --bg: #120c02; --tb: #2a1d06; --tk: #ffe7a3; --pl: linear-gradient(180deg, #fff1b8, #f2c94c 30%, #b8841c 62%, #e7b84a); --dg: #4a3104; }
.sh-sbst.k-champ { --bg: radial-gradient(80% 120% at 50% 0%, #1e3a8a, #050d26);  --pl: linear-gradient(180deg, #fff6d0, #f2c94c 35%, #b8841c); --dg: #1e2a5a; } .sh-sbst.k-champ u { top: -20px; background: linear-gradient(#f2c94c, #f2c94c) 15% 20% / 3px 5px no-repeat, linear-gradient(#e11d48, #e11d48) 55% 60% / 3px 5px no-repeat, linear-gradient(#38bdf8, #38bdf8) 85% 30% / 3px 5px no-repeat, linear-gradient(#fff, #fff) 35% 80% / 3px 5px no-repeat; animation: shSk 1.6s linear infinite; }
.sh-sbst.k-cosmic { --bg: radial-gradient(1px 1px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 80% 60%, #c7d2fe, transparent), #05030f; --tb: #1e0b46; --pl: radial-gradient(#7c3aed, #0b0620); }
.sh-sbst.k-dragon { --bg: linear-gradient(180deg, #0b0b10, #14080a); --tb: #160606; --pl: #2a0a05; --dg: #ffb21e; --tk: #ffe3c4; } .sh-sbst.k-dragon u { top: auto; height: 14px; background: radial-gradient(70% 100% at 50% 100%, rgba(255,80,0,.6), transparent); animation: shBl 1.2s infinite; }
.sh-sbst.k-base .t { --tb: radial-gradient(ellipse 60% 90% at 80% 50%, color-mix(in srgb, var(--c) 50%, transparent), transparent); }
.sh-sbst.k-gloss .t { --tb: linear-gradient(180deg, color-mix(in srgb, var(--c) 80%, #fff), var(--c) 50%, color-mix(in srgb, var(--c) 70%, #000)); }
.sh-sbst.k-flat .t { --tb: var(--c); }
.sh-sbst.k-arcade .t { --tb: var(--c); }
.sh-sbst.k-night .t { --tb: var(--c); }
.sh-sbst.k-champ .t { --tb: var(--c); }
@media (prefers-reduced-motion: reduce) { .sh-sbst u, .sh-sbst .d { animation: none !important; } }
/* round 3 + rarity runners (전설 gold, 신화 prism) */
.sh-sbst.k-glitch { --bg: #07040f; --tb: #120a22; --pl: #000; } .sh-sbst.k-glitch .d { text-shadow: 2px 0 0 #ff00c8, -2px 0 0 #00fff0; animation: shBl 1.3s steps(1) infinite; }
.sh-sbst.k-sakura { --bg: linear-gradient(180deg, #3a1530, #c05a86); --tb: #ffe3ef; --tk: #5a1a3a; --pl: #5a1a3a; } .sh-sbst.k-sakura u { top: -20px; background: radial-gradient(3px 2px at 20% 30%, #ffc4dd 98%, transparent), radial-gradient(3px 2px at 70% 60%, #fff 98%, transparent), radial-gradient(3px 2px at 45% 85%, #ff9cc6 98%, transparent); animation: shSk 2s linear infinite; }
.sh-sbst.k-ice { --bg: radial-gradient(120% 80% at 50% 0%, #1e5a86, #0a1f33); --tb: rgba(220,245,255,.2); --pl: linear-gradient(180deg, #e6f8ff, #aadcf5); --dg: #0a2d4a; } .sh-sbst.k-ice u { top: -20px; background: radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1.5px 1.5px at 75% 70%, #fff, transparent); animation: shSk 2.4s linear infinite; }
.sh-sbst.k-scarf { --bg: #0b1426; --pl: #fff; --dg: #0b1020; } .sh-sbst.k-scarf .t { border-radius: 4px; } .sh-sbst.k-scarf u { top: auto; height: 8px; background: repeating-linear-gradient(90deg, #d71920 0 8px, #fff 8px 11px, #1d4ed8 11px 19px, #fff 19px 22px); }
.sh-sbst.k-galaxy { --bg: radial-gradient(60% 120% at 50% 50%, #1e1145, #05030f 70%); --tb: rgba(20,10,50,.75); --pl: radial-gradient(#3b1d7a, #0b0620); --dg: #fde68a; } .sh-sbst.k-galaxy u { background: conic-gradient(from 0deg, transparent, rgba(167,139,250,.5), transparent 30%, rgba(244,114,182,.4) 55%, transparent 70%); animation: shSpin 4s linear infinite; scale: 3; }
.sh-sbst.k-phoenix { --bg: radial-gradient(60% 130% at 50% 40%, #7a1a04, #0b0202); --tb: #2a0a05; --tk: #fff1b8; --pl: #3a0c04; --dg: #ffd23e; } .sh-sbst.k-phoenix u { background: repeating-conic-gradient(rgba(255,178,30,.25) 0 8deg, transparent 8deg 18deg); animation: shSpin 8s linear infinite; scale: 3; }
@keyframes shSpin { to { rotate: 360deg; } }
.sh-sbst:is(.k-aurora, .k-gold, .k-champ, .k-galaxy) { box-shadow: 0 0 0 2px #f2c94c, 0 0 10px rgba(242,201,76,.5); }
.sh-sbst:is(.k-cosmic, .k-dragon, .k-phoenix) { box-shadow: 0 0 0 2px #fff, 0 0 0 4px #ff3df2, 0 0 14px rgba(167,139,250,.7); }
.sh-sbst.k-eclipse { --bg: radial-gradient(circle at 50% 50%, #020205 0 12px, #fffbe8 13px 15px, rgba(255,248,220,.35) 16px 30px, #020205 31px); --tb: #0a0a12; --tk: #fffbe8; --pl: rgba(2,2,5,.75); box-shadow: 0 0 0 2px #fffbe8, 0 0 16px rgba(255,255,255,.7); }
.sh-sbst.k-eclipse u { background: repeating-conic-gradient(rgba(255,248,220,.5) 0 2deg, transparent 2deg 9deg); -webkit-mask: radial-gradient(circle, transparent 0 14px, #000 16px, transparent 40px); mask: radial-gradient(circle, transparent 0 14px, #000 16px, transparent 40px); animation: shSpin 10s linear infinite; }
`;


  const feature={}, slots=['ovfjc','ovpp','ovtop','ovgoal','cap','ovother'];
  // fm-only-v1: old 중계 items that the new web windows don't wear (jacob 12-22: keep, mark as FM-inside only)
  function fmOnly(cat,id){ if(id==='base' || Y.single?.(cat,id) || /^(manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(id)) return false; if(cat==='ovtop') return true; if(/^(bcast|sprint|folio|orbit)$/.test(id)) return /^(ovset|cap|ovfjc|ovgoal|ovpp|ovother)$/.test(cat); return false; }
  const families=['manga','arcade','depart','najeon','jersey','alley','snack','bill','groovy','crst','hanji','pure','dlab','metro','isle','nova','fcut','term','note','pixel','knit','docu','tifo','tick','duel','frost','medal','debut','bcast','sprint','folio','orbit'];
  const split=key=>[key.split('.')[0],key.slice(key.indexOf('.')+1)];
  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=n=>Number(n||0).toLocaleString('ko-KR')+' Y';
  const data=()=>Y.state && Y.state.data || {};
  const liveShop=()=>X.shop()||{};
  function price(key) {
    const [cat,id]=split(key), row=X.item(cat,id);
    const old=cat==='use' ? (Z.USE[id]||[])[0] : row && row[2]/X.CUR.per;
    return feature.price ? feature.price(key,old) : old||0;
  }


  // All amounts below the view boundary are integer ledger units.
  function ledgerDay(){
    var d = Y.state && Y.state.data || {};
    return String(d.gameDate || d.date || '');
  }
  function ledgerSeason(){
    var d = Y.state && Y.state.data || {};
    return String(d.season || ledgerDay().slice(0,4) || '?');
  }
  function ledgerStamp(s){
    var d = Y.state && Y.state.data || {};
    return [B.key(), d.career || '', d.club || '', ledgerDay(), ledgerSeason(), s.rev || 0, s.earned, s.spent];
  }
  function tx(mutator, apply){
    if (X.ov || !B.store(function(s){
      if (!s.ret4) return false;
      return mutator(s);
    })) return false;
    if (apply !== false) {
      try { X.apply(); } catch (e) { /* A saved purchase can be displayed on the next refresh. */ }
    }
    return true;
  }


  // The five sets of ovt-v3 come with a win, a title and a save scene of their own: three more scenes in their detail view.
  const FIVE=/^(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/;
  const art = (function () {
    // Local display models only. Never invoke a legacy preview, trial, wear or save path.
    const slots = ['ovfjc','ovpp','ovtop','ovgoal','cap','ovother'];
    const GOAL_FX = /^(manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick|glass|grass|block|pulse|brush|net|flood|mosaic|smoke|shutter|chant|wcup|kleague|news|arena|gift|variety|dragon|space|trophy|marquee|dancheong|wave|stained|origami|scratch|thunder|blossom|cake|s\d\d)$/;
    // shop-real-v1 (jacob 12-24 "밑에 얘들 왜 안보이지"): items whose card said the same for every design now wear their own live CSS (shSample, markup only).
    const REAL = /^(ovtop|ovpred|ovchat|ovnick|ovbadge|ovfjc|nplate|cback|ntag|jar|cpack|mcst|mcsea|mcft|mclt|mcsay|mctl|mcsub|mxp|mxf|htb|ovng|opn|cer|nxc|scb|engr|ovcard|ovsub|ovrank|ovko|ovwh|ovft)$/, KEEP = /^(ovfjc\.margin|ovchat\.(scarf|group|radio|bus|glass|forum|prog|s27|sidelight))$/;
    const ICON = /^(bmi|tl|q15|big|use)$/, CORNER = /^(frame|dbg)$/;   // the design's own sign: in the middle, or in a corner of a card that already differs
    const sets = {
      // Background, header, cell, divider, text, secondary, accent, assist, radius, canvas.
      base:   ['#161616','#1b1b1b','#222222','#383838','#ededed','#bdbdbd','#f2b134','#ededed',3,'#4b4131'],
      folio:  ['#f8fbff','#eff4fb','#e6eef7','#bdcddf','#111e33','#354963','#143f87','#006a65',4,'#45617b'],
      sprint: ['#101419','#171f27','#1e2831','#34404b','#f6f9fa','#c0cbd4','#deff48','#75ccff',2,'#374332'],
      orbit:  ['#1b162c','#271f3e','#31264b','#493a67','#faf8ff','#d8d0e7','#66f0cd','#c5a7ff',14,'#493a67'],
      bcast:  ['#0a0a0c','#111114','#18181d','#24242a','#f4f5f7','#c9ccd3','#f2b134','#9acdff',0,'#67363f'],
      // ovt-v1: the concept themes. Their tiles are real pictures (mod-ovtart.js, mod-ovtart2.js); these colours stand in until it is read.
      manga:  ['#ffffff','#ffd400','#fff3b0','#111111','#111111','#444444','#111111','#c30f1d',0,'#c8323c'],
      arcade: ['#0c0b2e','#2a2890','#1e1d66','#5a59d8','#ffffff','#c9cbff','#ffe24a','#2ee6ff',0,'#3b3aa8'],
      depart: ['#15171a','#2b2e33','#24272c','#5a6069','#ffffff','#c9ced6','#ffc61a','#ffffff',4,'#8a7434'],
      najeon: ['#1a0b0c','#24100e','#2a1512','#b88f45','#f8efdc','#e6d8bd','#e9cf8c','#8fe8d4',4,'#1f5a5c'],
      jersey: ['#fff6e4','#ecdfc4','#f6ead0','#b08a4a','#2c1015','#5c4334','#2c1015','#5c4334',10,'#7d5a4a'],
      alley:  ['#15101c','#241a33','#1c1427','#ff5fab','#f3ecff','#d5c9e6','#ffd95e','#4fdcff',12,'#3b2a55'],
      snack:  ['#fbfaf4','#ffe75e','#fff3a8','#1b1b1b','#1b1b1b','#4a4640','#b1140d','#1d4fa8',3,'#b8433c'],
      bill:   ['#f4f1e8','#e4dfd0','#ebe6d8','#161616','#161616','#4a463d','#161616','#161616',0,'#6a665c'],
      groovy: ['#fff1cf','#f7dc9f','#fbe6b6','#4a1d0c','#4a1d0c','#6b3a20','#a3350c','#17605c',14,'#1f6f6b'],
      crst:   ['#173fa6','#0f2e80','#12358f','#3560cf','#ffffff','#d3deff','#ffe08a','#d3deff',4,'#0c2563'],
      hanji:  ['#efe6d2','#e4d9c0','#e9dfc9','#17130f','#17130f','#554b3e','#a3201a','#17130f',2,'#8f826d'],
      pure:   ['#ffffff','#f2f2f4','#f6f6f7','#dcdce0','#1d1d1f','#5f5f65','#0066cc','#0066cc',8,'#f2f2f4'],
      dlab:   ['#1c0e2f','#2c1847','#341d52','#5a3a80','#ffffff','#d6c8ea','#ff6fa8','#d6c8ea',0,'#4a2560'],
      metro:  ['#ffffff','#1f4fd8','#eef1f6','#c4cad4','#14161a','#4b515a','#1f4fd8','#00794a',4,'#1f4fd8'],
      isle:   ['#f5f1f8','#5aa0ff','#ece4f1','#d9cbe0','#2a0a33','#65506e','#6a1fc0','#0b6f8f',8,'#4a8bff'],
      nova:   ['#070c47','#0a17b0','#111a78','#3546b4','#ffffff','#b4c0f5','#7ff0ff','#ffd9f2',0,'#0a12a8'],
      fcut:   ['#14181b','#0d1113','#1d2327','#323b42','#ffffff','#b6c0c7','#0fe06a','#0fe06a',4,'#0d1113'],
      term:   ['#0a0a0a','#241a09','#1d170c','#4a391b','#f1e6d3','#d9c7a4','#ffa726','#4ddb8a',0,'#241a09'],
      note:   ['#fffcf0','#33271f','#f7f1df','#ddd3b8','#23252b','#5f5948','#a3272b','#1f5f8a',3,'#33271f'],
      docu:   ['#0d0c0f','#0d0c0f','#1f1b21','#322d35','#f5f2ee','#c6c0bb','#ff8d84','#7ee2a4',8,'#141217'],
      tifo:   ['#15171d','#15171d','#242830','#3a3f4a','#f6f4ee','#c9ccd4','#f2c230','#8fd6a0',6,'#a80e24'],
      tick:   ['#f6f0e4','#a80e24','#fffdf8','#cfc5b0','#1a1917','#5b554c','#a80e24','#1f6a48',4,'#a80e24'],
      knit:   ['#fbf6ec','#a80e24','#f0e6d3','#dccfb6','#2a1a17','#5c4d46','#a80e24','#1f5f8a',4,'#a80e24'],
      pixel:  ['#14253a','#101d2c','#1b2f48','#3a4d62','#f3ead6','#c6c0a9','#ffc94d','#8fd6a0',0,'#101d2c'],
      medal:  ['#0d1f17','#0a2419','#1c2c22','#3d493c','#fff3cf','#c8c0a0','#e2b85a','#8fe0b4',0,'#0a2419'],
      debut:  ['#fffaf0','#f2bf55','#f5f0e8','#dad8d4','#16233f','#5e636d','#b93515','#1c5fb4',8,'#f2bf55'],
      duel:   ['#ffffff','#6f1020','#f4f5f5','#dadadb','#15161b','#5f6169','#a3142a','#1f4fa0',0,'#6f1020'],
      frost:  ['#ffffff','#0c2444','#f4f5f6','#d8dcdf','#0d2238','#52667c','#0a5fa8','#0a6a4e',10,'#0c2444']
    };
    const white='#f4f5f3', muted='#bac4cd', gold='#ffbc52', mint='#80d9ba', navy='#13191f', claret='#982842';
    const repeat = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('');
    const plate = (x,y,w,h,c,r=0,border='none',thick=1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${border}" stroke-width="${thick}"/>`;
    const dot = (x,y,r,c,line='none',w=1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${line}" stroke-width="${w}"/>`;
    const path = (d,line,w=1,fill='none') => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`;
    const put = (html,x=0,y=0,s=1,a=0,cls='') => `<g class="${cls}" transform="translate(${x} ${y}) scale(${s}) rotate(${a})">${html}</g>`;
    function label(x,y,str,size=16,c=white,weight=700,anchor='start',width=0) {
      const name = String(str ?? '');
      const length = Array.from(name).reduce((n,t)=>n+(/[^\x00-\xff]/.test(t)?1:/[Iil .1′]/.test(t)? .39 : .65), 0);
      const fit = width && length*size>width ? ` textLength="${width}" lengthAdjust="spacingAndGlyphs"` : '';
      return `<text x="${x}" y="${y}" dominant-baseline="central" text-anchor="${anchor}" fill="${c}" font-size="${size}" font-weight="${weight}"${fit}>${esc(name)}</text>`;
    }
    const mid = (x,y,text,s,c,w,width) => label(x,y,text,s,c,w,'middle',width);
    const end = (x,y,text,s,c,w,width) => label(x,y,text,s,c,w,'end',width);

    // our-names-v1: names in the previews come from the squad and the table of this career (app.js ourCast); nobody is made up.
    const who=i=>Y.ourCast(data()).men[i];
    const goals=()=>'시즌 '+(who(0).g+1)+'골';
    const ready=()=>Y.jos(who(3).n,'을','를')+' 준비시켜요.';
    const foes=()=>{const T=(data().table||[]).filter(r=>r&&r.team&&!r.mine).map(r=>r.team);return [T[0]||'다른 팀',T[1]||'상대 팀'];};
    function tint(id) {
      if (/night|nmatch|ice|winter|glass|tv|blue|sky|slate|chrome|light|sapph|radio|booth|storm|metal|diamond|wb|stamp|board|tabs?|navy|dial|matte/.test(id)) return '#a3d3ff';
      if (/gold|flame|phoenix|fire|stand|scarf|trophy|brass|ticket|extra|wood|cream|sunset|autumn/.test(id)) return gold;
      if (/grass|laurel|forest|chalk|emer|mint|term|lcd|pitch|laser|rain|aurora|stadium|neon/.test(id)) return mint;
      if (/pink|sakura|candy|heart|emblem|derby|kit|ref|ruby|smoke|spooky|wine|flash/.test(id)) return '#ffa6bc';
      if (/galaxy|space|myst|cosmic|prism|holo|royal|pulse|lav|vip|plasma|gem/.test(id)) return '#cbb1ff';
      return sets[id]?.[6] || '#e3e7eb';
    }
    function info(id,team) {
      const [bg,,cell,line,ink,dim,accent,,r] = sets[id] || sets.base;
      return plate(0,0,244,116,bg,r,line) + plate(0,0,4,116,claret,r/2)
        + label(17,21,'점유율',15,dim) + end(228,21,team,14,dim,750,135)
        + label(17,60,'57%',29,accent,900) + end(228,61,'43%',24,ink,750)
        + plate(17,87,211,9,line,1) + plate(17,87,120,9,accent,1)
        + (id==='bcast'?plate(0,0,244,3,accent):'');
    }

    function card(id,team,slot) {
      const [bg,head,cell,line,ink,dim,accent,assist,r]=sets[id]||sets.base;
      const folio=id==='folio', bcast=id==='bcast', orbit=id==='orbit';
      if (slot==='ovtop') return put(info(id,team),0,4,1.4);
      const names = {ovfjc:'71′   GOAL',ovpp:'선수 기록',ovgoal:'71′   득점',cap:'비서   71′',ovother:'타 구장 소식'};
      const panel=plate(0,0,342,171,bg,r,line)+plate(0,0,342,40,bcast?claret:head,r)
        + plate(0,31,342,9,bcast?claret:head) + plate(0,40,342,1,line)
        + (bcast?plate(0,0,342,3,accent):plate(0,0,6,171,claret,r/2))
        + label(21,20,names[slot],17,bcast?'#ffe09a':accent,900)
        + end(322,20,team,14,ink,750,178);
      if(slot==='ovpp') return panel + [0,1,2,3].map(i=>who(i).n).map((name,i)=>
        plate(9,43+i*31,324,30,i%2?cell:bg,r/3)+label(23,58+i*31,name,17,ink,700,'start',165)
        +end(264,58+i*31,['1골','1도움','패스 24','대기'][i],14,dim)
        +end(316,58+i*31,['8.1','7.8','7.6','–'][i],18,i?assist:accent,850)).join('');
      if(slot==='ovgoal') return panel + mid(171,87,'G O A L',43,accent,950)
        + mid(171,134,who(0).n+'   2 – 1   원정',21,ink,800,306);
      if(slot==='cap') return panel + label(21,86,ready(),25,ink,850,'start',300)
        + label(21,134,'교체 권유',16,assist) + end(319,134,who(3).no+'번',16,accent);
      if(slot==='ovother') return panel + label(18,82,'68′    득점',18,assist)
        + label(18,130,foes()[0],24,ink,850,'start',104) + mid(171,129,'1 – 0',32,accent,950) + end(318,130,foes()[1],24,ink,850,104);
      const x=folio?21:105, n=folio?287:53;
      return panel + (orbit?dot(n,96,34,claret):plate(n-33,58,66,76,claret,r))
        +mid(n,96,who(0).no,39,'#fff',950)+label(x,78,who(0).n,35,ink,950,'start',225)
        +plate(x,105,84,28,cell,r)+mid(x+42,119,goals(),15,accent,800,78)
        +label(21,151,'도움    '+who(1).n,14,assist,700,'start',300);
    }

    function real(cat,id) {
      const it=X.item(cat,id); if(!it||!X.sample) return '';
      let html=''; try { html=String(X.sample(cat,id,it)||''); } catch(e) { return ''; }
      return html&&!/class="sh-(big|chat)/.test(html) ? plate(0,0,342,171,'#12161d',9,'#ffffff22')+legacy('s2a-real r-'+cat,html,0,0,178,89,1.9214) : '';
    }
    function signed(sample,cat,id,team) {
      const sign=X.item(cat,id)?.[3]; if(typeof sign!=='string'||!sign||id==='base') return sample;
      if(CORNER.test(cat)) return sample+dot(312,26,21,'#0d1218d9','#ffffff3a')+mid(312,27,sign,23);
      const [title,sub]={bmi:['빅매치',team+'  VS  원정'],tl:['경기 기록','71′  득점  ·  '+who(0).n],q15:['15분 요약','60′ – 75′  슈팅 3'],big:['큰 목표',team],use:['다음 한 경기만','한 번 쓰기']}[cat], tone=tint(id);
      return plate(0,0,342,171,navy,9,tone,1)+plate(0,0,342,171,tone+'14',9)+mid(171,25,title,16,tone,800)+mid(171,83,sign,58)+mid(171,147,sub,18,white,800,310);
    }
    function pitch(team,mini) {
      const us=[[60,235],[126,130],[164,216],[159,315],[177,385],[297,199],[379,260],[431,347],[489,174],[619,370],[657,218]];
      const away=[[373,71],[501,123],[557,199],[513,342],[639,366],[674,282],[684,344],[704,175],[724,86],[746,224],[620,132]];
      const lines='#c7d6ac55';
      let scene = plate(22,26,756,408,'none',0,lines,2)+dot(400,230,61,'none',lines,2)
        + path('M400 26V434M22 108H148V352H22M22 176H70V284H22M22 206H8V254H22M778 108H652V352H778M778 176H730V284H778M778 206H792V254H778M148 180Q193 230 148 280M652 180Q607 230 652 280',lines,2)
        + '<path d="M619 370L657 218" fill="none" stroke="#fee09a" opacity=".65" stroke-width="2" stroke-dasharray="5 6"/>'
        + put(us.map(([x,y])=>dot(x,y,8,claret,'#ffd465',1.6)).join('')+away.map(([x,y])=>dot(x,y,8,'#d6e1ee','#aebdca',1.5)).join(''),0,0,1,0,'s2a-pins')
        + dot(657,218,16,'none','#ffffff82',2)+dot(669,207,4,white);
      if(!mini) scene += plate(19,19,196,37,'#0b151bdf',6)+plate(32,30,4,15,gold,1)
        +label(47,37,team,17,white,800,'start',152)
        +mid(657,251,who(0).n,16,white,900,150)+mid(619,396,who(1).n,15,white,800,150);
      return scene;
    }
    function shirt(num) {
      return path('M-13 -46L-26 -42L-48 -23L-35 -3L-25 -10L-26 49H26L25 -10L35 -3L48 -23L26 -42L13 -46Q0 -38 -13 -46Z','#77223d',1,'#91283e')
        +path('M-48 -23L-41 -29V-12ZM-28 -40L-18 -45V-20H-28ZM-5 -39H5V-20H-5ZM18 -45L28 -40V-20H18ZM41 -29L48 -23L41 -12ZM-25 33H-17V49H-25ZM-5 33H5V49H-5ZM17 33H25V49H17Z','none',0,'#e7b344')
        +path('M-13 -46Q0 -25 13 -46','#e7b344',3,'#391a26')+mid(0,8,num,39,'#fff4d5',950);
    }
    function album(id,team,season) {
      const covers = {index:['#19262d','#77898f','#e9e5d6'],cream:['#eee0b9','#ab8b68','#fff7dd'],leather:['#54382a','#b88e57','#e7d2a5'],carbon:['#1e2125','#5e6670','#e1e6ed'],gold:['#302410','#eacc76','#f6deb3']};
      const [bg,rim,cardBg]=covers[id]||['#2b3442','#606d82','#eff2f4'];
      const dark=id==='cream', ink=dark?'#251b10':white, stamp=dark?'#6d4323':gold;
      const year = String(season||'2027/28').replace(/^20(\d\d)[\s/~-]+(?:20)?(\d\d).*$/,'$1 / $2');
      const tabs = id==='index'?['FW','MF','DF','GK'].map((pos,i)=>
        plate(679,49+i*72,42,65,[gold,'#526579','#43655c','#756759'][i],6)
        +mid(704,81+i*72,pos,14,i?white:'#221407',900)).join(''):'';
      const cards=[0,1,2].map(i=>who(i)).map((m,i)=>put(
        plate(0,0,184,214,cardBg,5,'#fff9')+plate(7,7,170,141,'#441f2e')
        + path('M7 7H177L7 148Z','none',0,'#752639')
        + repeat(10,j=>plate(8+j*18,7,1,141,'#ffffff0d'))+repeat(8,j=>plate(7,10+j*18,170,1,'#ffffff0d'))
        +dot(92,87,72,'none','#ffffff26',1.4)+put(shirt(m.no),92,77,1.12)
        +label(13,179,m.n,20,'#211e1a',900,'start',112)+end(169,179,['8.1','7.6','7.3'][i],20,'#00634e',900),67+i*198,124)).join('');
      return tabs+plate(12,29,676,350,bg,9,rim,2)+plate(20,37,660,334,'none',6,rim)
        +plate(45,40,1,331,rim)+plate(67,103,580,1,rim)+repeat(11,i=>plate(4,49+i*30,25,6,'#c5ccca',3,'#fff9'))
        + label(67,71,team,25,ink,900,'start',406) + end(649,71,year,21,stamp,800,152)
        + cards + label(67,355,team.toUpperCase()+'    /    '+(season||'2027/28'),12,dark?'#453320':muted,650,'start',410)
        +end(649,355,'01    /    04',13,ink);
    }

    // Borrow existing local sample selectors without creating the live window or calling shSample.
    function legacy(cls,content,x,y,w,h,scale=1) {
      return put(`<foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="s2a-static ${cls}">${content}</div></foreignObject>`,x,y,scale);
    }
    function nativeBand(cat,id,team) {
      if(cat==='bg') return legacy(`sh-bg ysk-bg-${id}`,'<i></i>',0,0,342,171)
        +plate(70,56,202,60,'#0a1019df',5)+mid(171,72,team,14,white,700,192)+mid(171,99,'2 – 1    71′',22,white,900);
      if(cat==='goal') return legacy(`sh-goal ysk-goal-${id}`,'<b>GOAL</b>',17,20,154,47,2)
        +mid(171,140,'71′   '+who(0).n+'    2 – 1',20,white,900,310);
      return legacy(`sh-cap sk-${id}`,'<i></i><span><b>비서　71′</b><em>'+esc(ready())+'</em></span>',0,32,171,54,2);
    }

    function chat(cat,id,name) {
      const palette=cat==='ovchat'&&({
        scarf:['#21171f','#ffcf75','#a6caff',white],
        group:['#e8f1f8','#16507f','#852545','#102444'],
        radio:['#221c17','#ffca64','#a2caff',white],
        bus:['#101f2e','#ffdb79','#9fd0ff',white],
        glass:['#17202e','#a7e6ff','#ffbca0',white],
        forum:['#f6f8fb','#1e4f89','#912452','#12294b'],
        prog:['#f8f0dd','#84203a','#1a547f','#20283b'],
        s27:['#22171d','#ffc857','#ffae92',white],
      // end chat palettes
      })[id];
      if(Array.isArray(palette)) {
        const [panel,home,away,ink]=palette;
        let p=plate(0,0,342,171,panel,9,home,1.5)+label(20,34,name,21,home,850,'start',298)+plate(20,56,302,1,home);
        if(id==='scarf') p+=repeat(18,n=>plate(5+n*18.5,0,18.5,7,n%2?gold:claret));
        if(id==='radio') p+=repeat(34,n=>plate(5+n*10,1,1.5,n%4?5:10,home));
        if(id==='glass') p+=plate(4,4,334,163,'none',6,'#66869d');
        if(id==='group') p+=plate(119,70,190,32,'#fff',13)+plate(119,116,170,32,'#fbe7ef',13);
        if(id==='bus') p+=plate(15,57,2,103,home)+plate(11,82,10,10,home,5)+plate(11,127,10,10,home,5);
        if(id==='forum'||id==='prog') p+=plate(20,108,302,1,home+'58');
        return p+label(29,86,'서포터',18,home)+label(130,86,'스완, 한 골 더!',19,ink)+
          label(29,132,id==='forum'?'↳ 원정길':'원정길',18,away)+label(130,132,'아슬아슬해',19,ink);
      }
      const scarf=cat==='ovchat'&&id==='scarf', side=id==='sidelight', glass=id==='glass';
      const accent=side?'#ffbd65':tint(id), glow=cat==='ovchat'&&!scarf;
      let body=plate(0,0,342,171,glass?'#25323fcf':'#17181bf2',glass?16:8,glass?'#b4ccdd':'#ffffff44',1.5)
        + (scarf?repeat(12,n=>plate(5+n*28,0,28,9,n%2?gold:claret)):glow?plate(0,4,side?6:4,163,accent,2):'');
      const title={ovbadge:'내 순위',ovpred:'승부 예측',ovng:'다음 골',emote:'응원 문구'};
      body+=label(22,34,title[cat]||'팬 채팅',21,white,850)+plate(22,57,298,1,'#ffffff31');
      if(cat==='ovpred'||cat==='ovng') return body + mid(171,91,cat==='ovpred'?'오늘 경기의 결과는?':'어느 팀이 넣을까요?',20,accent,800)
        + mid(171,133,cat==='ovpred'?'홈 승     ·     무승부     ·     원정 승':'홈     /     원정',18,white);
      if(cat==='ovbadge') return body + label(22,84,'1     서포터',18)+end(319,84,'41',20)
        +plate(17,109,307,44,accent+'22',5) + label(22,131,'2     감독님',19,accent)+end(319,131,'38',20,accent);
      if(cat==='emote'){
        const list=X.item(cat,id)?.[3];
        const words=Array.isArray(list)?list:[name];
        return body+words.map((word,i)=>label(22,62+(i+.5)*100/words.length,word,Math.min(20,83/words.length),i?white:gold,720,'start',284)).join('');
      }
      const me = cat==='ovnick'||cat==='title';
      return body +label(22,85,'서포터',19,gold,800)+label(101,85,'스완, 한 골 더!',20)
        +label(22,132,me?(cat==='title'?name:'감독님'):'홈 팬',18,me?accent:mint,800,'start',me?133:72)
        +label(me?173:101,132,'패스 좋았다',20);
    }
    function caption(id) {
      const hand=id==='hand', rule=id==='rule';
      if(hand||rule) {
        return plate(0,0,342,171,rule?'#fff4da':'#fbe9bb',5,'#fff5cd')
          +repeat(7,i=>plate(0,20+24*i,342,1,'#91794a44'))+plate(33,0,1,171,'#b7443c88')
          +(hand?plate(107,-10,124,21,'#c5ac85af')+path('M55 119Q147 110 294 118','#a83924',2):'')
          +label(54,50,'비서    71′',20,'#87512b',800)
          +label(54,98,ready(),24,'#43291a',750,'start',264);
      }
      if(/^(mint|pink|lav|sky|paper|sticky|chalk|glass|wood|carbon|marble|team|team2|pixel|retro|lcd|crt|term|ticker|card|pitch|var|sakura|summer|autumn|winter|spooky|xmas|boxing|ruby|sapph|emer|fire|ice|galaxy|rainbow|diamond)$/.test(id)) return nativeBand('cap',id);
      const bg=id==='comic'?'#ffffff':id==='chat'?'#20343a':navy;
      const ink=id==='comic'?navy:white, accent=id==='comic'?'#683124':tint(id);
      return plate(0,20,342,130,bg,id==='cast'?0:15,accent,2)
        +label(19,52,'비서    71′',20,accent,800)+label(19,103,ready(),25,ink,750,'start',304);
    }
    function caseCard(id) {
      const frame={wood:'#b17e50',slab:'#768795',toploader:'#b7d2e4',onyx:'#07080a'}[id]||'#29313f';
      return put(plate(0,0,147,168,frame,7,id==='onyx'?gold:'#ffffff63',2)
        +plate(9,9,129,150,'#251d1c',4,'#f6e4bf',4)+plate(10,124,127,33,'#f3e5c8')
        +mid(74,141,who(0).n.toUpperCase(),19,'#462d18',900,118)+put(shirt(who(0).no),74,67,1.05),90,6,1,-4);
    }
    function sound(id,name) {
      return plate(0,0,342,171,navy,10,'#ffffff22')+label(20,32,'골 소리',18,muted,800)+end(323,32,name,19,white,800,221)
        +repeat(51,i=>{
          const beat=id==='tap'?Math.max(0,1-Math.min(Math.abs(i-13),Math.abs(i-36))/9):Math.abs(Math.sin((i+1)*.08*id.length));
          const h=4+beat*(29+55*Math.abs(Math.sin(i*21)));
          return plate(19+6*i,102-h/2,3,h,i<31?gold:mint,2);
        });
    }
    function code(t) { try { return Y.sbxCode(t); } catch (e) { return t.slice(0,3).toUpperCase(); } }
    function score(id,team) {
      const tower = plate(-33,-15,66,28,'#d7e6f656',2)+repeat(3,n=>path(`M-7 ${13+n*36}l14 36h-14l14 -36Z`,'#dcf0ff77',2))
        +repeat(21,n=>dot(-27+(n%7)*9,-10+Math.floor(n/7)*9,3,'#f7ffff'));
      if(id==='nmatch') return put(tower,33,30,.99,-15)+ put(tower,308,30,.99,15)
        +repeat(80,n=>dot(n*17%342,121+n*7%49,1+n%2*.3,n%3?'#ffd5847f':'#dcf0ff88'))
        +plate(20,68,302,54,'#161c29',4,'#d6e7f677',2)+plate(20,68,96,54,claret,3)+plate(226,68,96,54,'#223963',3)
        +mid(68,95,code(team),21)+mid(171,95,'2 – 1',30,white,900)+mid(274,95,'원정',20)
        +plate(136,121,70,25,'#101720',3)+mid(171,133,'71′',16,white,800);
      return put(`<foreignObject width="170" height="72"><div xmlns="http://www.w3.org/1999/xhtml" class="s2a-score"><span class="sh-sbst k-${id}"><i class="t h">${esc(code(team))}</i><b class="d h">2</b><em></em><b class="d a">1</b><i class="t a">원정</i><u></u></span></div></foreignObject>`,1,4,2)
        +mid(171,150,'71′',18,white,900);
    }
    function news(id,team) {
      const tab=id==='tab', sport=id==='sport', eve=id==='eve';
      const bg=tab?'#fbfbf8':sport?'#ffd60a':id==='pink'?'#f6dcc8':eve?'#e9e9e6':'#f6f2e5';
      const ink=tab?'#111':sport||eve?'#0b0b0b':id==='pink'?'#2b1a12':'#2d2724', x=id==='margin'?50:16;
      const band=tab||sport;
      return plate(0,0,342,171,bg,3)+(id==='margin'?put(label(0,0,'08   /   27',16,ink,850),21,35,1,90)+plate(35,10,1,151,ink):'')
        +(band?plate(x,12,326-x,42,sport?ink:'#d71920'):plate(x,56,326-x,4,ink))
        +label(x+(band?8:0),33,'오늘의 경기',22,band?bg:ink,950)+end(band?316:325,33,'스포츠',16,band?bg:ink)
        +label(x,89,team+'   2 – 1 역전승',24,eve||band?ink:claret,950,'start',325-x)
        +repeat(5,i=>plate(x,118+i*8,282-i*17,3,eve?'#767676':'#4337297a',1));
    }

    function panel(cat,id,team,name,kind) {
      const accent=tint(id), light=/note|memo|paper|prog|file|kraft|marble|poster|slip/.test(id);
      const ink=light?'#25211d':white, bg=light?'#efeadc':navy, hi=light?'#892145':accent;
      const head = (title,tag=name)=>plate(0,0,342,171,bg,9,hi,1)
        +label(17,26,title,18,hi,850,'start',151)+end(325,26,tag,15,ink,750,147)
        +plate(16,48,310,1,hi+'75');
      const stack=lines=>lines.map((str,i)=>label(17,71+i*34,str,17,ink,720,'start',306)).join('');
      if(cat==='bg'||cat==='goal') return nativeBand(cat,id,team);
      if(cat==='voice') {
        const lines={
          caster:['자, 전반 끝났습니다!','점유율 57%, 경기를 쥐고 있어요.','이대로 밀어붙이면 됩니다.'],
          busan:['감독님, 전반 괜찮았다 아이가.','점유율 57%라예.','쫌만 더 밀어보이소.'],
          butler:['전반은 잘 마무리되었습니다.','점유율은 57%입니다.','후반 준비를 도와드리겠습니다.'],
          idol:['감독님 전반 너무 잘했어요!','점유율이 무려 57%예요.','팬들 반응 대박이에요!'],
          cold:['전반 종료. 점유율 57%.','전반 xG 1.16 대 0.60.','경기 내용은 우리 쪽이 앞섭니다.'],
          sage:['공은 둥글고 흐름은 돌아온다.','전반에 공을 쥔 시간은 57%.','서두르지 마라, 후반은 우리 것이다.']
        };
        return head('전반 종료')+stack(lines[id]||['전반이 끝났어요.','우리 팀 점유율은 57%예요.','후반을 준비해요.']);
      }
      if(cat==='frame') return head('비서 사진')+dot(75,107,45,'#37455c',accent,id==='base'?1:6)
        +dot(75,93,16,'#d6dae0')+path('M47 132Q75 83 103 132Q75 156 47 132','none',0,'#d6dae0')+label(152,105,'전반이 끝났어요.',19,ink);
      if(cat==='ovfjc'&&id==='margin') return plate(0,0,342,171,'#efeee8',3)
        +plate(0,0,68,171,claret,3)+mid(34,85,'71′',26,white,950)
        +label(89,37,team,17,'#3a4247',800,'start',237)+label(89,81,who(0).n,34,'#131e26',950,'start',237)
        +label(89,132,goals()+'   ·   도움 '+who(1).n,15,'#47423f',700,'start',240);
      if(cat==='ovfjc') return plate(0,0,342,171,navy,8,accent,6)+plate(13,15,316,38,accent,2)
        +label(26,34,'71′  GOAL',18,navy,900)+end(313,34,name,16,navy,800,143)
        +label(26,90,who(0).n,31,white,950,'start',236)+end(314,90,who(0).no,32,accent,900)+label(26,137,goals()+'   ·   도움 '+who(1).n,17,white,700,'start',290);
      if(cat==='ovtop') return head('점유율')+label(18,91,'57%',30,hi,900)+end(322,91,'43%',26,ink)
        +plate(18,128,305,13,hi+'66',2)+plate(18,128,174,13,hi,2);
      if(cat==='ovcard') return head('경고 · 퇴장')+plate(19,67,22,31,'#edc53b',3)+plate(19,116,22,31,'#c73d44',3)
        +label(61,83,'38′    경고    '+who(2).no+'    '+who(2).n,19,ink,700,'start',264)+label(61,132,'81′    퇴장    11    원정',19,ink);
      if(cat==='ovsub') return head('71′   교체')+label(22,86,'IN       '+who(3).no+'    '+who(3).n,22,mint,700,'start',300)+label(22,131,'OUT   '+who(2).no+'    '+who(2).n,22,'#ffaf99',700,'start',300);
      if(cat==='ovrank'||cat==='mclt'||cat==='ltb') return head('실시간 순위')+stack(['5      '+foes()[1]+'    ·    34','6      '+team+'    ·    33    ▲2','7      '+foes()[0]+'    ·    32']);
      if(cat==='flow'||cat==='xgs'||cat==='flg') {
        const xg=cat==='xgs';
        return head(xg?'누적 xG':'경기 흐름')+repeat(4,i=>plate(16,65+24*i,310,1,'#ffffff27'))
          +`<g class="sh-flow ysk-${cat}-${id}">`
          +path(xg?'M16 138H83V113H190V95H248V72H325':'M16 121Q51 54 106 92T200 101T251 77T325 92',hi,4).replace('<path ','<path class="ln us" ')
          +path(xg?'M16 138H94V121H239V103H325':'M16 125Q75 108 121 126T212 119T325 116','#f6a4ab',3).replace('<path ','<path class="ln them" ')+'</g>'
          +(xg?'':[[106,92],[251,77]].map(([x,y])=>id==='stitch'?plate(x-1,y,2,25,white)+dot(x,y,7,navy,white,3)
            :mid(x,y,({flag:'⚑',fire:'🔥',star:'★',ball:'⚽'}[id]||'●'),21,white)).join(''))
          +label(16,151,'0′',12,ink)+mid(171,151,'45′',12,ink)+end(325,151,'90′',12,ink);
      }
      if(cat==='mcst') return head('경기 기록')+['점유율','슈팅','패스'].map((s,i)=>
        label(18,72+i*34,s,16,ink)+plate(88,68+i*34,235,9,'#fa9673',2)
        +plate(88,68+i*34,[134,104,156][i],9,hi,2)).join('');
      if(/^(mxp|mxf|rt|crown)$/.test(cat)) {
        const line=cat==='mxp'?accent:'#d5e5dc55';
        return plate(0,0,342,171,id==='poster'?'#41232e':'#123128',6,line)+plate(171,0,1,171,line)+dot(171,85,34,'none',line)
          +[[22,84],[89,22],[89,64],[89,107],[89,149],[183,42],[183,128],[239,85],[300,27],[300,85],[300,143]].map(([x,y],i)=>{
            const top=i===9;
            if(cat==='rt'){
              const rating=[7.7,6.2,5.8,7.4,7.1,7.2,7.8,6.8,7.3,8.1,7.6][i];
              const tone=rating>=8?'hi':rating>=7?'mid':rating>=6?'lo':'bad';
              return legacy('sh-rts ysk-rt-'+id,'<b class="'+tone+'">'+rating+'</b>',x-20,y-15,32,24,1.25);
            }
            if(top&&cat==='crown'&&id!=='base') return legacy('sh-crs ysk-crown-'+id,'<b>8.1</b>',x-38,y-40,76,80);
            return dot(x,y,18,top?'#e3ab4d':navy,cat==='mxf'?accent:line,2)
              +mid(x,y,[7.7,6.2,5.8,7.4,7.1,7.2,7.8,6.8,7.3,8.1,7.6][i],14,top?'#18120e':white,900);
          }).join('');
      }
      if(cat==='mcsea'||cat==='scb'||cat==='cback') return head(kind)+[0,1,2].map(i=>{const m=who(i),y=71+i*34;return label(17,y,m.no,17,ink,720)+label(47,y,m.n,17,ink,720,'start',150)+end(255,y,m.g+'골',17,ink,720)+end(325,y,m.a+'도움',17,ink,720);}).join('');
      if(cat==='dbg') return [0,1,2].map(i=>who(i).no).map((n,i)=>put(plate(-49,-68,98,136,navy,5,accent,3)+shirt(n),65+i*106,85,.93)).join('');
      if(cat==='cpack') return plate(99,3,144,166,bg,4,hi,2)+repeat(3,i=>plate(104,10+7*i,134,2,hi))
        +mid(171,64,'시즌 카드',18,ink,900)+mid(171,104,team,16,hi,750,120)+plate(104,154,134,4,hi);
      if(cat==='jar') return head('시즌 보너스')+plate(24,79,65,70,accent+'22',14,hi,3)+plate(31,68,51,12,hi,2)
        +dot(57,122,15,gold)+mid(57,122,'Y',19,navy,900)+label(117,108,'시즌 종료 시 지급',21,ink);
      if(cat==='troom'||cat==='cer'||cat==='engr') return head('우승 기록')+plate(19,147,305,5,hi,2)
        +path('M144 64H198Q195 104 180 110L179 127H191V140H151V127H163L162 110Q147 104 144 64Z',gold,2,'#c59030')
        +path('M144 72H126Q125 99 156 100M198 72H216Q217 99 186 100',gold,5);
      const events={
        mcsay:['비서',Y.jos(who(0).n,'이','가')+' 오늘 정말 좋아요. 평점 8.1'],mcsub:['교체 제안',who(2).n+'  61%  →  '+who(3).n],q15:['15분 요약','60′ – 75′     슈팅 3    유효 2'],
        mctl:['71′   득점',who(0).n+'   ·   도움 '+who(1).n],tl:['71′   득점','⚽   득점     🟨   경고     🟥   퇴장'],mcft:['경기 종료','2 – 1 승      승점 +3'],htb:['전반 종료','1 – 1      점유율 57%'],
        ovko:['킥오프',team+'    VS    원정'],bmi:['빅매치',team+'    VS    원정'],opn:['시즌 첫 일정',team+'    VS    원정'],nxc:['08. 27     경기 날',team+'    VS    원정'],
        ovwh:['경기 종료',team+'   2 – 1   원정'],ovft:['경기 종료',team+'   2 – 1   원정'],ntag:['시즌 '+(who(0).g+1)+'호','71′    '+who(0).n+'    2 – 1'],gpack:['비서   71′','골이에요! 드디어 앞서갑니다!'],
        goal:['G O A L','71′    '+who(0).n+'    2 – 1'],ovgoal:['G O A L','71′    '+who(0).n+'    2 – 1'],big:[team,name],use:['다음 경기',name],nplate:['감독님',team]
      };
      const [title,desc] = events[cat]||[team,kind];
      return head(title,name)+mid(171,107,desc,23,ink,900,300)+plate(136,142,70,3,hi,2);
    }

    // ovt-v1: the concept sets show real pictures of themselves; until their picture file is in, the drawn card stands there.
    const shot=(look,part,w=342,h=171)=>`<image href="${esc(Y.ovtArt[look][part])}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
    const topCard=(look,team)=>Y.ovtArt?.[look]?.ovtop?shot(look,'ovtop',244,122):info(look,team);
    function build(item,type='tile',slot=0,v={}) {
      const source = item || {cat:v.selected?.cat,id:'base',name:'기본'};
      const team = String(source.team || v.team || Y.state?.data?.club || 'Bradford City');
      const season = String(source.season || v.season || '2027/28');
      const stage = type==='scene'||type==='mini', small=type==='mini';
      const cat = source.cat || 'ovset';
      const id = /^[a-zA-Z0-9_-]+$/.test(source.id) ? source.id : 'base';
      const single=cat==='ovset'&&!sets[id], set=cat==='ovset'&&!single;
      const override = s=>(v.overrides||[]).find(x=>x.cat===s);
      const part = set?(slots[slot]||'ovfjc'):cat;
      const keep = stage&&set&&source.wear&&override(part);   // set-takes-all-v1: a set that is only looked at shows itself
      const look = keep?.id || id;
      const current = keep || source;
      const color=sets[look]?.[9] || tint(look)+'49';
      // shop-shelf-v1: small goods with a drawing of their own (mod-shelfart.js)
      const drawn=type!=='hero'&&shelved(cat,id)?Y.shelfArt(cat+'.'+id,{men:Y.ourCast(data()).men,c:Y.state?.data?.color,c2:Y.state?.data?.color2,name:'',season:season.slice(2),opp:Y.state?.data?.next?.[0]?.opp}):'';
      if(drawn) return '<span class="s2a-art s2a-shelf" style="background:'+((/fill="(#[0-9a-f]{3,6})"/i.exec(drawn)||[])[1]||'#1b1f27')+'" aria-hidden="true"><svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid '+(type==='tile'||type==='mini'?'slice':'meet')+'" focusable="false">'+drawn+'</svg></span>';
      const showPitch=stage&&(set||/^(ovfjc|ovpp|ovtop|ovgoal|ovother|ovrank|ovko|ovcard|ovsub|ovft|ovwh)$/.test(cat)||(cat==='cap'&&sets[id]&&id!=='base'));
      let cls=showPitch?'pitch':cat==='album'?'book':cat==='ovchat'&&id==='scarf'?'scarf':cat==='sbst'&&id==='nmatch'?'lights':cat==='ccase'&&id==='wood'?'wood':cat==='cap'&&id==='hand'?'note':'grid';
      const jpeg=(single||cat==='dth'||cat==='ltb')&&Y.shopImg?.[cat]?.[id];
      let sample='';
      if(typeof jpeg==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/.test(jpeg)){
        sample=`<image href="${esc(jpeg)}" width="342" height="171" preserveAspectRatio="xMidYMid meet"/>`;
      } else if(slots.includes(part)&&Y.ovtArt?.[look]?.[part]) sample=shot(look,part);
      else if(slots.includes(part)&&sets[look]) sample=card(look,team,part);
      else if(/^(ovchat|ovbadge|ovnick|ovpred|ovng|emote|title)$/.test(part)) sample=chat(part,look,current.name);
      else if(part==='album') sample=put(album(id,team,season),17,0,.42);
      else if(part==='cap') sample=caption(look);
      else if(part==='ccase') sample=caseCard(id);
      else if(part==='sbst') sample=score(id,team);
      else if(part==='horn') sample=sound(id,current.name);
      else if(part==='paper') sample=news(id,team);
      else sample=panel(part,look,team,current.name||'기본',current.kind||'경기 기록');
      if(type!=='hero'&&id!=='base'&&!set&&!(slots.includes(part)&&sets[look])&&(REAL.test(part)&&!KEEP.test(part+'.'+look)||part==='cap'&&/^(neon|gold|holo|comic)$/.test(look))) sample=real(part,look)||sample;
      if(type!=='hero'&&(ICON.test(part)||CORNER.test(part))) sample=signed(sample,part,look,team);
      const concept=slots.includes(part)&&/^(manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(look);
      const front=(x,y,s,angle=0)=>put(sample,x,y,s,angle,'s2a-face');
      // goalfx-v1: a bought centre goal scene is shown as itself, on the pitch. mod-goalfx.js paints the canvas after the page is in place.
      if(part==='ovgoal'&&GOAL_FX.test(look)) return '<span class="s2a-art s2a-pitch" aria-hidden="true"><svg viewBox="0 0 800 460" preserveAspectRatio="xMidYMid slice" focusable="false">'
        +pitch(team,true)+'</svg><canvas class="s2a-gx" data-gx="'+(/^s\d\d$/.test(look)?'sea" data-season="'+look.slice(1)+'/'+String((+look.slice(1)+1)%100).padStart(2,'0'):look)+'"'+(stage?' data-live="1"':'')+'></canvas></span>';
      // momentfx-v1: the same for the win, title, MOM and save scenes (mod-momentfx.js).
      const fx=/^fx(win|cup|mom|save|one)$/.test(part)&&look!=='base'?look:set&&slot>5&&FIVE.test(id)?id+'wcs'[slot-6]:'';
      if(fx) return '<span class="s2a-art s2a-pitch" aria-hidden="true"><svg viewBox="0 0 800 460" preserveAspectRatio="xMidYMid slice" focusable="false">'
        +pitch(team,true)+'</svg><canvas class="s2a-gx" data-mo="'+fx+'"'+(stage?' data-live="1"':'')+'></canvas></span>';
      let width=380, height=180, html='';
      if(type==='tile'&&concept&&Y.ovtArt?.[look]){
        // Shelf strip is about six times as wide as tall: a set lays three of its pieces side by side.
        const strip=(p,x,w)=>`<image class="s2a-face" href="${esc(Y.ovtArt[look][p])}" x="${x}" y="5" width="${w}" height="94" preserveAspectRatio="xMidYMid meet"/>`;
        cls='grid';width=set?580:260;height=104;html=set?strip('ovfjc',6,186)+strip('ovtop',198,192)+strip('ovpp',396,176):strip(part,0,260);
      } else if(type==='tile'&&set&&sets[look]&&id!=='base'){   // the older sets lay out three pieces too
        cls='grid';width=580;height=104;
        html=[['ovfjc',10],['ovtop',198],['ovpp',386]].map(([s,x])=>put(card(look,team,s),x,7,.54,0,'s2a-face')).join('');
      } else if(type==='hero'){
        cls='hero'; width=840; height=320;
        const back=plate(0,0,302,365,'#152a41',7,'#8aaec4')+label(19,52,'MATCHDAY',24,'#c4d8ed',900)+end(276,52,season,14,muted)
          +repeat(16,i=>plate(20,74+16*i,262,1,'#92acc682'));
        html=put(back,521,-20,1,9,'s2a-face')+front(401,84,1.05,-6)
          +(set?put(topCard(id,team),620,192,.81,5,'s2a-face'):'');
      } else if(type==='receipt'){
        cls='receipt';width=600;height=144;html=front(340,21,.67,-3);
      } else if(type==='compare'){
        cls='compare';width=380;height=156;html=front(149,24,.62);
      } else if(showPitch) {
        width=800; height=460;
        const topId=set&&!source.wear?id:override('ovtop')?.id || (set?id:v.currentSet?.id) || 'base';
        const pos= small?[139,170,1.49]:[35,187,1.29];
        html=pitch(team,small)+front(...pos);
        if(part==='ovfjc') html+=put(sets[topId]?topCard(topId,team):put(panel('ovtop',topId,team,topId===override('ovtop')?.id&&override('ovtop').name||undefined,'정보창'),0,0,.71),527,21,1,0,'s2a-face');
        if(keep&&!small) html+=plate(35,130,330,42,'#0d1a20e0',5)+label(50,151,keep.name+' 단품 유지',18,mint,800,'start',299);
      } else if(stage&&cat==='album') {
        width=800;height=410;html=put(album(id,team,season),41,0,1,0,'s2a-face');
      } else if(stage) {
        width=800;height=450;html=front(85,68,1.84);
      } else {
        const rings=(set||slots.includes(cat)&&sets[id])?dot(224,108,139,'none','#ffffff24',1.5)+dot(224,108,113,'none','#ffffff24',1.5):'';
        html=rings+(id==='hand'&&cat==='cap'?front(39,36,.84,-6):cat==='ccase'?front(14,7,1):cat==='sbst'?front(15,5,1):cat==='ovchat'?front(50,21,.82):front(57,23,.78));
      }
      return `<span class="s2a-art s2a-${cls}" aria-hidden="true"${concept?' data-ovt-art="'+look+'"':''} style="--s2a-color:${color}"><svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" focusable="false">${html}</svg></span>`;
    }
    // shop-room-v1: what stands on the pitch during a match, in the look that is being tried on
    build.live=(eq,team,fans)=>{
      const own=c=>eq[c]&&eq[c]!=='base'?eq[c]:'', set=eq.ovset||'base', single=(c,id)=>id&&shelved(c,id)?'<svg width="342" height="171" viewBox="0 0 300 180" preserveAspectRatio="xMidYMid '+(c==='ovchat'?'slice':'meet')+'">'+Y.shelfArt(c+'.'+id,{bare:1,men:Y.ourCast(data()).men,c:Y.state?.data?.color})+'</svg>':'', name=(c,id)=>X.item(c,id)?.[1]||'';
      const piece=c=>{const id=own(c)||set,S=own(c)&&single(c,id);return S?S: Y.ovtArt?.[id]?.[c]?shot(id,c):own(c)&&!sets[id]?REAL.test(c)&&real(c,id)||panel(c,id,team,name(c,id),''):card(id,team,c);};
      const cap=single('cap',own('cap'))||(own('cap')&&!Y.ovtArt?.[own('cap')]?/^(neon|gold|holo|comic)$/.test(own('cap'))&&real('cap',own('cap'))||caption(own('cap')):piece('cap'));
      const chatId=own('ovchat'), fourth=chatId||fans&&set==='base'?single('ovchat',chatId)||REAL.test('ovchat')&&!KEEP.test('ovchat.'+chatId)&&real('ovchat',chatId)||chat('ovchat',chatId,name('ovchat',chatId)):piece('ovfjc');
      const need=[set,'ovtop','ovpp','cap'].map(c=>own(c)||c).filter(id=>sets[id]&&id!=='base').filter((x,n,L)=>L.indexOf(x)===n);
      return '<span class="s2a-art s2a-pitch" aria-hidden="true">'+need.map(id=>'<i hidden data-ovt-art="'+id+'"></i>').join('')+'<svg viewBox="0 0 1180 460" preserveAspectRatio="xMidYMid meet" focusable="false">'
        +put(pitch(team,true),190,0)+[[piece('ovtop'),24,16],[piece('ovpp'),752,16],[cap,24,262],[fourth,752,262]].map(([h,x,y])=>put(h,x,y,1.12,0,'s2a-face')).join('')+'</svg></span>';
    };
    return build;
  })();
  const SHELF=/^(frame\.(pola|monitor|branch)|cback\.(dan|knit|star)|cpack\.(chest|milk)|album\.(cloth|passport)|ccase\.(acryl|lamp)|troom\.(books|bank)|paper\.(ink|green)|nplate\.(china|neon)|htb\.note|nxc\.board|horn\.(train|samul|heart|ding))$/;
  // singles-v1 (jacob 12-27): the single pieces of the overlays have a drawing of their own too (mod-singles.js)
  const SINGLES_NEW=/^(cap\.(call|radio|tape|clip|postcard|typer|armband|fishbread|subboard|rain|cat|vinyl)|ovpp\.(locker|lineup|gps|board|album|jumbo)|ovother\.(wireless|sms|plane|flip)|ovtop\.(dash|weather|boardgame|score)|ovfjc\.(stamp|wanted|badge|film)|ovchat\.(phone|karaoke|stands|washline)|frame\.(mirror|helmet|bunny|sun))$/;
  const shelved=(c,id)=>!!Y.shelfArt&&(SHELF.test(c+'.'+id)||!!Y.mods?.singles&&(SINGLES_NEW.test(c+'.'+id)||!!Y.single?.(c,id)));
  // everything that came on 12-27 carries the 새 상품 mark
  const NEWS=k=>SHELF.test(k)||SINGLES_NEW.test(k)||/^(ovgoal\.(marquee|dancheong|wave|stained|origami|scratch|thunder|blossom|cake)|fxwin\.(phones|cannon|deliver|bell)|fxcup\.(balcony|mural|ring|plane)|fxmom\.(frame|throne|astro|jumbo)|fxone\.(hat|fort|jinx|train))$/.test(k);


  function multiple(c){return /^(emote|gpack|big|fxone)$/.test(c);}
  function active(s,key){
    const [c,id]=split(key);
    if(c==='set'){
      const set=X.sets.find(r=>r[0]===id);
      return !!set && Object.entries(set[2]).every(([k,v])=>(s.eq||{})[k]===v);
    }
    return multiple(c) ? !!(s.own[key] && !(s.shop2Off||{})[key]) : id!=='base' && s.eq[c]===id;
  }
  function equip(s,key,on=true){
    const [c,id]=split(key);
    if(/^(ptdeco|ptknit|pfin|use)$/.test(c))return false;
    if(c==='set'){
      const set=X.sets.find(r=>r[0]===id);
      return !!set && Object.entries(set[2]).every(([k,v])=>equip(s,k+'.'+v,on));
    }
    if(multiple(c)){
      const off=s.shop2Off||(s.shop2Off={});
      if(on) delete off[key]; else off[key]=1;
    } else {
      if(c==='voice' && on && (!s.eq.voice||s.eq.voice==='base')){
        try{s.shop2ToneBefore=JSON.parse(localStorage.getItem('yagobi.coach')||'{}').tone||'';}catch(e){s.shop2ToneBefore='';}
      }
      s.eq[c]=on?id:'base';
    }
    return true;
  }
  function detach(s){
    s.shop2Detached=1;
    if(X.detachLooks) X.detachLooks(s);
  }
  // set-takes-all-v1: a set that is put on takes off the single pieces in every place it draws (mod-fanchat.js ysCovers). A later single piece still goes on top of it.
  const covered=(s,key)=>split(key)[0]==='ovset'?B.covers(split(key)[1]).filter(c=>s.eq?.[c]&&s.eq[c]!=='base').map(c=>c+'.'+s.eq[c]):[];
  const stays=(s,key)=>{const C=B.covers(split(key)[1]);return wornKeys(s).filter(k=>/^(ov|fx|cap)/.test(k)&&split(k)[0]!=='ovset'&&!C.includes(split(k)[0]));};
  const placeOf=k=>(places[split(k)[0]]||['',''])[1];
  function said(off){return off.length?'모두 이 세트로 바꿨어요. 따로 입던 '+(off.length>3?'단품 '+off.length+'개':off.map(placeOf).join(', '))+'도 세트 모습이에요.':'입었어요';}
  function unify(key){
    const prior=outfit(liveShop()), off=covered(liveShop(),key);
    const ok=!off.length||tx(s=>{if(!active(s,key))return false;B.solo(s.eq,split(key)[1]);detach(s);});
    if(ok&&off.length)keepOutfit(prior);
    notify(ok?said(off):'저장하지 못했어요. 다시 확인해 주세요.');
    return ok;
  }
  function toggle(key,mix){
    const before=liveShop(), was=active(before,key), prior=outfit(before), off=was||mix?[]:covered(before,key);
    const ok=tx(s=>{
      if(active(s,key)!==was || !ledgerOwn(s,key) && !quote(key).owned)return false;
      if(!equip(s,key,!was))return false;
      if(off.length)B.solo(s.eq,split(key)[1]);
      detach(s);
    });
    if(ok)keepOutfit(prior);
    notify(ok?(was?'벗었어요':said(off)):'저장하지 못했어요. 다시 확인해 주세요.');
    return ok;
  }


  function partFamily(key){
    var p = split(key);
    return B.family(p[0], p[1]) ? 'ovset.' + p[1] : '';
  }
  function ledgerOwn(s, key){
    var p = split(key), group = partFamily(key);
    return p[1] === 'base' || !!s.own[key] || !!(group && (s.own[group] ||
      B.slots.every(function(c){ return !!s.own[c + '.' + p[1]]; })));
  }
  function receiptLinks(s, key){
    var group = partFamily(key);
    if (!group) return [];
    var eligible = B.receipts(s, split(key)[1]), linked = s.shop2Links && s.shop2Links[group];
    if (!s.own[group]) return eligible;
    // Historical folded purchases have no links. Their single receipt already carries the total.
    return Array.isArray(linked) ? eligible.filter(function(k){ return linked.indexOf(k) !== -1; }) : [];
  }
  function receiptValue(s, k){
    var p = s.paid && s.paid[k];
    return p && Number.isSafeInteger(p[0]) && p[0] >= 0 ? p[0] : null;
  }
  function missingReceipt(s, id){
    return B.slots.some(function(cat){
      var key = cat + '.' + id;
      return !!s.own[key] && receiptValue(s, key) === null;
    });
  }


  // Resolve ownership, eligibility and the amount again inside the final write.
  function saleBlock(k){
    var p = split(k), c = p[0], id = p[1], it = X.item(c,id);
    if (!it || /^(ptdeco|ptknit|pfin|title|use)$/.test(c) || X.hide[c] || X.hideIt[k]) return '판매 대상이 아니에요';
    if (/^(q15\.|scb\.|engr\.)/.test(k)) return '준비 중 · 아직 살 수 없어요';
    if (it[4] && !X.reqOk(it[4])) return '구매 조건을 먼저 채워 주세요';
    return '';
  }
  function outfitKeys(id){
    var st = X.sets.find(function(row){ return row[0] === id; });
    return st ? Object.keys(st[2]).map(function(c){ return c + '.' + st[2][c]; }) : [];
  }
  function ledgerQuote(s, key){
    var p = split(key), id = p[1], group = partFamily(key), unit = X.CUR.per;
    var q = { key:key, requested:key, list:0, due:0, credit:0, owned:false, keys:[], linked:[], blocked:'', wallet:0 };
    if (!s || !s.own) { q.blocked = '장부를 확인해 주세요'; return q; }
    q.wallet = Math.max(0, s.earned - s.spent) / unit;
    if (p[0] === 'set') {
      q.all = outfitKeys(id);
      q.keys = q.all.filter(function(k){ return !ledgerOwn(s,k); });
      if (!q.all.length) q.blocked = '코디를 확인해 주세요';
      q.owned = !q.keys.length && !!q.all.length;
      q.keys.forEach(function(k){
        q.blocked = q.blocked || saleBlock(k);
        if (partFamily(k)) q.blocked = '세트와 코디는 따로 구매해요';
        q.list += price(k);
      });
      q.due = Math.round(q.list * 0.8);
      q.credit = q.list - q.due;
    } else {
      q.owned = ledgerOwn(s,key);
      if (!q.owned) q.blocked = saleBlock(key);
      if (X.item(p[0], id)) q.list = price(key);
      q.due = q.owned ? 0 : q.list;
      if (group && !q.owned) {
        var linked = receiptLinks(s, group), raw = linked.reduce(function(v,k){ return v + receiptValue(s,k); },0);
        var total = price(group), balance = Math.max(0, Math.round(total * unit) - raw) / unit;
        if (missingReceipt(s,id)) {
          if (key === group || balance <= q.list) q.blocked = '구입 내역 확인 후 완성할 수 있어요';
        } else if (key === group || balance <= q.list) {
          q.blocked = q.blocked || saleBlock(group);
          q.key = group;
          q.linked = linked;
          q.list = total;
          q.credit = raw / unit;
          q.due = balance;
        }
      }
      if (!q.owned) q.keys = [q.key];
    }
    if (!q.owned && (!(q.list >= 0) || !Number.isSafeInteger(Math.round(q.due * unit)))) q.blocked = '가격을 확인해 주세요';
    if (X.ov || (Y.state.data || {}).archive) q.blocked = '읽기 전용이에요';
    else if (!s.ret4) q.blocked = '장부를 저장하지 못했어요';
    var records = q.linked.map(function(k){ return [k, s.paid[k]]; });
    q.token = JSON.stringify([ledgerStamp(s), key, q.key, q.list, q.due, q.blocked, q.owned, records,
      q.keys.map(function(k){ return [k, price(k)]; })]);
    return q;
  }
  function quote(key){ return ledgerQuote(X.shop(),key); }

  // Largest remainders, then key order. The saved shares always add up to the charged integer Y.
  function outfitShares(q){
    var left = q.due, out = {};
    var rows = q.keys.map(function(k){
      var product = price(k) * q.due;
      out[k] = q.list ? Math.floor(product / q.list) : 0;
      left -= out[k];
      return { k:k, rem:q.list ? product % q.list : 0 };
    }).sort(function(a,b){ return b.rem - a.rem || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0); });
    for (var i=0; i<left; i++) out[rows[i].k]++;
    return out;
  }
  function buy(expected, extra){
    if (!expected || !expected.token || expected.blocked || expected.owned) return false;
    return tx(function(s){
      var q = ledgerQuote(s, expected.requested), charge = Math.round(q.due * X.CUR.per);
      if (q.token !== expected.token || q.blocked || q.owned || charge < 0 || charge > s.earned - s.spent) return false;
      if (pay(s,q) === false) return false;
      detach(s);
      return !extra || extra(s,q.key) !== false;
    });
  }
  // One quote paid, booked and worn. The caller has checked the quote and the wallet.
  function pay(s, q){
      var charge = Math.round(q.due * X.CUR.per), at = Date.now(), shares = q.all && outfitShares(q), order = split(q.key)[1];
      s.spent += charge;
      s.paid = s.paid || {};
      q.keys.forEach(function(k){
        s.own[k] = 1;
        s.paid[k] = shares ? [shares[k] * X.CUR.per, at, order, Math.max(at, (+s.rev || 0) + 1)] : [charge,at];
        if (s.wish) delete s.wish[k];
      });
      if (s.wish) delete s.wish[q.key];
      if (partFamily(q.key)) B.fold(s,order);
      if ((q.all || q.keys).some(function(k){ return equip(s,k,true) === false; })) return false;
      if (partFamily(q.key) === q.key) B.solo(s.eq,order);
      return true;
  }

  function ledgerRefund(s, key){
    var p = split(key), c = p[0], id = p[1], it = X.item(c,id), group = partFamily(key);
    if (!s || !it || !ledgerOwn(s,key) || id === 'base' || /^(ptdeco|ptknit|pfin|title|engr|use)$/.test(c)) return null;
    if (X.secret(c,id) || /^(trk|dex|engr):/.test(it[4]) || !(it[2] > 0) || (/^s\d\d$/.test(id) && +id.slice(1) !== Z.yy())) return null;
    if (group && group !== key && ledgerOwn(s,group)) return null;
    if ((s.compLinks || []).some(function(k){ return k === key || k === group; })) return null;   // its price already came off the 대회 큰 세트
    var P = (s.paid || {})[key], keys = [key];
    if (group === key) {
      keys = keys.concat(receiptLinks(s,key));
      if (!s.own[key]) keys.shift();
    } else if (P && P[2]) {
      keys = Object.keys(s.paid).filter(function(k){
        var a = s.paid[k];
        return !!(s.own[k] && a && a[2] === P[2] &&
          (P[3] != null ? a[3] === P[3] : a[3] == null && Math.abs(a[1] - P[1]) < 5000));
      });
    }
    if (keys.some(function(k){ return /^(ptdeco|ptknit|pfin|use)\./.test(k) || receiptValue(s,k) === null; })) return null;
    var paid = keys.reduce(function(v,k){ return v + receiptValue(s,k); },0);
    var amount = Math.round(paid / X.CUR.per / 2);
    if (!amount) return null;
    var left = Math.max(0, 3 - (s.rfd && s.rfd.sea === ledgerSeason() ? +s.rfd.n || 0 : 0));
    return { amount:amount, keys:keys, left:left, token:JSON.stringify([ledgerStamp(s), key, keys, paid, left]) };
  }
  function refundInfo(key){ return ledgerRefund(X.shop(), key); }
  function refund(key, token){
    var expected = refundInfo(key);
    if (!expected || !expected.left || (token && token !== expected.token)) return false;
    return tx(function(s){
      var r = ledgerRefund(s,key);
      if (!r || !r.left || r.token !== expected.token) return false;
      var clear = r.keys.slice(), id = split(key)[1];
      if (partFamily(key) === key) {
        // Derived rights disappear along with the set. Earlier free gifts remain in place.
        B.slots.concat(['ovset']).forEach(function(c){
          var k = c + '.' + id;
          if (!s.own[k] && clear.indexOf(k) < 0) clear.push(k);
        });
        if (s.shop2Links) delete s.shop2Links[key];
      }
      clear.forEach(function(k){
        var p = split(k), c = p[0], value = p[1], L = s.looks && s.looks.L;
        if (s.eq[c] === value || (X.cat(c) || {}).multi) equip(s,k,false);
        if (s.eq[c] === value) s.eq[c] = 'base';
        if (s.shop2Off) delete s.shop2Off[k];
        Object.keys(L || {}).forEach(function(n){
          var eq = L[n] && L[n].eq;
          if (eq && eq[c] === value) delete eq[c];
        });
      });
      r.keys.forEach(function(k){ delete s.own[k]; delete s.paid[k]; });
      var raw = r.amount * X.CUR.per, fromSpend = Math.min(Math.max(s.spent,0),raw);
      s.spent -= fromSpend;
      s.earned += raw - fromSpend;
      s.rfd = { sea:ledgerSeason(), n:4-r.left };
      s.rlog = s.rlog || [];
      s.rlog.unshift({ k:key, v:raw, at:Date.now(), n:r.keys.length, keys:r.keys });
      if (s.rlog.length > 30) s.rlog.length = 30;
      return true;
    });
  }


  const places={"ovset":["tv","중계 세트"],"ovfjc":["tv","득점 카드 케이스"],"ovpp":["tv","선수 기록판"],"ovtop":["tv","정보창"],"ovgoal":["tv","골 장면"],"ovother":["tv","타 구장 득점"],"fxwin":["tv","승리 장면"],"fxcup":["tv","우승·승격 장면"],"fxmom":["tv","MOM 장면"],"fxsave":["tv","페널티킥 선방"],"fxone":["tv","경기 순간"],"ovrank":["tv","순위 변동"],"ovko":["tv","킥오프"],"ovcard":["tv","경고·퇴장"],"ovsub":["tv","교체 소식"],"ovft":["tv","경기 종료 카드"],"ovwh":["tv","종료 카드 등장"],"sbst":["pitch","매치센터 점수판"],"goal":["pitch","골 알림 띠"],"horn":["pitch","골 소리"],"engr":["pitch","우승 명판"],"ntag":["pitch","시즌 득점 꼬리표"],"mcsay":["pitch","점수판 아래 한마디"],"bmi":["pitch","빅매치 시작"],"flow":["pitch","경기 흐름 선"],"flg":["pitch","그래프 골 표시"],"xgs":["pitch","누적 xG 선"],"q15":["pitch","15분 요약"],"mcst":["pitch","경기 기록 막대"],"mctl":["pitch","타임라인 득점 줄"],"tl":["pitch","타임라인 기호"],"mcsea":["pitch","득점·도움 표"],"mclt":["pitch","우리 팀 순위 줄"],"mxp":["pitch","포메이션 바탕"],"mxf":["pitch","선수 사진 테두리"],"rt":["pitch","평점 색"],"crown":["pitch","최고 평점 표시"],"mcsub":["pitch","교체 제안"],"htb":["pitch","하프타임"],"mcft":["pitch","매치센터 결과"],"bg":["pitch","경기 배경"],"ovchat":["chat","채팅 창 틀"],"ovnick":["chat","내 이름표"],"ovpred":["chat","예측 카드 겉면"],"ovng":["chat","다음 골 카드 겉면"],"ovbadge":["chat","내 순위 배지"],"emote":["chat","응원 문구"],"title":["chat","감독 칭호"],"cap":["user","비서 자막"],"frame":["user","비서 사진 액자"],"voice":["user","비서 문체"],"gpack":["user","득점 대사"],"dth":["book","홈 카드 테마"],"ltb":["book","홈 순위표"],"paper":["book","오늘 신문 미리보기"],"troom":["book","트로피 진열장"],"nplate":["book","감독 명패"],"opn":["book","시즌 첫 일정"],"cer":["book","우승 장면"],"nxc":["book","다음 경기 카드"],"scb":["book","이적 후보 보드"],"album":["cards","시즌 앨범 표지"],"ccase":["cards","앨범 케이스"],"cback":["cards","카드 뒷면"],"cpack":["cards","카드 포장"],"dbg":["cards","시즌 덱 바탕"],"jar":["cards","시즌 보너스 용기"],"big":["box","구단 기념물"],"use":["ticket","한 번 쓰기"],"set":["pitch","화면 코디"]};


  const areaNames={home:'상점 홈',tv:'오버레이',pitch:'매치센터',chat:'팬 채팅',user:'비서',book:'홈 · 기록',cards:'클럽하우스',calendar:'이번 시즌',ticket:'한 번 쓰기',box:'큰 목표',wish:'찜한 상품',all:'전체 상품',comp:'대회 큰 세트',mine:'내 옷장',ledger:'가계부',archive:'보관함'};
  // shop-room-v1 (jacob 12-27 13:48 KST "A 입어 보는 방"): goods stand by the place where they are met. Sets, and what is owned, have a menu of their own.
  // The older names (tv, pitch, moments …) still work as keys, see OLD.
  const TABS={
    room:[['goal','골 장면'],['win','승리 장면'],['cup','우승 장면'],['mom','MOM 장면'],['one','경기 순간'],['end','경기 끝 화면'],['board','정보판과 비서'],['chat','팬 채팅'],['pitch','매치센터'],['book','홈과 기록'],['cards','카드와 앨범'],['club','트로피와 명패'],['ticket','한 번 쓰기'],['sound','골 소리']],
    sets:[['six','오버레이 세트'],['comp','대회 세트'],['pack','순간 묶음'],['outfit','매치센터 코디'],['theme','색 테마'],['parts','세트 단품'],['season','이번 시즌'],['old','예전 모양']],
    mine:[['on','입는 중'],['owned','보유 상품'],['wish','찜'],['looks','저장한 룩'],['titles','칭호'],['dex','도감']]};
  const HEADS={goal:'경기 화면',pitch:'야고비 화면',cards:'클럽',sound:'소리'};
  const OLD={home:['room','goal'],moments:['room','goal'],screen:['room','pitch'],club:['room','cards'],box:['room','club'],tv:['sets','six'],comp:['sets','comp'],calendar:['sets','season'],pitch:['room','pitch'],chat:['room','chat'],user:['room','board'],book:['room','book'],cards:['room','cards'],ticket:['room','ticket'],wish:['mine','wish']};
  const isPack=k=>/^set\.mb/.test(k);
  const ROOM={ovgoal:'goal',fxwin:'win',fxcup:'cup',fxmom:'mom',fxone:'one',fxsave:'one',goal:'sound',horn:'sound',troom:'club',nplate:'club',big:'club',use:'ticket'};
  // [group, tab] of one item; null = not on a shelf (search still finds it)
  function tabOf(k){
    const [c,id]=split(k);
    if(isSeason(id))return ['sets','season'];
    if(c==='set')return ['sets',isPack(k)?'pack':'outfit'];
    if(c==='ovset')return ['sets',fmOnly(c,id)?'old':families.includes(id)?'six':'theme'];
    if(partFamily(k))return c==='ovother'&&endLook(id)?['room','end']:['sets','parts'];   // shop-back-v1: every single piece of a set stands together again
    if(fmOnly(c,id))return ['sets','old'];
    if(ROOM[c])return ['room',ROOM[c]];
    const g=(places[c]||[])[0];
    return g==='tv'?['room','board']:OLD[g]||null;
  }
  // the looks that dress the window at the end of a match (app.js ovtDress)
  const endLook=id=>GOAL_FX.test('ovgoal.'+id)&&families.includes(id);

  // ---- the fitting room: goods that are only tried on. Nothing here is saved before it is bought.
  let tries=[];
  const STAGES=[['live','경기 중'],['goal','골 넣었을 때'],['win','이겼을 때'],['cup','우승했을 때'],['end','경기 끝 화면']];
  const stageOf=k=>{const [c,id]=split(k);return c==='ovgoal'?'goal':c==='fxwin'?'win':c==='fxcup'?'cup':c==='ovother'&&endLook(id)?'end':/^(ovtop|ovpp|cap|ovchat|ovfjc)$/.test(c)?'live':c==='ovset'?'':'item';};
  const TAB_STAGE={goal:'goal',win:'win',cup:'cup',end:'end',board:'live',chat:'live'};
  function tryOn(k){
    if(tries.includes(k)){tries=tries.filter(x=>x!==k);if(ui.focus===k)ui.focus='';return false;}
    const [c,id]=split(k), out=c==='ovset'?B.covers(id):c==='set'?outfitKeys(id).map(x=>split(x)[0]):[];
    tries=tries.filter(x=>{const a=split(x)[0];return !(a===c&&!multiple(c)||out.includes(a)||c==='ovset'&&a==='ovset');});
    tries.push(k);
    return true;
  }
  // what would be worn with everything that is being tried on
  function roomEq(s){
    const eq={...(s.eq||{})}, on=k=>{const [c,id]=split(k);if(c==='set')return outfitKeys(id).forEach(on);if(multiple(c))return;eq[c]=id;if(c==='ovset')B.solo(eq,id);};
    tries.forEach(on);
    return eq;
  }
  // The till: every quote is taken after the one before it was paid, on a copy of the ledger, so a piece and its set are never charged twice.
  function cart(s){
    const c=JSON.parse(JSON.stringify(s)), rows=[];
    let list=0,due=0;
    tries.forEach(k=>{
      const q=ledgerQuote(c,k), skip=q.owned?'갖고 있어요':q.blocked;
      rows.push({key:k,due:skip?0:q.due,list:q.list,skip});
      if(skip)return;
      list+=q.list;due+=q.due;pay(c,q);
    });
    const buyable=rows.filter(r=>!r.skip), wallet=Math.max(0,(s.earned||0)-(s.spent||0))/X.CUR.per;
    return {rows,n:buyable.length,list,due,credit:list-due,wallet,need:Math.max(0,due-wallet),token:JSON.stringify([ledgerStamp(s),buyable.map(r=>[r.key,r.due])])};
  }
  function buyAll(){
    const c=cart(liveShop()), keys=c.rows.filter(r=>!r.skip);
    if(!keys.length||c.need)return notify(c.need?fmt(c.need)+' 부족해요.':'살 수 있는 것이 없어요.');
    if(keys.length===1&&tries.length===1)return startBuy(keys[0].key);
    pending={title:'한 번에 사기',button:fmt(c.due)+'로 사기',done:keys.length+'가지를 사서 입었어요.',
      html:keys.map(r=>'<div class="ys2-row"><span>'+esc(entry(r.key)?.name||r.key)+'</span><strong>'+fmt(r.due)+'</strong></div>').join('')+
        '<div class="ys2-row ys2-total"><span>쓸 코인</span><strong>'+fmt(c.due)+'</strong></div><p>사고 남는 코인　'+fmt(c.wallet-c.due)+'</p><p>사면 바로 입어요. 환불은 구매 내역에서 하나씩 해요.</p>',
      run:()=>tx(s=>{
        const now=cart(s);
        if(now.token!==c.token||now.need)return false;
        for(const r of now.rows)if(!r.skip){const q=ledgerQuote(s,r.key);if(q.blocked||q.owned||q.due!==r.due||pay(s,q)===false)return false;}
        detach(s);
      })};
    draw();
  }
  // when or where the user meets it
  const WHEN={ovset:'오버레이 전체',ovgoal:'골 넣었을 때 · FM 화면',fxwin:'이겼을 때 · FM 화면',fxcup:'우승했을 때 · FM 화면',fxmom:'MOM일 때 · FM 화면',fxsave:'페널티킥을 막았을 때 · FM 화면',fxone:'그 순간에 · FM 화면',ovchat:'팬 채팅 · 창 틀',cap:'비서 · 자막',set:'매치센터 전체'};
  const extras=()=>typeof special!=='undefined'?special:null;
  const town=c=>/^(ptdeco|ptknit|pfin)$/.test(c);
  const valid=k=>k&&k.includes('.')&& !town(split(k)[0]);
  const comp=k=>/^comp\./.test(k);   // competitions have a page of their own
  const isSeason=id=>/^s\d\d$/.test(id);
  const setName=id=>({bcast:'방송',sprint:'스프린트',folio:'폴리오',orbit:'오비트',manga:'만화 한 컷',arcade:'오락실 대전',depart:'출발 안내판',najeon:'나전칠기',jersey:'유니폼',alley:'네온 골목',snack:'분식집 메뉴판',bill:'영수증',groovy:'70년대 포스터',crst:'엠블럼',hanji:'먹과 한지',pure:'깔끔 화이트',dlab:'데이터 분석실',metro:'노선도',isle:'잉글랜드 중계',nova:'유럽 대항전 중계',fcut:'축구 게임 카드',term:'데이터 터미널',duel:'라이벌전',frost:'겨울 경기',medal:'결승 무대',debut:'개막전',note:'감독 수첩',pixel:'픽셀 타운',knit:'응원 머플러',docu:'구단 다큐',tifo:'카드 섹션',tick:'입장권',base:'먹빛'})[id]||id;
  function entry(key){
    if(!valid(key))return null;
    const [cat,id]=split(key), g=X.cat(cat), use=cat==='use', order=cat==='set';
    const row=order?X.sets.find(a=>a[0]===id):use?Z.USE[id]&&[id,Z.USE[id][2]]:X.item(cat,id);
    const s=liveShop(), held=!!s.own[key], base=id==='base';
    if(!row && !base && !held)return null;
    const [group,kind]=places[cat]||['archive',g?g.name.replace(/^\S+\s+/,''):cat];
    const q=use?{list:price(key),due:price(key),credit:0,owned:false,key}:quote(key);
    const six=cat==='ovset' && families.includes(id), slot=slots.indexOf(cat);
    let oldName=row?String(row[1]):id;
    if(order)oldName=oldName.replace(/^\S+\s+/,'').replace(/세트$/,'코디');
    const name=base?(cat==='ovset'?'먹빛':'기본'):(feature.names||{})[key]||oldName;
    const own=!!q.owned, wear=active(s,key), wish=!!(s.wish||{})[key], need=Math.max(0,q.due-X.wallet()/X.CUR.per);
    const i={key,cat,id,group,kind:isPack(key)?'순간 묶음':kind,when:isPack(key)?'골 · 승리 · MOM · 페널티킥 선방':WHEN[cat]||[areaNames[group],kind].filter((x,n,L)=>x&&L.indexOf(x)===n).join(' · '),parts:order?q.all:null,area:areaNames[group],name,oldName,slot,six,own,wear,wish,price:q.due,list:q.list,due:q.due,credit:q.credit,need,
      target:use||cat==='big',included:slot>=0&&own&&!held&&!base,
      req:row&&!order&&row[4]||'',desc:use&&Z.USE[id]?Z.USE[id][3]:g&&g.note||'',info:'',blocked:q.blocked||'',location:kind,motion:'정지'};
    if(fmOnly(cat,id)){i.fmOnly=true;i.location='FM 안 모양';i.desc='FM 안 모양에서만 보여요.'+(i.desc?' '+i.desc:'');}
    else if(cat==='cap'&&!base&&!partFamily(key)&&!Y.single?.(cat,id))i.desc='비서를 야고비 창에 띄울 때만 보여요.'+(i.desc?' '+i.desc:'');   // shop-back-v1: mod-infm.js readOvParts passes only set looks into FM
    if(order){i.creditLabel='미보유 구성품 20% 할인';i.info=q.all.map(k=>X.item(...split(k))?.[1]||k).join(' · ');}
    if(i.target&&!own)i.blocked=i.blocked||(extras()?extras().reserve(i):'준비 중');
    if(use&&(data().archive||!s.ret4))i.blocked='읽기 전용이에요';
    if(cat==='title'&&!own)i.blocked='기록실에서 획득';
    if(six&&q.credit)i.benefit=(q.linked.length===1?places[split(q.linked[0])[0]][1]+' 보유 · ':'')+fmt(q.credit)+' 차감';
    if(six&&!i.benefit&&!wear&&!need)i.benefit=FIVE.test(split(i.key)[1])?'9가지 구성':'6칸 구성';
    if(wear&&slot>=0)i.benefit='단품 우선';
    if(i.included&&!wear)i.benefit='세트 포함';
    if(!own&&q.key!==key)i.benefit='더 저렴한 세트 완성';
    if(feature.guide)feature.guide(i);
    if(feature.estimate)feature.estimate(i);
    i.canBuy=!own&&!i.blocked&&!need;
    i.action=own?(wear?'벗기':base?'기본으로':'입기'):i.blocked?'조건 확인':need?fmt(need)+' 부족':(q.due?fmt(q.due):'0 Y')+' · '+(q.key!==key?'세트 완성':'구매 확인');
    return i;
  }
  function wornKeys(s){
    const keys=Object.entries(s.eq||{}).filter(([c,id])=>!town(c)&&id&&id!=='base'&&!multiple(c)).map(([c,id])=>c+'.'+id);
    return keys.concat(Object.keys(s.own||{}).filter(k=>multiple(split(k)[0])&&active(s,k)&&!k.endsWith('.base')));
  }
  function allKeys(){
    const s=liveShop(), found=new Set();
    X.SHOP.forEach(g=>{
      const c=g.cat;
      if(town(c)||!places[c]||X.hide[c])return;
      g.items.forEach(r=>{
        const k=c+'.'+r[0];
        if(r[0]!=='base'&&!X.hideIt[k]&&(c!=='title'||s.own[k])&&(!isSeason(r[0])||X.reqOk(r[4])||s.own[k]))found.add(k);
      });
    });
    X.sets.forEach(r=>found.add('set.'+r[0]));
    Object.keys(Z.USE).forEach(id=>{if(!/^(paper|chant|evt)$/.test(id))found.add('use.'+id);});   // these three were never on sale
    return Array.from(found);
  }
  const goalsOwned=()=>allKeys().concat(families.map(id=>'ovgoal.'+id)).filter((k,n,L)=>L.indexOf(k)===n&&GOAL_FX.test(k)&&ledgerOwn(liveShop(),k)&&!fmOnly('ovgoal',split(k)[1]));
  function listing(v){
    const mine=v.view==='mine', all=v.group==='all'||v.q&&!ui.local, s=liveShop();
    let keys=mine&&v.tab!=='wish'?Array.from(new Set([...Object.keys(s.own||{}),...allKeys().filter(k=>partFamily(k)&&ledgerOwn(s,k))])).filter(k=>valid(k)&&!comp(k)&&!k.endsWith('.base')&&ledgerOwn(s,k)):allKeys();
    if(mine&&v.tab==='wish')keys=keys.filter(k=>(s.wish||{})[k]);
    if(!mine){
      const at=keys.map(k=>[k,tabOf(k)]).filter(a=>a[1]&&a[1][0]===(all?'room':v.group));
      v.tabs=TABS[all?'room':v.group].map(([id,name])=>({id,name,count:id==='comp'?null:at.filter(a=>a[1][1]===id).length})).filter(t=>t.id==='comp'||t.count);
      if(!all){
        if(!v.tabs.some(t=>t.id===v.tab))v.tab=ui.tab=v.tabs[0].id;
        keys=at.filter(a=>a[1][1]===v.tab).map(a=>a[0]);
      }
    }
    let items=keys.map(entry).filter(Boolean);
    v.kinds=Array.from(new Set(items.map(i=>i.kind)));   // a tab with many kinds of goods can be narrowed to one
    if(v.kinds.length<4)v.kinds=[];
    if(v.kinds.includes(ui.kind))items=items.filter(i=>i.kind===ui.kind);
    if(feature.search)items=feature.search(items,v);
    if(!v.q&&v.sort==='type'&&!mine&&!all){
      const at=Object.fromEntries(allKeys().map((k,n)=>[k,n])), of=i=>v.tab==='six'?SETS_NEW.indexOf(i.id):v.tab==='end'?(SETS_NEW.includes(i.id)?SETS_NEW.indexOf(i.id):SETS_NEW.length):NEWS(i.key)?0:1;
      items.sort((a,b)=>of(a)-of(b)||at[a.key]-at[b.key]);
    }
    if(v.tab==='goal'&&v.group==='room'&&!v.q)v.turn=turnView();
    v.total=items.length;
    v.title=v.q?'검색 결과':all?'전체 상품':(TABS[v.group].find(t=>t[0]===v.tab)||[])[1];
    v.items=items.slice(0,items.length-ui.limit<3?items.length:ui.limit);   // no "more" button for one or two
    v.more=items.length-v.items.length;
  }
  const SETS_NEW=['docu','tifo','tick','knit','note','pixel','medal','debut','duel','frost','term','isle','nova','fcut','crst','hanji','pure','dlab','metro','manga','arcade','depart','najeon','jersey','alley','snack','bill','groovy'];
  // goal-turn-v1: the owned goal scenes that take turns (mod-fanchat.js turnTick changes them during a match)
  function turnView(){
    const s=liveShop(), list=(Array.isArray(s.turn)?s.turn:[]).filter(id=>ledgerOwn(s,'ovgoal.'+id)), owned=goalsOwned();
    return {on:list.length>1&&list.includes(s.eq?.ovgoal),list,rows:owned.map(k=>({id:split(k)[1],name:entry(k)?.name||k,on:list.includes(split(k)[1])}))};
  }
  function turnSet(id){
    const t=turnView();
    let list;
    if(!id)list=t.on?[]:t.list.length>1?t.list:t.rows.map(r=>r.id);
    else {
      if(!t.on)return;
      list=t.list.includes(id)?t.list.filter(x=>x!==id):t.list.concat(id);
    }
    if(list.length===1&&id)return notify('두 개부터 번갈아 쓸 수 있어요.');
    const ok=tx(s=>{
      if(list.length)s.turn=list;else delete s.turn;
      if(list.length&&!list.includes(s.eq.ovgoal)){s.eq.ovgoal=list[0];detach(s);}
    });
    notify(ok?list.length?id?'번갈아 쓸 장면을 바꿨어요.':'골을 넣을 때마다 '+list.length+'개를 번갈아 써요.':'번갈아 쓰기를 껐어요.':'저장하지 못했어요.');
  }
  // occasion-v1: one match of a set for free, once per set (mod-compday.js does the changing)
  function tryState(i){
    if(!i||!i.six||i.own||i.fmOnly||data().archive)return null;
    compSet();
    const M=Y.mods.compday;
    if(!M)return {off:1,name:'다음 한 경기 써 보기'};
    if(M.trialNow()===i.id)return {on:1,name:'써 보는 중 · 그만하기'};
    return M.trialUsed(i.id)?{off:1,name:'한 경기 써 봤어요'}:{name:'다음 한 경기 써 보기'};
  }
  function tryOne(id){
    const M=Y.mods.compday, i=entry('ovset.'+id);
    if(!M||!i)return;
    if(M.trialNow()===id){M.trialEnd();return notify('쓰던 모습으로 돌아왔어요.');}
    const m=data().liveMatch?.match;
    if(m&&m.live&&!m.done)return notify('지금 경기가 끝난 뒤에 눌러 주세요.');
    pending={title:'다음 한 경기 써 볼까요?',button:'써 보기',done:i.name+' 모습으로 바꿨어요. 한 경기가 끝나면 돌아와요.',
      html:'<p>코인은 쓰지 않아요. 다음 경기가 끝나면 쓰던 모습으로 저절로 돌아와요.</p><p>세트마다 한 번만 써 볼 수 있어요.</p>',run:()=>M.trialStart(id,i.name)};
    draw();
  }
  const DAYS={duel:'라이벌 경기 날에 저절로 입기',frost:'12월·1월 경기 날에 저절로 입기',medal:'컵 결승 날에 저절로 입기',debut:'시즌 첫 리그 경기 날에 저절로 입기'};
  S.dayWords={duel:'라이벌과 붙는 날에만',frost:'12월과 1월 경기 날에만',medal:'컵 결승 날에만',debut:'시즌 첫 리그 경기에만'};
  function dayOn(id){const c=Y.mods.compday?.cfg();return !c||(c.occ||{})[id]!==0;}

  function model(){
    const s=liveShop(), d=data(), wishes=Object.keys(s.wish||{}).filter(k=>s.wish[k]&&valid(k));
    const worn=wornKeys(s).map(entry).filter(Boolean), overrides=worn.filter(i=>i.slot>=0);
    const currentSet=entry('ovset.'+(s.eq.ovset||'base'))||entry('ovset.base');
    const v={...ui,scope:B.shared()?'모든 커리어':'이번 커리어',team:d.club||'우리 팀',season:String(d.season||''),wallet:X.wallet()/X.CUR.per,
      wishCount:wishes.length,worn,overrides,currentSet,tabs:[],items:[],undo:!!undoState,bare:(feature.bare?feature.bare(s):[]).length,day:dayLook(),looks:Object.entries({n:'평소',b:'빅매치',a:'원정'}).map(([id,name])=>({id,name,has:!!s.looks?.L?.[id],on:!!s.looks?.L?.[id]&&s.looks.cur===id&&!s.shop2Detached})),confirm:pending,selected:null};
    tries=tries.filter(k=>{const i=entry(k);return i&&!i.own;});
    if(v.view==='mine'){
      v.tabs=TABS.mine.map(([id,name])=>({id,name}));
      if(v.tab==='owned'||v.tab==='wish')listing(v);
      else if(v.tab!=='on'&&extras())v.custom=extras().custom(v.tab);
      else {
        const groups={};
        worn.forEach(i=>{
          const g=i.slot>=0?'tv':i.group;
          (groups[g]||(groups[g]={id:g,name:areaNames[g],items:[]})).items.push(i);
        });
        v.groups=Object.values(groups);
        v.selected=worn.find(i=>i.key===ui.selected)||overrides[0]||worn[0];
        if(v.selected)v.after=v.selected.slot>=0&&currentSet.six?currentSet:entry(v.selected.cat+'.base');
      }
    }
    if(v.view==='list')listing(v);
    if(v.view==='list'&&v.group==='sets'&&v.tab==='comp'&&!v.q)v.custom=compView();
    if(v.view==='custom')v.custom=ledgerView(s);
    if((v.view==='list'||v.view==='mine'&&/^(owned|wish)$/.test(v.tab))&&!v.custom)fitting(v,s);
    if(v.view==='detail'){
      const i=v.selected=entry(ui.selected);
      if(!i){nav('room');return model();}
      const actual=worn.find(w=>w.cat===i.cat&&(multiple(i.cat)?w.id===i.id:true));
      v.currentItem=(i.six&&overrides.find(w=>w.slot===ui.slot))||actual||(i.slot>=0&&currentSet.six?currentSet:entry(i.cat+'.base'))||i;
      i.extra=(extras()?extras().extra(i):'')+(feature.controls?feature.controls(i):'')+goalUse(i);
      i.refundable=i.own&&!!refundInfo(i.key);
      if(i.six&&!i.fmOnly&&!i.own)v.trial=tryState(i);
      if(i.cat==='ovset'){v.covers=covered(s,i.key).map(entry).filter(Boolean);v.stays=stays(s,i.key).map(entry).filter(Boolean);const foe=goalSet&&foeOf(goalSet);if(foe&&foe!==i.id&&GOAL_FX.test('ovgoal.'+foe))v.stays.push({slot:-1,cat:'ovgoal',kind:'실점 장면'});}
      if(i.six)v.pieces=slots.map(c=>entry(c+'.'+i.id)).filter(p=>p&&partFamily(p.key));
      if(i.six&&i.own&&DAYS[i.id]){compSet();v.day={id:i.id,name:DAYS[i.id],on:dayOn(i.id)};}
    }
    return v;
  }


  // the stage, the list of goods that are tried on, and the till
  function fitting(v,s){
    const eq=roomEq(s), set=eq.ovset||'base', own=c=>eq[c]&&eq[c]!=='base'?eq[c]:'', five=FIVE.test(set);
    // a shelf without a moment of its own shows its first good until one is pressed
    const alone=v.group==='room'&&!TAB_STAGE[ui.tab]||v.group==='sets'&&/^(outfit|season|old)$/.test(ui.tab);
    const at=ui.stage||TAB_STAGE[ui.tab]||(alone?'item':v.tab==='six'||v.tab==='theme'?'live':'goal'), focus=ui.focus&&entry(ui.focus)||alone&&v.items[0]||null, it=(cat,id)=>id&&{cat,id,name:'',kind:''};
    v.stage=at==='item'&&!focus?'goal':at;
    v.focus=focus;
    const goal=own('ovgoal')||(GOAL_FX.test('ovgoal.'+set)?set:'');
    v.scene=v.stage==='item'?{item:focus}:v.stage==='live'?{html:art.live(eq,v.team,ui.tab==='chat'||focus?.cat==='ovchat')}:v.stage==='end'?{end:own('ovother')||set}:
      v.stage==='win'?{item:it('fxwin',own('fxwin')||five&&set+'w'),none:'아직 승리 장면이 없어요. 아래에서 골라 입어 보세요.'}:
      v.stage==='cup'?{item:it('fxcup',own('fxcup')||five&&set+'c'),none:'아직 우승 장면이 없어요. 아래에서 골라 입어 보세요.'}:{item:it('ovgoal',goal)||{cat:'ovgoal',id:'base',name:'기본'}};
    v.stages=STAGES.concat(focus&&stageOf(focus.key)==='item'?[['item',focus.kind]]:[]);
    v.cart=cart(s);v.cart.items=v.cart.rows.map(r=>({...r,item:entry(r.key)}));
    const trySet=v.cart.items.find(r=>r.item.six);
    if(trySet)v.trial=tryState(v.trialOf=trySet.item);
  }

  let playing=0;
  let root, ui, pending, undoState, quit, priorFocus, stopDemo, awaiting=false, artAsked={}, painting=false, scopeKey, seenDay;
  const cmd=(op,val,name)=>'<button type="button" class="ys2-btn" data-do="'+op+'" data-val="'+esc(val)+'">'+esc(name)+'</button>';
  function forgetUndo(){undoState=null;}
  // take-off-v1 (jacob 12-26 17:48 KST "다 벗기나 그렁것도 넣고"): every change of clothes in the shop can be taken back once, not only 전부 벗기
  // day = the look of a match day or of the free match: any change of clothes ends it (mod-fanchat.js DAY_UNDO), so the way back brings it back too.
  const DAY=['yagobi.comp.skip','yagobi.comp.try'];
  function outfit(s){return {eq:{...s.eq},off:{...s.shop2Off},day:dayLook()&&DAY.map(k=>localStorage.getItem(k))};}
  function keepOutfit(prior){undoState=root?{scope:B.key(),...prior,after:snapshot(liveShop())}:null;}
  function dayLook(){try{return Y.mods.compday?.wearing()||'';}catch(_){return '';}}
  function quietDemo(){if(typeof stopDemo==='function')stopDemo(); stopDemo=null;}
  function notify(msg){if(ui)ui.notice=msg;draw();}
  function nav(group,tab){
    pending=null;quietDemo();
    if(OLD[group])[group,tab]=OLD[group][0]==='room'&&tab?['room',tab]:OLD[group];
    if(!TABS[group]&&!/^(all|ledger)$/.test(group))group='room';
    ui={view:group==='mine'?group:group==='ledger'?'custom':'list',group,
      selected:'',slot:0,current:false,tab:tab||(TABS[group]?TABS[group][0][0]:'all'),
      limit:16,q:'',filter:'all',sort:'type',play:false,notice:'',stage:'',focus:ui?.focus||'',tour:false};
  }
  function detail(k){
    const i=entry(k);
    if(!i){
      if(/^(htb|opn|cer|nxc|scb)\./.test(k)&&!Y.mods.shop10){
        const target=ui;
        Y.loadMod('shop10',()=>{if(root&&target===ui&&X.isOpen()&&Y.mods.shop10){detail(k);draw();}});
      }
      ui.notice='이 상품을 아직 불러오지 못했어요';return;
    }
    if(ui.view!=='detail')ui.back={...ui,scroll:root.querySelector('.ys2-grid')?.scrollTop||0};
    Object.assign(ui,{view:'detail',selected:k,slot:Math.max(0,i.slot),current:false,play:false});
  }
  function back(){
    if(pending)pending=null;
    else if(ui.back)ui=ui.back;
    else return quit();
    draw();
  }
  // comp-day-v1: the 대회 큰 세트 page lives in mod-compset.js (read when a page that shows it is opened)
  let compAsked=false;
  const compSet=()=>{
    if(!Y.mods.compset&&!compAsked){compAsked=true;Y.loadMod('compday',()=>Y.loadMod('compart',()=>Y.loadMod('compset',()=>{if(root)draw();})),()=>{compAsked=false;});}
    return Y.mods.compset;
  };
  function compView(){const m=compSet();return m?m.view(compQuote(liveShop())):'<p>불러오는 중이에요.</p>';}
  // comp-one-v1: id '' or 'all' = the big set, else one competition. The big set takes off what was paid for single competitions and for the EPL and
  // Champions League sets (and their single pieces). Those receipts are then tied to it and cannot be refunded any more.
  function compQuote(s,id){
    const m=Y.mods.compset,unit=X.CUR.per,keys=[],big=!id||id==='all',k0='comp.'+(big?'all':id);
    if(!big&&m.SET[id]){
      const q=ledgerQuote(s,m.SET[id]);
      return {...q,own:q.owned,need:q.owned?0:Math.max(0,q.due-q.wallet),set:1,one:x=>compQuote(s,x)};
    }
    if(big){
      for(const id of ['isle','nova']){
        const k='ovset.'+id;
        if(s.own?.[k]&&receiptValue(s,k))keys.push(k);
        keys.push(...receiptLinks(s,k).filter(x=>receiptValue(s,x)));
      }
      Object.keys(m.ONE).forEach(x=>{if(s.own?.['comp.'+x]&&receiptValue(s,'comp.'+x))keys.push('comp.'+x);});
    }
    const list=big?m.PRICE:m.ONE[id],credit=Math.min(list,keys.reduce((v,k)=>v+receiptValue(s,k),0)/unit),due=Math.round(list-credit),wallet=Math.max(0,(s.earned||0)-(s.spent||0))/unit;
    const own=!!(s.own?.['comp.all']||s.own?.[k0]),blocked=X.ov||(data()).archive?'읽기 전용이에요':!s.ret4?'장부를 저장하지 못했어요':!(list>0)?'가격을 확인해 주세요':'';
    return {key:k0,list,credit:list-due,due,wallet,own,keys,blocked,need:own?0:Math.max(0,due-wallet),one:x=>compQuote(s,x),token:JSON.stringify([ledgerStamp(s),k0,due,keys,own,blocked])};
  }
  const compName=id=>id==='all'?'대회 큰 세트':Y.mods.compday?.COMP[id]?.[0]||'대회 세트';
  function compBuy(id){
    const m=compSet();if(!m||!m.sale())return;
    id=id||'all';
    const q=compQuote(liveShop(),id),name=compName(id);
    if(q.own||q.blocked||q.need)return notify(q.blocked||(q.need?fmt(q.need)+' 부족해요.':'이미 갖고 있어요.'));
    const left='<p>산 뒤 남는 코인　'+fmt(q.wallet-q.due)+'</p>';
    if(q.set){
      // the overlay set itself: also worn by hand whenever the user likes, and refunded like any other set
      pending={title:'구매 확인',button:fmt(q.due)+'로 사기',done:name+' 모습을 샀어요. 다음 경기의 대회에 맞춰 바뀌어요.',
        html:'<p>'+esc(name)+'　'+fmt(q.due)+'</p>'+left+'<p>'+esc(setName(split(m.SET[id])[1]))+' 세트예요. 대회와 상관없이 늘 입을 수도 있어요.</p>',
        run:()=>{const eq=JSON.stringify(liveShop().eq||{}),off=JSON.stringify(liveShop().shop2Off||{}),ok=buy(q,s=>{s.eq=JSON.parse(eq);s.shop2Off=JSON.parse(off);return true;});if(ok)m.bought();return ok;}};
      return draw();
    }
    pending={title:'구매 확인',button:id==='all'?'전부 받기':fmt(q.due)+'로 사기',done:id==='all'?'대회 큰 세트를 받았어요. 이제 다음 경기의 대회에 맞춰 바뀌어요.':name+' 모습을 샀어요. 다음 경기의 대회에 맞춰 바뀌어요.',
      html:'<p>'+esc(name)+'　'+fmt(q.due)+'</p>'+(q.credit?'<p>이미 산 값 '+fmt(q.credit)+'를 뺐어요. 산 것은 그대로 쓸 수 있지만 따로 환불할 수는 없어요.</p>':'')+left+'<p>'+(id==='all'?'이 세트는 환불이 안 돼요.':'대회 하나는 환불이 안 돼요. 나중에 대회 큰 세트를 사면 이 값만큼 빠져요.')+'</p>',
      run:()=>{
        const ok=tx(s=>{
          const now=compQuote(s,id),at=Date.now(),raw=Math.round(now.due*X.CUR.per);
          if(now.token!==q.token||now.own||now.need||now.blocked)return false;
          s.spent+=raw;s.own[now.key]=1;s.paid=s.paid||{};s.paid[now.key]=[raw,at];if(id==='all')s.compLinks=now.keys;
        });
        if(ok)m.bought();
        return ok;
      }};
    draw();
  }
  // club-stall-v1: the shop front of the ledger (mod-clubstall.js, read when this page is opened)
  let stallAsked=false;
  const stall=()=>{
    if(!Y.mods.clubstall&&!stallAsked){stallAsked=true;Y.loadMod('clubstall',()=>{if(root&&ui.group==='ledger')draw();},()=>{stallAsked=false;});}
    return Y.mods.clubstall;
  };
  function ledgerView(s){
    const rows=Object.entries(s.paid||{}).filter(([k,r])=>r&&r[0]>0&&valid(k)).sort((a,b)=>b[1][1]-a[1][1]);
    const first=Object.keys(s.wish||{}).filter(k=>s.wish[k]).map(entry).find(i=>i&&!i.own&&!i.blocked)||
      allKeys().map(entry).filter(i=>i&&!i.own&&!i.blocked).sort((a,b)=>a.due-b.due)[0];
    const lines=(s.x3?.log||[]).slice(0,10).map(r=>'<p>'+esc(r.nm)+'　'+fmt(r.pr/X.CUR.per)+'</p>').join('');
    const receipt=([k,r])=>{
      const i=entry(k);
      return '<div class="ys2-row">'+(/^comp\./.test(k)?cmd('go','comp',compName(split(k)[1])):i?cmd('detail',k,i.name):esc(k))+'<span>'+fmt(r[0]/X.CUR.per)+'</span>'+
        (refundInfo(k)?cmd('refund',k,'환불 조건 보기'):'')+'</div>';
    };
    const recent=(s.log||[]).filter(r=>r&&!r.pot&&!r.qr).slice(0,10);
    return '<section class="ys2-books"><h2>구단 매점</h2>'+(stall()?stall().html(s,X.CUR.per):'')+'<div class="ys2-panel"><h3>남은 코인　'+fmt(X.wallet()/X.CUR.per)+'</h3>'+
      '<p>번 코인　'+fmt(s.earned/X.CUR.per)+'　 ·　 쓴 코인　'+fmt(s.spent/X.CUR.per)+'</p>'+
      (first?'<p>'+(first.wish?'찜 목표':'가까운 목표')+'　'+cmd('detail',first.key,first.name)+'　'+fmt(first.due)+(first.need?'　'+fmt(first.need)+' 부족'+(first.matches?' · 약 '+first.matches+'경기':''):'　구매 가능')+'</p>':'')+
      '<p>'+(recent.length<3?'경기가 적어 어림값':'최근 정산 '+recent.length+'경기')+'　경기당 '+fmt(Math.round(X.perMatch()/X.CUR.per))+'</p></div>'+
      '<div class="ys2-panel"><h3>사용 범위와 소리</h3><p>'+cmd('scope','',B.shared()?'모든 커리어 · 전환':'이번 커리어 · 전환')+
      cmd('sound','',s.snd===false?'효과음 켜기':'효과음 끄기')+cmd('go','all','전체 상품')+(document.querySelector('[data-pt="coins"]')?cmd('town','','마을 상점'):'')+'</p></div>'+
      '<div class="ys2-panel"><h3>구매 내역</h3><p>산 값 기준 · 자진 환불은 대상 상품만 시즌당 3회까지</p>'+
      (rows.map(receipt).join('')+lines||'아직 구입한 상품이 없어요.')+'</div>'+
      '<div class="ys2-panel"><h3>정리 내역</h3>'+((s.rlog||[]).slice(0,12).map(r=>'<p>'+esc(r.why||entry(r.k)?.name||r.key||r.k||'단종 환급')+'　'+fmt((r.v||0)/X.CUR.per)+'</p>').join('')||'정리 내역이 없어요.')+'</div></section>';
  }
  // goal-foe-v1 (jacob 12-24 22:42 KST): one purchase serves our goals and the goals against. The scene for ours is the worn piece, the one against is
  // pieces.goal.against in the FM settings. Without FM only the first can be chosen.
  const GOAL_FX=/^ovgoal\.(manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick|glass|grass|block|pulse|brush|net|flood|mosaic|smoke|shutter|chant|wcup|kleague|news|arena|gift|variety|dragon|space|trophy|marquee|dancheong|wave|stained|origami|scratch|thunder|blossom|cake|s\d\d)$/;
  const foeOf=c=>{const g=c&&c.pieces&&c.pieces.goal;return g&&g.on===true&&g.theirs!==false?g.against||'line':'';};
  function setFoe(id,said,both){
    Y.loadMod('goalpick',()=>{const p=Y.mods.goalpick;
      p.save(c=>{const n=p.patch(c,'foe',id).goal;if(both)n.ours=true;goalSet=p.apply(JSON.parse(JSON.stringify(c)),n);return n;}).then(()=>notify(said),()=>{goalSet=null;langAt=0;notify('실점 장면은 저장하지 못했어요. FM이 켜져 있을 때 다시 골라 주세요.');});
    },()=>notify('실점 장면은 저장하지 못했어요. 다시 골라 주세요.'));
  }
  // After a refund: a scene that is no longer owned leaves the goals against too.
  function foeCheck(){
    if(!GOAL_FX.test('ovgoal.'+(goalSet?.pieces?.goal?.against||'crst')))return;
    Y.loadMod('goalpick',()=>{Y.mods.goalpick.save(c=>{const a='ovgoal.'+(c.pieces?.goal?.against||'');return GOAL_FX.test(a)&&!ledgerOwn(liveShop(),a)?{against:'line'}:null;}).then(()=>{langAt=0;},()=>{});});
  }
  const goalSeg=(op,rows)=>'<div class="ys2-scenes ys2-goalfor">'+rows.map(r=>'<button type="button" data-do="'+op+'" data-val="'+r[0]+'" aria-pressed="'+!!r[2]+'">'+r[1]+'</button>').join('')+'</div>';
  function goalUse(i){
    if(!i.own||!GOAL_FX.test(i.key))return '';
    if(!goalSet)return '';
    return '<div class="ys2-info"><b>쓰는 곳</b>'+goalSeg('goaluse',[['us','우리 골',i.wear],['foe','실점',foeOf(goalSet)===i.id]])+'</div>';
  }
  function startBuy(key){
    const orig=entry(key), use=orig?.cat==='use';
    if(orig?.target&&ui.view!=='detail'){detail(key);return draw();}
    if(!orig?.canBuy)return notify(orig?.blocked||'구매 조건을 다시 확인해 주세요.');
    const q=use?null:quote(key), item=use?orig:entry(q.key);
    const linked=q?.all||q?.linked||[];
    const html=linked.length?'<p>'+esc((q.all?'구성품　':'함께 묶을 단품　')+linked.map(k=>entry(k)?.name+(q.all&&!q.keys.includes(k)?' (보유)':'')).join(' · '))+'</p>':'';
    pending={item,subtitle:item.six&&q.linked.length?'6종 중 '+q.linked.length+'개 보유':'',html:html+(extras()?.confirm(item)||''),button:use?'구매하고 사용':'구매하고 입기',
      message:use?'':item.six?(covered(liveShop(),item.key).length?'따로 입던 단품 '+covered(liveShop(),item.key).length+'개도 이 세트로 바뀌어요. 산 것은 그대로 있어요.':'구매하면 바로 입어요.'):'구매하면 바로 입어요.',
      refund:use?'':item.six?'환불할 때는 세트와 차감한 단품이 함께 돌아가요.':item.cat==='set'?'함께 산 구성품 단위로 환불해요.':'구입 기록 기준으로 환불해요.',
      help:'대상 상품은 산 값의 절반을 돌려받아요. 시즌당 3회까지 가능하며, 선물과 한 번 쓰기는 제외돼요.',
      run:()=>use?extras()?.consume(item):buy(q,(s,k)=>{detach(s);return !extras()||extras().mutate(s,k);})};
    if(item.six&&DAYS[item.id]){
      pending.button=fmt(q.due)+'로 사기';pending.message=S.dayWords[item.id]+' 저절로 입고, 다음 날 쓰던 모습으로 돌아와요.';pending.done='샀어요. 그날이 되면 저절로 바뀌어요. 늘 입고 싶으면 입기를 누르세요.';
      pending.run=()=>{const eq=JSON.stringify(liveShop().eq||{}),off=JSON.stringify(liveShop().shop2Off||{});return buy(q,s=>{s.eq=JSON.parse(eq);s.shop2Off=JSON.parse(off);return true;});};
    }
    if(!use&&GOAL_FX.test(q.key)&&goalSet){
      ui.goalFor='us';
      pending.message='';pending.top=()=>'<div class="ys2-info"><b>어디에 쓸까요?</b><p>한 번 사면 두 곳에 다 쓸 수 있어요.</p>'+goalSeg('goalfor',[['us','우리 골'],['foe','실점'],['both','둘 다']].map(r=>r.concat(ui.goalFor===r[0])))+'</div>';
      const before=liveShop().eq.ovgoal||'base',plain=pending.run;
      pending.run=()=>{
        const to=ui.goalFor,ok=to==='foe'?buy(q,(s,k)=>{s.eq.ovgoal=before;return !extras()||extras().mutate(s,k);}):plain();
        if(ok&&to!=='us')setFoe(split(q.key)[1],to==='foe'?'실점 장면으로 저장했어요':'우리 골과 실점에 같이 저장했어요',to==='both');
        return ok;
      };
    }
    draw();
  }
  function askRefund(k){
    const r=refundInfo(k);
    if(!r||!r.left)return notify('이번 시즌 환불 가능 횟수를 확인해 주세요.');
    pending={title:'환불 확인',button:'환불하기',html:'<p>'+esc(r.keys.map(x=>entry(x)?.name||x).join(' · '))+'</p><p>사용 권리가 사라져요. 산 값의 절반인 '+fmt(r.amount)+'를 돌려받아요.</p><p>이번 시즌 남은 횟수　'+r.left+'회</p>',run:()=>{const ok=refund(k,r.token);if(ok&&r.keys.concat(k).some(x=>/^(ovgoal|ovset)\./.test(x)))foeCheck();return ok;}};
    draw();
  }
  function accept(){
    const c=pending;if(!c)return;
    pending=null;
    let ok=false;
    try{ok=c.run();}catch(_){ok=false;}
    if(ok&&!c.keepUndo)forgetUndo();
    notify(ok?c.done||'저장했어요':'저장하지 못했어요. 금액과 보유 상태를 확인해 주세요.');
  }
  function switchMode(){
    const shared=B.shared();
    pending={title:'사용 범위를 바꿀까요?',button:'전환하기',
      html:'<p>'+(shared?'지금 쓰는 장부를 이번 커리어로 복사해요.':'공유 장부가 있으면 그 장부로 바꿔요. 없으면 지금 장부로 시작해요.')+'</p>',
      run:()=>{B.mode(!shared);scopeKey=B.key();B.sync();return B.shared()!==shared;}};
    draw();
  }
  function mount(key,close){
    if(!X.isOpen()||X.ov)return;
    const s=B.sync();
    if(!s)return close();
    if(scopeKey!==B.key()){forgetUndo();extras()?.close();}
    scopeKey=B.key();seenDay=ledgerDay();quit=close;
    if(!root){
      try{X.apply();}catch(e){}   // shop-apply-v1 (Fable FIX-1): worn looks reach <body> on open, as the old shOpen did
      priorFocus=document.activeElement;
      root=document.createElement('div');root.id='ys2';root.setAttribute('role','dialog');
      root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Y코인 상점');
      document.body.appendChild(root);
      for(const type of ['click','input','change','compositionend'])root.addEventListener(type,dispatch);
      window.addEventListener('keydown',keyboard,true);
    }
    const k=String(key||'').replace(':','.'),[cat]=split(k);
    if(town(cat)){
      const townLink=document.querySelector('[data-pt="coins"]');
      if(townLink){quit();townLink.click();return;}
      nav('room');ui.notice='마을 장식과 직조는 마을 상점에서 골라요.';
    } else if(k&&k.includes('.')){
      const at=tabOf(k)||(partFamily(k)?['sets','six']:['all']);
      nav(at[0],at[1]);
      detail(k);
    } else {
      const at=cat==='sea'?['calendar']:TABS[cat]||OLD[cat]||/^(mine|all|ledger)$/.test(cat)?[cat]:places[cat]&&tabOf(cat+'.-')||['room'];
      nav(at[0],at[1]);
    }
    // Only the first visit in a new, per-file shop. The old balance is a manual
    // choice in Backup, never a transfer or a reason to open another dialog.
    const raw=data().careerRaw||data().career, id='yagobi.cidpick', state=Y.loadJson(id,{}), prior=state?.prior?.[raw];
    if(!B.shared()&&prior&&!prior[1]&&data().career===raw){
      ui.notice='이전 지갑 보관 중 · 기록 백업 › 예전 기록 이어 쓰기';
      prior[1]=1;Y.saveJson(id,state);
    }
    draw();
    root.querySelector('[data-do="close"]')?.focus({preventScroll:true});
  }
  function unmount(){
    clearTimeout(playing);
    quietDemo();extras()?.close();forgetUndo();pending=null;tries=[];endHtml='';endKeep={};
    window.removeEventListener('keydown',keyboard,true);
    root?.remove();root=null;ui=null;
    if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});
    priorFocus=null;
    try{X.apply();}catch(e){}   // shop-apply-v1: and on close (committed wear only; try-on lives in its own copy)
  }
  // scene-lang-v1: the previews speak the language set for the scenes in FM (pieces.goal.lang). Read again at most every five seconds.
  let langAt=0,langJob=null,goalSet=null;   // goalSet: pieces.goal as last read (goal-foe-v1)
  function sceneLang(){
    if(!langJob||Date.now()-langAt>5000){langAt=Date.now();langJob=fetch('/api/infm/config',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{const c=j&&j.cfg||j||{},was=JSON.stringify(goalSet);goalSet=c.on===undefined?null:c;if(JSON.stringify(goalSet)!==was&&ui?.view==='detail'&&/^ovgoal\./.test(ui.selected))setTimeout(draw,0);return c.pieces?.goal?.lang==='en';}).catch(()=>false);}
    return langJob;
  }
  function draw(){
    if(!root||!X.isOpen()||X.ov||painting)return;
    painting=true;
    try{
      const v=model(), focus=document.activeElement, op=focus?.dataset?.do, val=focus?.dataset?.val;
      const grid=root.querySelector('.ys2-grid'), scroll=grid?.scrollTop||ui.scroll||0;
      const old=root.querySelector('.ys2-crumbs')&&root.querySelector('.ys2-scroll')?.scrollTop;
      const prev=!!root.querySelector('.ys2-veil');
      root.innerHTML=page(v);
      const next=root.querySelector('.ys2-grid');
      if(next){
        next.scrollTop=scroll;ui.scroll=0;
        if(v.more)next.addEventListener('scroll',()=>{
          if(root?.contains(next)&&next.scrollHeight-next.scrollTop-next.clientHeight<90){
            ui.limit+=16;ui.scroll=next.scrollTop;draw();
          }
        },{passive:true});
      }
      if(old&&root.querySelector('.ys2-crumbs'))root.querySelector('.ys2-scroll').scrollTop=old;
      if(pending&&!prev)root.querySelector('.ys2-actions [data-do=cancel]')?.focus({preventScroll:true});
      else if(op)Array.from(root.querySelectorAll('[data-do]')).find(n=>n.dataset.do===op&&n.dataset.val===val)?.focus({preventScroll:true});
      const i=v.selected;
      if(!awaiting&&!Y.shopImg&&i&&(/^(dth|ltb)$/.test(i.cat)||i.cat==='ovset'&&!i.six)){
        awaiting=true;Y.loadMod('shopimg',()=>{if(root&&Y.shopImg)draw();},()=>{awaiting=false;});
      }
    }finally{painting=false;}
    afterDraw();
  }
  function afterDraw(){
    // The picture files hold a few sets each (dev/ovt/shopart.py); each is read only when one of its sets is on show.
    for(const n of root.querySelectorAll('[data-ovt-art]')){
      const look=n.dataset.ovtArt,file=/^(docu|tifo|tick)$/.test(look)?'ovtart8':/^(term|note|pixel|knit)$/.test(look)?'ovtart5':/^(medal|debut)$/.test(look)?'ovtart7':/^(duel|frost)$/.test(look)?'ovtart6':/^(isle|nova|fcut)$/.test(look)?'ovtart4':/^(crst|hanji|pure|dlab|metro|isle|nova|fcut)$/.test(look)?'ovtart3':/^(alley|snack|bill|groovy)$/.test(look)?'ovtart2':'ovtart';
      if(Y.ovtArt?.[look]||artAsked[file])continue;
      artAsked[file]=1;Y.loadMod(file,()=>{if(root&&Y.ovtArt)draw();},()=>{artAsked[file]=0;});
    }
    if(!(Y.shelfArt&&Y.mods.singles)&&!artAsked.shelf){artAsked.shelf=1;const miss=()=>{artAsked.shelf=0;};Y.loadMod('shelfart',()=>Y.loadMod('singles',()=>{if(root)draw();},miss),miss);}
    clearTimeout(playing);
    paintEnd();
    if(ui?.tour)playing=setTimeout(()=>{if(!root||!ui?.tour||pending)return;const n=STAGES.findIndex(a=>a[0]===ui.stage);if(n>3){ui.tour=false;return stageDraw();}if(!document.hidden)ui.stage=STAGES[n+1][0];stageDraw();},4200);
    if(ui?.play&&ui.view==='detail')playing=setTimeout(()=>{if(!root||!ui?.play||pending||document.hidden)return;const i=entry(ui.selected);ui.slot=(ui.slot+1)%(i?.parts?i.parts.length:i?.six?FIVE.test(i.id)?9:6:1);draw();},2600);
    if(root.querySelector('canvas[data-mo]')) sceneLang().then(en=>Y.loadMod('momentfx',()=>{if(root)Y.mods.momentfx.shop(root,Y.state?.data,en);}));
    if(root.querySelector('canvas[data-gx]')) sceneLang().then(en=>Y.loadMod('goalfx',()=>{if(root)Y.mods.goalfx.shop(root,Y.state?.data,en);}));
  }
  // Only the stage changes: the shelf keeps its place and its pictures are not painted again.
  function stageDraw(){
    const box=root?.querySelector('.ys2-stagebox');
    if(!box||pending)return draw();
    const v=model(), tmp=document.createElement('div');
    tmp.innerHTML=page(v);
    const next=tmp.querySelector('.ys2-stagebox');
    if(!next)return draw();
    const op=document.activeElement?.dataset?.do, val=document.activeElement?.dataset?.val, had=box.contains(document.activeElement);
    box.replaceWith(next);
    if(had)Array.from(next.querySelectorAll('[data-do]')).find(n=>n.dataset.do===op&&n.dataset.val===val)?.focus({preventScroll:true});
    afterDraw();
  }
  // The window at the end of a match, drawn small by the code that draws the real one (app.js ftLook, or the report of mod-halftime.js), so it is
  // always the one the user gets. A match in the same shape as the stored ones; the names are the user's own squad where there is one.
  let endHtml='', endKeep={};
  function endMatch(){
    const d=data(), men=(d.squad||[]).filter(p=>p&&p.name).slice(0,11).map(p=>p.name), R=[7.1,7.4,7.0,6.9,7.3,7.8,7.2,8.4,7.5,8.1,6.8];
    const side=(names,r,g)=>R.map((x,n)=>({name:names[n]||(r?'우리 ':'상대 ')+(n+1)+'번',rating:r?x:+(x-.7).toFixed(1),goals:g[n]||0,assists:r&&n===7?1:0,shots:n>6?2:0,passes:40-n,passesOk:34-n,cond:80-n}));
    const club=d.club||'우리 팀';
    return {date:d.gameDate||'',home:club,away:'상대 팀',mineHome:true,comp:(d.next||[])[0]?.comp||'리그',hs:2,as:1,done:true,live:false,period:'Full Time',time:"90'",homeLogo:(d.liveMatch?.match?.home===club?d.liveMatch.match.homeLogo:null)??d.logo,
      hMen:side(men,true,{9:1,7:1}),aMen:side([],false,{9:1}),hStats:{ExpectedGoals:1.86,TotalShots:14,ShotsOnTarget:6,TotalPossession:57,PassCompletionPercentage:86},aStats:{ExpectedGoals:.74,TotalShots:8,ShotsOnTarget:3,TotalPossession:43,PassCompletionPercentage:79}};
  }
  function paintEnd(){
    const boxes=root?Array.from(root.querySelectorAll('[data-end]')):[];
    if(!boxes.length)return;
    const make=look=>{
      const inner=document.createElement('div');inner.className='ys2-endin ht-ov';inner.setAttribute('aria-hidden','true');
      let pop=null;
      try{
        const m=endMatch();
        if(Y.ftLook)pop=Y.ftLook(inner,data(),{date:m.date,comp:m.comp,opp:m.away,home:true,gf:2,ga:1,res:'W'},{mineHome:true,hMen:m.hMen,aMen:m.aMen,hStats:m.hStats,aStats:m.aStats,pts:[],ev:[]});
        else if(Y.mods.halftime?.look){inner.innerHTML=endHtml||(endHtml=Y.mods.halftime.look(data(),m));pop=inner.querySelector('.ht-pop');}
      }catch(_){pop=null;}
      if(!pop)return null;
      if(endLook(look)){pop.setAttribute('data-ovt',look);Y.loadMod('ovt',()=>{try{Y.mods.ovt.need(look);}catch(_){}});}
      inner.querySelectorAll('button,a,input,label').forEach(n=>n.tabIndex=-1);
      inner.inert=true;
      return {inner,pop};
    };
    // A copy is made once and moved into the new page after every press; all are placed first and measured after, so the page is laid out once.
    const go=()=>{
      if(!root)return;
      const L=boxes.filter(b=>b.isConnected&&!b.querySelector('.ys2-endin')).map(box=>{const k=box.dataset.end+'|'+(box.dataset.fit||'')+'|'+Y.ourCast(data()).id;return {box,c:endKeep[k]||(endKeep[k]=make(box.dataset.end))};}).filter(x=>x.c);
      L.forEach(({box,c})=>{box.querySelector('.s2a-art')?.remove();box.append(c.inner);});
      // every copy of one kind of place has the same size, so only the first is measured (the browser skips the ones out of sight)
      const fit=()=>['all',''].forEach(kind=>{
        const same=L.filter(x=>(x.box.dataset.fit||'')===kind), one=same[0];
        if(!one)return;
        const W=one.box.clientWidth,H=one.box.clientHeight,w=one.c.pop.offsetWidth,h=one.c.pop.offsetHeight;
        if(!w||!h||!W)return;
        const k=kind?Math.min(W/w,H/h):W/w, move='translate('+Math.max(0,(W-w*k)/2)+'px,'+(kind?Math.max(0,(H-h*k)/2):0)+'px) scale('+k+')';
        same.forEach(x=>{x.c.inner.style.transform=move;});
      });
      fit();setTimeout(fit,400);
    };
    if(Y.ftLook)go();else Y.loadMod('halftime',go,()=>{});
  }
  function dispatch(e){
    const t=e.target.closest('[data-do],[data-search]');
    if(!t||!root.contains(t)||e.isComposing)return;
    if(scopeKey!==B.key()||seenDay!==ledgerDay()){mount('',quit);return notify('장부가 바뀌어 홈으로 돌아왔어요.');}
    if(t.hasAttribute('data-search')){
      if(e.type==='input'||e.type==='compositionend'){
        const cursor=t.selectionStart,value=t.value,local=ui.local;
        if(ui.view!=='list'||ui.group!=='all'){nav('all');ui.local=local;}
        ui.q=value;ui.selected='';ui.limit=16;ui.notice='';draw();
        const field=root.querySelector('[data-search]');field.focus();field.setSelectionRange(cursor,cursor);
      }
      return;
    }
    const op=t.dataset.do,k=t.tagName==='SELECT'?t.value:t.dataset.val;
    if(op==='generic')return;
    if(op.startsWith('sp-'))return extras()?.handle(op,t.dataset.val,t,e);
    if(e.type!==(t.tagName==='SELECT'?'change':'click'))return;
    e.preventDefault();e.stopPropagation();
    if(pending&&op!=='cancel'&&op!=='accept'&&op!=='goalfor')return;
    ui.notice='';if(op!=='play')ui.play=false;if(op!=='tour')ui.tour=false;const stopping=op==='listen'&&stopDemo;quietDemo();if(stopping)return draw();
    if(op==='close')return quit();
    if(op==='cp-buy')return compBuy(k);
    if(op.startsWith('cp-')){compSet()?.act(op,k);return draw();}
    if(op==='go')nav(k);
    else if(op==='back')return back();
    else if(op==='stage'){ui.stage=k;return stageDraw();}
    else if(op==='tour'){ui.tour=!ui.tour;if(ui.tour)ui.stage='live';return stageDraw();}
    else if(op==='untry'){tries=k?tries.filter(x=>x!==k):[];if(!k||ui.focus===k)ui.focus='';}
    else if(op==='buyall')return buyAll();
    else if(op==='play'){if(ui.view!=='detail'||ui.selected!==k)detail(k);const on=!ui.play;ui.play=on;if(on)ui.slot=0;}
    else if(op==='tryone')return tryOne(k);
    else if(op==='turn')return turnSet(k);
    else if(op==='day'){const M=Y.mods.compday;if(M){const c=M.cfg();c.occ=c.occ||{};c.occ[k]=dayOn(k)?0:1;M.set(c);}}
    else if(op==='ovset'){quit();Y.loadMod('ovck',()=>{try{Y.mods.ovck.toggleMc();}catch(_){}});return;}
    else if(op==='detail')detail(k);
    else if(op==='preview')ui.selected=k;
    else if(op==='pick'){
      const i=entry(k);
      if(!i)return;
      if(i.id==='base'){
        const prior=liveShop().eq[i.cat];
        return prior&&prior!=='base'?toggle(i.cat+'.'+prior):notify('이미 기본 모습이에요.');
      }
      const room=ui.view==='list'||ui.view==='mine'&&ui.tab!=='on';
      if(room&&!i.target&&(i.own||tryOn(k))){ui.focus=k;ui.stage=stageOf(k)||(/^(live|goal|win|cup|end)$/.test(ui.stage)?ui.stage:'live');}
      if(i.own)return toggle(k);
      if(!room||i.target)detail(k);
      if(i.cat==='horn'&&tries.includes(k)&&!isSilent())stopDemo=X.demo('horn',i.id);
    }
    else if(op==='slot')ui.slot=+k;
    else if(op==='compare')ui.current=k==='current';
    else if(op==='buy')return startBuy(k);
    else if(op==='accept')return accept();
    else if(op==='goalfor')ui.goalFor=k;
    else if(op==='goaluse'){
      const i=entry(ui.selected);if(!i)return;
      if(k==='us')return toggle(i.key);
      const on=foeOf(goalSet)===i.id;return setFoe(on?'line':i.id,on?'실점은 얇은 한 줄로 돌렸어요':'실점 장면으로 저장했어요');
    }
    else if(op==='cancel')pending=null;
    else if(op==='refund')return askRefund(k);
    else if(op==='tab'){if(ui.view==='custom'||ui.group==='all')nav('room',k);Object.assign(ui,{tab:k,kind:'',filter:'all',limit:16,selected:'',slot:0,scroll:0,stage:'',focus:''});root.querySelector('.ys2-grid')?.scrollTo(0,0);}
    else if(op==='more')ui.limit+=16;
    else if(op==='town'){const t=document.querySelector('[data-pt="coins"]');if(t){quit();t.click();}return;}
    else if(op==='goods'){   // club-goods-v1
      const G=stall(),g=G&&G.next(liveShop());if(!g)return;
      if(X.wallet()<G.COST*X.CUR.per)return notify('코인이 모자라요. 기념 상품은 '+fmt(G.COST)+'예요.');
      return notify(tx(s=>G.make(s,g,X.CUR.per),false)?g.t+'를 매점에 내놓았어요.':'만들지 못했어요. 다시 눌러 주세요.');
    }
    else if(op==='scope')return switchMode();
    else if(op==='sound')return notify(tx(s=>{s.snd=s.snd===false;},false)?'효과음 설정을 저장했어요.':'저장하지 못했어요.');
    else if(op==='off')return feature.off?feature.off(k):B.shAllOff();
    else if(op==='unify')return unify(k);
    else if(op==='undo')return feature.undo?.();
    else if(op==='rewear')return feature.rewear?.();
    else if(feature.controlsAction?.(op,k))return;
    else if(feature.searchAction?.(op,k))return;
    draw();
  }
  function keyboard(e){
    if(!root||e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();return back();}
    if(e.key==='/'&&!pending&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)){e.preventDefault();root.querySelector('[data-search]')?.focus();}
    if(e.key==='Tab'){
      const nodes=Array.from((root.querySelector('.ys2-dialog')||root).querySelectorAll('button:enabled,input,select,summary')).filter(n=>n.getClientRects().length);
      const first=nodes[0],last=nodes[nodes.length-1];
      if(e.shiftKey?e.target===first:e.target===last){e.preventDefault();(e.shiftKey?last:first)?.focus();}
    }
    if(root.contains(e.target))e.stopPropagation();
  }
  X.shop2Tx=tx;
  function switchFile(){
    if(!root)return;
    const back=quit;
    unmount(); // also discard a pending confirmation, try-on, extras and undo
    mount('mine',back);
  }
  S.shop2={open:mount,close:unmount,refresh:draw,switchFile,quote,price,refundInfo,refund,
    off:group=>feature.off?.(group),
    find(q){if(!root)return;nav('all');ui.q=q;draw();},
    preview(o){if(!root)return;const c=Object.keys(o||{})[0];if(c)detail(c==='__set'?'set.'+o[c]:c+'.'+o[c]);draw();},
    buy(c,id){const k=c+'.'+id;if(!root||!entry(k)?.canBuy)return false;startBuy(k);return false;},
    // ov-set-shop-v1 (12-23): the 👁 오버레이 설정 window lists what the user owns and wears it with the same rules as the shop itself
    // (toggle = ledger check + one saved change). Nothing is bought or priced here.
    mine(cats){const out={};try{const keys=allKeys();cats.forEach(c=>{const rows=[];[c+'.base'].concat(keys.filter(k=>split(k)[0]===c&&split(k)[1]!=='base')).forEach(k=>{const i=entry(k);if(i&&(i.own||i.id==='base'))rows.push({key:k,name:i.name,wear:i.id==='base'?false:!!i.wear});});
      if(rows.length&&!rows.some(r=>r.wear))rows[0].wear=true;out[c]=rows;});}catch(e){}return out;},
    // ov-studio-v1: one row of the settings window: owned first, then what is still on sale, newest first. Looking only; a price opens the shop.
    shelf(cat,n){try{const L=allKeys().filter(k=>split(k)[0]===cat).reverse().map(entry).filter(i=>i&&!i.fmOnly&&!isSeason(i.id)&&(i.own||!saleBlock(i.key))),own=L.filter(i=>i.own).sort((a,b)=>!!b.wear-!!a.wear);
      return own.concat(L.filter(i=>!i.own)).slice(0,Math.max(n,own.length)).map(i=>({key:i.key,id:i.id,name:i.name,own:i.own,wear:!!i.wear,price:i.due}));}catch(e){return [];}},
    // mix = put back as it was (the undo of the settings window): a set does not take the single pieces off then
    wear(key,mix){try{const [c,id]=split(key);if(id==='base'){const cur=allKeys().find(k=>split(k)[0]===c&&split(k)[1]!=='base'&&active(liveShop(),k));return cur?toggle(cur):true;}
      return active(liveShop(),key)?mix||unify(key):toggle(key,mix);}catch(e){return false;}}
  };
  Y.mods.shop2=S.shop2;


// Shop view. Events are delegated.
function page(v) {
  const paths = {home:'M3 11L12 3L21 11V21H15V14H9V21H3Z',
    heart:'M12 21L3.5 12Q-1 5 6 3Q10 2 12 6Q14 2 18 3Q25 5 20.5 12Z',
    hanger:'M9 6A3 3 0 1 1 12 9V11L2 18V20H22V18L12 11',
    tv:'M3 4H21V17H3ZM8 21H16M12 17V21M9 8L15 11L9 14Z',
    pitch:'M2 4H22V20H2ZM12 4V20M9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12M2 9H5V15H2M22 9H19V15H22',
    chat:'M3 4H21V17H10L5 21V17H3ZM7 9H17M7 13H13',
    cards:'M7 5H21V21H7ZM3 17V2H16M11 10H17M11 14H15',
    book:'M4 3H20V21H4ZM8 3V21M12 8H16M12 12H16',
    shield:'M12 2L21 5V11Q21 18 12 22Q3 18 3 11V5ZM8 12L11 15L16 9',
    user:'M8 8A4 4 0 1 0 16 8A4 4 0 1 0 8 8M4 21Q4 15 12 15Q20 15 20 21',
    search:'M3 10A7 7 0 1 0 17 10A7 7 0 1 0 3 10M15 15L21 21',
    next:'M9 5L16 12L9 19',
    down:'M5 9L12 16L19 9',
    back:'M15 5L8 12L15 19',
    go:'M3 12H21M14 5L21 12L14 19',
    up:'M5 19L19 5M7 5H19V17',
    close:'M5 5L19 19M19 5L5 19',
    check:'M4 12L10 18L21 6',
    layers:'M12 3L22 8L12 13L2 8ZM2 12L12 17L22 12M2 16L12 21L22 16',
    ticket:'M2 5H22V10C19 10 19 14 22 14V19H2V14C5 14 5 10 2 10ZM15 5V8M15 11V13M15 16V19',
    tag:'M3 3H12L22 13L13 22L3 12ZM7 7L8 8',
    undo:'M9 4L3 10L9 16M3 10H14Q21 10 21 16V19',
    list:'M4 5H20M4 12H20M4 19H20',
    calendar:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 14H11M14 14H16',
    sound:'M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 4Q26 12 19 20',
    fit:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
    sliders:'M3 7H9M13 7H21M3 17H13M17 17H21M9 5V9H13V5ZM13 15V19H17V15Z',
    eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM9 12A3 3 0 1 1 15 12A3 3 0 1 1 9 12',
    box:'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22',
    plus:'M4 12H20M12 4V20',
    clock:'M2 12A10 10 0 1 0 22 12A10 10 0 1 0 2 12M12 6V12L16 14'};
  const groups = {room:'꾸미기', sets:'한 번에 바꾸기', mine:'내 것', ledger:'구단 매점', all:'전체 상품'};
  const concept = i => !!i && /^(manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(i.id) && /^(ovset|ovfjc|ovpp|ovtop|ovgoal|cap|ovother)$/.test(i.cat);
  // The concept sets dress the fan chat and the full-time window where the older ones had other-ground goals.
  const labels = ['득점 카드','선수 기록','정보창','골 장면','비서 자막',concept(v.selected || v.hero)?'종료 창':'타 구장'];
  const symbols = ['cards','list','tv','pitch','chat','layers','pitch','cards','shield'];
  const pack = i => i && i.parts && isPack(i.key) ? i.parts : null;
  if(pack(v.selected)) labels.splice(0,9,'골 장면','승리 장면','MOM 장면','페널티킥 선방');
  if(v.selected && v.selected.cat==='ovset' && FIVE.test(v.selected.id)) labels.push('승리 장면','우승 장면','페널티킥 선방');
  const six = i => i && (i.six || (i.cat === 'ovset' && /^(folio|sprint|orbit|bcast|manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(i.id)));
  const part = i => i && /^(ovfjc|ovpp|ovtop|ovgoal|cap|ovother)$/.test(i.cat);
  const bare = i => i ? String(i.name || '').replace(/ 세트$/,'').replace(/^(폴리오|스프린트|오비트|방송|만화 한 컷|오락실 대전|출발 안내판|나전칠기|유니폼|네온 골목|분식집 메뉴판|영수증|70년대 포스터|엠블럼|먹과 한지|깔끔 화이트|데이터 분석실|노선도) (정보창|득점 카드|선수 기록판|골 띠|비서 자막|타 구장 득점|팬 채팅|경기 종료 창)$/,'$1') : '기본';
  const slot = i => six(i) || pack(i) ? v.slot || 0 : i && i.slot >= 0 ? i.slot : 0;
  const sel = v.selected;
  const worn = v.worn || [], overs = v.overrides || [];
  const text = s => esc(String(s == null ? '' : s));
  const ico = (k,fill) => '<svg class="ys2-i" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round" fill="'+(fill?'currentColor':'none')+'" aria-hidden="true"><path d="'+(paths[k]||paths.box)+'"/></svg>';
  const button = (op,val,label,cls='',alt='',attrs='') => '<button type="button" data-do="'+op+'" data-val="'+text(val)+'" class="'+cls+'"'+
    (alt?' aria-label="'+text(alt)+'" title="'+text(alt)+'"':'')+(attrs?' '+attrs:'')+'>'+label+'</button>';
  const tog = b => 'aria-pressed="'+!!b+'"';
  const panel = (cls,html) => '<div class="ys2-panel '+cls+'">'+html+'</div>';
  const heading = (title,sub='',right='') => '<div class="ys2-title"><h2>'+text(title)+'</h2>'+(sub?'<span>'+text(sub)+'</span>':'')+right+'</div>';
  const link = (op,val,label) => button(op,val,text(label)+ico('next'),'ys2-link');
  const badge = (str,color='') => '<span class="ys2-badge '+color+'">'+text(str)+'</span>';
  const note = str => str ? '<div class="ys2-note">'+text(str)+'</div>' : '';
  const row = (title,value,cls='') => '<div class="ys2-row '+cls+'"><span>'+text(title)+'</span><strong>'+text(value)+'</strong></div>';
  const coin = '<span class="ys2-coin" aria-hidden="true">Y</span>';
  const price = i => i.own ? i.wear?'입는 중':i.included?'세트 포함':'보유' : i.due ? fmt(i.due) : '무료';
  const shortage = i => i.need>0 ? fmt(i.need)+' 부족'+(i.matches?' · 약 '+i.matches+'경기':'') : '';
  const heart = i => i.own&&!i.wish?'':button('wish',i.key,ico('heart',i.wish),'ys2-heart',i.name+(i.wish?' 찜 해제':' 찜하기'),tog(i.wish));
  // scene-side-v1 (PC 12-23: the white name lay on the white GOAL! picture): words beside a scene, never on it
  const artBox = (i,type,slotNo=0,txt='') => { const p=pack(i), a=art(p?{...i,cat:split(p[slotNo]||p[0])[0],id:split(p[slotNo]||p[0])[1]}:i,type,p?0:slotNo,v); return '<div class="ys2-art ys2-'+type+(txt&&a.includes('s2a-gx')?' ys2-side':'')+'">'+a+txt+'</div>'; };
  const shortKind = i => ({album:'앨범 표지',sbst:'점수판',ovchat:'창 틀',cap:'자막'})[i.cat] || i.kind;
  const isOverride = i => part(i) && i.slot>=0;
  const kindWorn = i => i.cat==='ovchat'?'팬 채팅 창 틀':i.cat==='ovother'&&concept(i)?'경기 끝 화면':isOverride(i)?labels[i.slot]+' 단품':shortKind(i);
  const status = i => six(i) && i.wear ? (6-overs.length)+'칸 적용' : i.benefit;
  const cats = i => text(i.when);
  const currentView = v.view==='detail' ? (tabOf(ui.selected)||[v.group])[0] : v.group;
  function header() {
    const tab = id => button('go',id,groups[id]+(id==='mine'&&worn.length?'<span>'+worn.length+'</span>':''),'ys2-navbtn','',id===currentView?'aria-current="page"':'');
    return '<div class="ys2-head"><div class="ys2-brand">'+button('go','room',coin+'<span>Y코인 상점</span>','','Y코인 상점 처음')+'</div>'+
      '<nav class="ys2-nav" aria-label="상점 분류">'+['room','sets','mine'].map(tab).join('')+'</nav>'+
      '<label class="ys2-search">'+ico('search')+'<input data-search type="search" autocomplete="off" aria-label="상품 찾기" placeholder="찾기" value="'+text(v.q)+'">'+(v.q?'':'<kbd>/</kbd>')+'</label>'+
      button('go','ledger',coin+fmt(v.wallet),'ys2-wallet','코인 내역 · '+fmt(v.wallet)+' · '+(v.scope || '이번 커리어'))+
      button('close','',ico('close'),'ys2-close','상점 닫기')+'</div>';
  }
  function itemIcon(i) {
    const k = i.cat==='ovset'?'tv':part(i)?'layers':i.cat==='album'?'book':i.group || 'box';
    return '<span class="ys2-chip ys2-c-'+k+'">'+ico(k)+'</span>';
  }
  const tryBtn = i => v.trial ? button('tryone',i.id,text(v.trial.name),'ys2-btn','',v.trial.off?'disabled':'') : '';
  // shop-room-v1: menu | stage and shelf | what is being tried on
  function menu() {
    const mark = v.view==='custom'||v.group==='all' ? '' : v.tab;
    return '<nav class="ys2-side" aria-label="'+text(groups[v.group]||'상점')+'">'+(v.tabs||[]).map(t=>
      (v.group!=='sets'&&HEADS[t.id]&&v.group!=='mine'?'<h5>'+HEADS[t.id]+'</h5>':'')+button('tab',t.id,'<span>'+text(t.name)+'</span>'+
      (t.count!=null||t.id==='on'?'<small>'+text(t.count==null?worn.length:t.count)+'</small>':''),'','',tog(t.id===mark))).join('')+'</nav>';
  }
  function filters() {
    const opts = {type:'새 상품 먼저',price:'가격 낮은 순',name:'이름순'};
    return '<div class="ys2-filters"><h3>'+text(v.title)+'</h3>'+[['all','전체'],['can','살 수 있는 것'],['new','새 상품'],['own','갖고 있는 것']].map(([id,s])=>
      v.group==='mine'&&id!=='all'?'':button('filter',id,s,'','',tog(id===v.filter))).join('')+'<span>'+v.total+'개</span>'+
      (v.kinds&&v.kinds.length?'<select data-do="kind" class="ys2-kind" aria-label="무엇을 바꾸는 상품인지"><option value="">모든 종류</option>'+v.kinds.map(k=>'<option'+(ui.kind===k?' selected':'')+'>'+text(k)+'</option>').join('')+'</select>':'')+
      '<select data-do="sort" aria-label="정렬">'+Object.keys(opts).map(k=>'<option value="'+k+'"'+(v.sort===k?' selected':'')+'>'+opts[k]+'</option>').join('')+'</select></div>';
  }
  function stage() {
    const s = v.scene, f = v.focus, end = s.end!=null;
    const pic = end ? '<div class="ys2-end" data-end="'+text(s.end)+'" data-fit="all"></div>' : s.html || (s.item ? artBox(s.item,'scene',six(s.item)?v.slot:0) : '');
    return '<div class="ys2-stagebox"><div class="ys2-stages" role="group" aria-label="볼 때">'+v.stages.map(([id,name])=>button('stage',id,text(name),'','',tog(id===v.stage))).join('')+
      button('tour','',v.tour?'■ <span>멈추기</span>':'▶ <span>처음부터 끝까지 보기</span>','ys2-btn',v.tour?'멈추기':'처음부터 끝까지 보기',tog(v.tour))+'</div>'+
      '<div class="ys2-stage">'+(pic||'<div class="ys2-none">'+text(s.none||'')+'</div>')+'</div>'+
      '<div class="ys2-say">'+(f?'<b>'+text(end&&f.cat==='ovother'?f.name.replace(/ 팬 채팅$/,''):f.name)+'</b><span>'+text(f.cat==='ovset'?'경기 중에 뜨는 것이 전부 이 모습으로 바뀌어요. 위에서 때를 골라 보세요.':end&&f.cat==='ovother'?'경기가 끝나면 나오는 창이 이 모습으로 바뀌어요.'+(/팬 채팅$/.test(f.name)?' 팬 채팅도 같이 바뀌어요.':''):f.desc||f.when)+'</span>'+button('detail',f.key,'자세히'+ico('next'),'ys2-link'):'<span>'+text(end?'경기가 끝나면 나오는 창이에요. 진짜 창을 그대로 줄여서 보여 줘요.':'아래 상품을 누르면 이 화면에 바로 입혀져요.')+'</span>')+'</div></div>';
  }
  function tile(i) {
    const on = i.wear || tries.includes(i.key), isEnd = i.cat==='ovother' && v.tab==='end', copy = isEnd;   // a small copy of the real window, so it is never out of date
    const amount = '<strong class="'+(i.own?'ys2-mint':'ys2-gold')+'">'+text(i.wear?'입는 중':i.own?'있음':price(i))+'</strong>';
    const more = i.own ? '' : i.blocked || (i.credit?'−'+fmt(i.credit):i.need>0?i.matches?i.matches+'경기 더':shortage(i):'');
    return '<div class="ys2-tilewrap'+(on?' ys2-selected':'')+'">'+
      button('pick',i.key,(copy?'<div class="ys2-art ys2-tile ys2-endtile" data-end="'+text(i.id)+'">'+art(i,'tile',5,v)+'</div>':artBox(i,'tile',slot(i)))+
        '<span class="ys2-name"><b title="'+text(i.name)+'">'+text(isEnd?setName(i.id).replace(/ 세트$/,''):i.name)+'</b>'+(NEWS(i.key)&&!i.own?'<em>새 상품</em>':'')+'</span><span class="ys2-caption">'+amount+text(more)+'</span>','ys2-pick',i.name+' · '+(i.wear?'벗기':i.own?'입기':on?'그만 입어 보기':'입어 보기'),tog(on))+
      heart(i)+button('detail',i.key,ico('eye'),'ys2-eye',i.name+' 자세히')+'</div>';
  }
  const line = (i,val,sub,op,opName) => '<div class="ys2-line">'+button('detail',i.key,artBox(i,'mini',slot(i))+'<span><small>'+text(kindWorn(i))+'</small><b>'+text(i.slot>=0?bare(i):i.name)+'</b>'+val+(sub?'<small>'+text(sub)+'</small>':'')+'</span>','',i.name+' 자세히')+button(op,i.key,ico('close'),'ys2-heart',i.name+' '+opName)+'</div>';
  function cartBox() {
    const c = v.cart, n = c.items.length;
    if(!n) {
      const rows = worn.slice(0,12);
      return '<aside class="ys2-cart"><h3>지금 입은 것'+(worn.length?' '+worn.length:'')+'</h3>'+note(worn.length?'상품을 누르면 여기에 담기고 화면에 입혀져요.':v.bare?'다 벗은 기본 모습이에요. 산 것은 그대로 있어요.':'기본 모습이에요. 상품을 누르면 화면에 바로 입혀져요. 사기 전에는 저장되지 않아요.')+
        '<div class="ys2-lines ys2-scroll">'+rows.map(i=>line(i,'','','pick','벗기')).join('')+(worn.length>12?link('go','mine',worn.length-12+'개 더'):'')+'</div>'+
        '<div class="ys2-sum">'+(v.bare?button('rewear','',ico('undo')+'벗은 '+v.bare+'개 다시 입기','ys2-btn'):'')+(worn.length||v.day?button('off','all','다 벗기','ys2-btn'):'')+button('ovset','','오버레이 설정','ys2-btn')+'</div></aside>';
    }
    const waits = c.items.map(r=>r.item), per = waits.find(i=>i.matches);
    return '<aside class="ys2-cart"><h3>입어 보는 중 '+n+'</h3>'+note('사기 전에는 저장되지 않아요.')+
      '<div class="ys2-lines ys2-scroll">'+c.items.map(r=>line(r.item,r.skip?'':'<strong class="ys2-gold">'+fmt(r.due)+'</strong>',r.skip,'untry','빼기')).join('')+'</div>'+
      '<div class="ys2-sum">'+button('untry','','모두 벗고 지금 모습 보기','ys2-btn')+(c.n>1||c.credit?row(c.n>1?c.n+'가지 값':'값',fmt(c.list)):'')+(c.credit?row('깎이는 값','−'+fmt(c.credit),'ys2-discount'):'')+
      (c.n?row(c.need?'모자란 코인':'사고 남는 코인',fmt(c.need||c.wallet-c.due)):'')+
      (c.need&&per&&n===1?note('약 '+per.matches+'경기 더 하면 살 수 있어요.'):'')+
      button('buyall','',c.n?c.need?fmt(c.need)+' 부족해요':fmt(c.due)+(c.n>1?'에 모두 사기':'에 사기'):'지금은 살 수 없어요','ys2-btn ys2-primary','',!c.n||c.need?'disabled':'')+
      (v.trialOf?button('tryone',v.trialOf.id,text(v.trial.name),'ys2-btn','',v.trial.off?'disabled':''):'')+'</div></aside>';
  }
  function turnBar(t) {
    if(!t||t.rows.length<2) return '';
    return '<div class="ys2-turn"><button type="button" class="ys2-sw" role="switch" aria-checked="'+t.on+'" data-do="turn" data-val="" aria-label="번갈아 쓰기"><i></i></button><b>골 넣을 때마다 번갈아 쓰기</b>'+
      (t.on?t.rows.map(x=>button('turn',x.id,text(x.name.replace(/ (골 띠|세트)$/,'')),'ys2-tag','',tog(x.on))).join(''):'<span>가진 장면 '+t.rows.length+'개가 차례로 나와요.</span>')+'</div>';
  }
  function listing() {
    if(v.custom) return '<div class="ys2-room ys2-wide">'+menu()+'<div class="ys2-scroll ys2-custom">'+v.custom+'</div></div>';
    const empty = !v.items.length, big = v.group==='sets'&&/^(six|theme|pack)$/.test(v.tab);
    const reset = v.tab==='wish' && !v.q ? button('go','room','상품 보기','ys2-btn') : button('reset','','전부 보기','ys2-btn');
    return '<div class="ys2-room">'+menu()+'<section class="ys2-browse">'+stage()+filters()+turnBar(v.turn)+
      '<div class="ys2-scroll ys2-grid'+(big?' ys2-big':'')+'">'+(empty?'<div>'+note(v.tab==='wish'&&!v.q?'찜한 상품이 없어요. 상품의 하트를 누르면 여기에 모여요.':'조건에 맞는 상품이 없어요.')+reset+'</div>':v.items.map(tile).join('')+
      (v.more?button('more','','더 보기 · '+v.more+'개 남음','ys2-more ys2-btn'):''))+'</div></section>'+cartBox()+'</div>';
  }
  function priceLines(i,full) {
    return '<div class="ys2-prices">'+(i.own ? row('내 상품',price(i)) : (six(i)||i.credit?
      row(six(i)?'세트 정가':'상품 정가',fmt(i.list))+(i.credit?row(i.creditLabel || '보유 단품 구매액','−'+fmt(i.credit),'ys2-discount'):''):'')+
      (i.need?note(shortage(i)+(i.basis?' · '+i.basis:'')) : full?row('구매 후 잔액',fmt(v.wallet-i.due),'ys2-due') : ''))+'</div>';
  }
  function cta(i) {
    return button(i.own?'pick':'buy',i.key,text(i.action || (i.wear?'벗기':i.own?'입기':price(i)+'  ·  구매 확인')),
      'ys2-btn ys2-primary ys2-cta','',(!i.own && (i.blocked || i.need>0) && !i.canBuy)?'disabled':'');
  }
  function changeRows(i) {
    const change = (type,before,after) => '<div class="ys2-change"><span>'+text(type)+'</span><b>'+text(before)+'</b>'+ico('go')+'<em>'+text(after)+'</em></div>';
    const own = v.covers || [], rest = v.stays || [], name = x => x.slot>=0 ? labels[x.slot] : x.cat==='ovchat' ? '팬 채팅 창 틀' : shortKind(x);
    if(!own.length) return '';   // nothing worn by itself: the whole set shows, nothing to explain
    return '<div class="ys2-changes"><h4>'+(i.wear?'따로 입은 단품이 섞여 있어요':'입으면 이 단품도 세트로 바뀌어요')+'</h4>'+
      own.map(x=>change(name(x),bare(x),bare(i))).join('')+
      (rest.length?note('세트에 없는 '+rest.slice(0,3).map(name).filter((n,k,L)=>L.indexOf(n)===k).join(', ')+(rest.length>3?' 등':'')+(rest.length>1?'은 모두':'은')+' 그대로 둬요.'):'')+
      (i.wear?button('unify',i.key,'모두 이 세트로','ys2-btn'):'')+'</div>';
  }
  function details(i) {
    const set = six(i) || !!pack(i), book = i.cat==='album', showing = !i.own && v.current ? v.currentItem : i;
    const seq = slot(i), caption = set?'경기에서 이렇게 보여요':book?'이번 시즌 앨범':(i.sceneTitle || i.kind);
    const back = button('back','',ico('back')+text(v.q?'검색 결과':((TABS[v.group]||[]).find(t=>t[0]===v.tab)||[])[1]||groups[v.group]||'상점'))+
      ico('next')+'<b>'+text(bare(i))+'</b>';
    const toggles = i.own ? '' : '<div class="ys2-switch">'+button('compare','current','현재 착장','','',tog(v.current))+
      button('compare','try','시착','','',tog(!v.current))+'</div>';
    const scenes = '<div class="ys2-scenes'+(labels.length>6?' ys2-nine':pack(i)?' ys2-four':'')+'">'+labels.map((s,j)=>button('slot',j,ico(symbols[j])+s,'','',tog(seq===j))).join('')+'</div>';
    const scene = panel('ys2-stage-panel','<div class="ys2-flex"><h3>'+text(caption)+'</h3>'+(set?button('play',i.key,ui.play?'■ 멈추기':'▶ 경기처럼 보기','ys2-btn ys2-playbtn','',tog(ui.play)):'')+toggles+'</div>'+
      artBox(showing,'scene',seq)+(set?scenes:'<div class="ys2-caption">'+text(book?'예시 장면　·　카드 기록과 순서는 유지돼요.':'예시 장면　·　현재 착장과 사용 기록은 유지돼요.')+'</div>'));
    const info = i.info || (set?'오버레이 설정에서 무엇을 띄울지 골라요.':'');
    const pieces = set ? (pack(i)?i.parts.map(entry):v.pieces||[]).filter(Boolean) : [];
    const parts = pieces.length ? '<div class="ys2-parts"><h4>'+(pack(i)?'들어 있는 장면':i.own?'들어 있는 것':'하나씩 살 수도 있어요')+'</h4>'+pieces.map(p=>button('detail',p.key,'<span>'+text(pack(i)?p.name+' · '+shortKind(p):labels[p.slot])+'</span><b>'+text(price(p))+'</b>'+ico('next'))).join('')+'</div>' : '';
    const auto = v.day ? '<div class="ys2-turn"><button type="button" class="ys2-sw" role="switch" aria-checked="'+v.day.on+'" data-do="day" data-val="'+v.day.id+'" aria-label="'+text(v.day.name)+'"><i></i></button><b>'+text(v.day.name)+'</b></div>' : '';
    const meta = set ? auto+(DAYS[i.id]&&!i.own?'<b>'+YG.shop.dayWords[i.id]+' 저절로 입어요. 늘 입을 수도 있어요.</b>':'')+changeRows(i)+parts :
      (i.desc?'<h4>'+text(i.desc)+'</h4>':'')+'<div class="ys2-facts">'+
      row(book?'현재 표지':'현재 착장',v.currentItem?v.currentItem.name:'기본')+
      row('적용 화면',book?'시즌 앨범':i.location || i.kind)+(i.desc.includes('움직임 없음')?'':row('움직임',i.motion==='정지'?'없음':i.motion))+'</div>';
    const condition = info?'<div class="ys2-info"><b>'+ico('eye')+text(set?labels[seq]+' 표시 조건':'적용 안내')+'</b>'+note(info)+'</div>':'';
    const trim = i.own && Z.LV.includes(i.cat) ? i.extra : '';
    const more = (trim?'':i.extra || '')+(i.refundable ? button('refund',i.key,'환불 조건 보기','ys2-link ys2-gold') : '');
    const aside = panel('ys2-aside ys2-detail-panel','<div class="ys2-receipt-body ys2-scroll" tabindex="0" role="region" aria-label="상품 상세 정보">'+
      '<div class="ys2-caption"><span>'+cats(i)+'</span>'+heart(i)+'</div><div class="ys2-flex"><h3>'+text(i.name)+'</h3>'+
      (i.isNew||i.fresh?badge('신규','ys2-mint'):'')+'</div>'+trim+meta+condition+note(i.blocked)+more+priceLines(i,true)+'</div>'+tryBtn(i)+cta(i));
    return '<div class="ys2-detail"><div class="ys2-crumbs">'+back+(i.own?'':button('back','',ico('close')+'시착 끝내기','ys2-btn'))+'</div>'+
      '<div class="ys2-columns">'+scene+aside+'</div></div>';
  }
  // take-off-v1: the three saved outfits one press away. An empty place saves what is worn now; overwriting stays on its own tab, where it asks first.
  const looksRow = () => '<div class="ys2-looks"><b>저장한 룩</b>'+v.looks.map(l=>l.has?button('sp-load',l.id,text(l.name)+(l.on?' · 입는 중':' 입기'),'ys2-btn'+(l.on?' on':'')):
    worn.length?button('sp-save',l.id,text(l.name)+'에 지금 차림 저장','ys2-btn ys2-empty'):'').join('')+link('tab','looks','바꾸기')+'</div>';
  function wardrobe() {
    function group(g) {
      return panel('ys2-group','<div class="ys2-outfit"><h3>'+text(g.name)+'</h3><span>'+g.items.length+'개</span>'+
        button('off',g.id,text(g.name)+' 다 벗기','ys2-gold')+'</div>'+g.items.map(i=>
        '<div class="ys2-worn">'+button('preview',i.key,itemIcon(i)+'<span>'+text(kindWorn(i))+'</span><b>'+text(i.slot>=0?bare(i):i.name)+'</b>'+
          (status(i) ? badge(status(i),part(i)?'ys2-gold':'ys2-mint') : ''),'',i.name+' 벗은 뒤 보기')+
        button('pick',i.key,'벗기','ys2-btn',i.name+' 벗기')+'</div>').join(''));
    }
    const i = sel || worn[0];
    const compare = (x,label) => artBox(x,'compare',slot(i),'<div class="ys2-overlay">'+note(label)+'<b>'+text(bare(x))+'</b></div>');
    const fallback = i && part(i) && v.after && !/^(base|none)$/.test(v.after.id);
    const title = i && (labels[i.slot] || i.kind) || '';
    const key = title.charCodeAt(title.length-1)-44032;
    const subject = title+(key>=0 && key%28?'을':'를');
    const after = i ? panel('ys2-after','<h3>'+text(subject)+' 벗으면</h3>'+note(fallback?'단품 대신 세트의 '+title+' 화면이 보여요.':'그 화면이 기본 모습으로 돌아가요.')+
      compare(i,'현재')+ico('down')+compare(v.after,'벗은 뒤')+note(fallback?'중계 전체를 벗으면 먹빛 기본으로 돌아가요.':'나머지 착장은 그대로예요.')):'';
    const list = worn.length?'<div class="ys2-columns"><div class="ys2-scroll ys2-outfits">'+(v.groups||[]).map(group).join('')+'</div>'+after+'</div>':
      '<div class="ys2-scroll">'+note(v.bare?'다 벗은 기본 모습이에요. 산 것은 그대로 있어요.':'기본 모습이에요.')+(v.bare?button('rewear','',ico('undo')+'벗은 '+v.bare+'개 다시 입기','ys2-btn'):'')+button('go','room','상품 보기','ys2-btn')+'</div>';
    return '<div class="ys2-room ys2-wide">'+menu()+'<div class="ys2-mine">'+heading('내 옷장',v.team+'　·　'+(v.scope || '이번 커리어'),
      (v.undo?button('undo','',ico('undo')+'되돌리기','ys2-btn'):'')+(worn.length||v.day?button('off','all','다 벗기','ys2-btn'):''))+(v.tab==='on'?looksRow():'')+
      (v.custom?'<div class="ys2-scroll ys2-custom">'+v.custom+'</div>':list)+'<div class="ys2-safe">'+ico('shield')+'벗어도 상품은 계속 보유해요. 저장한 룩은 그대로 남아요.</div></div></div>';
  }
  function dialog(c) {
    const i = c.item;
    let body = '';
    if(i) {
      const hasCredit = i.credit>0;
      const msg = c.message || (i.own?'':i.action && i.action.includes('입기')?'구매하면 바로 입어요.':'');
      body = artBox(i,'receipt',slot(i),'<div class="ys2-overlay"><h3>'+text(i.name)+'</h3><b>'+text(i.area)+'　·　'+text(c.subtitle || (six(i)?'중계 세트':i.kind))+'</b></div>')+(c.top?c.top():'')+
        row(six(i)?'세트 정가':'상품 정가',fmt(i.list))+
        (hasCredit?row(i.creditLabel || '보유 단품 차감　·　산 값 기준','−'+fmt(i.credit),'ys2-discount'):'')+
        row('쓸 코인',fmt(i.due),'ys2-total')+
        '<div class="ys2-balance"><span>잔액</span><b>'+fmt(v.wallet)+'</b>'+ico('go')+'<strong>'+fmt(v.wallet-i.due)+'</strong></div>'+
        (msg?'<b>'+text(msg)+'</b>':'')+
        (c.refund?'<div class="ys2-terms">'+note(c.refund)+'<details><summary>환불 조건 보기</summary>'+note(c.help || '환불 기한과 조건은 구단 매점의 구매 내역에서 확인해요.')+'</details></div>':'');
    }
    return '<div class="ys2-veil"><div class="ys2-dialog" role="dialog" aria-modal="true" aria-labelledby="ys2-confirm"'+(i?'':' data-do="generic"')+'>'+
      '<div class="ys2-flex"><h3 id="ys2-confirm">'+text(c.title || (i?'구매 확인':'확인'))+'</h3>'+button('cancel','',ico('close'),'','취소')+'</div>'+
      '<div class="ys2-receipt-body">'+body+(c.html||'')+'</div>'+
      '<div class="ys2-actions">'+button('cancel','','취소','ys2-btn')+button('accept','',text((i && i.due && c.button==='구매하고 입기'?fmt(i.due)+'로 ':'')+(c.button || '확인')),'ys2-primary ys2-btn')+'</div></div></div>';
  }
  let content;
  if(v.view==='detail' && sel) content=details(sel);
  else if(v.view==='mine' && v.tab!=='owned' && v.tab!=='wish') content=wardrobe();
  else if(v.view==='custom') content='<div class="ys2-extra"><div class="ys2-scroll ys2-custom">'+(v.custom||'')+'</div></div>';
  else content=listing();
  return '<div class="ys2-frame"'+(v.confirm?' inert':'')+'>'+header()+'<div class="ys2-main">'+content+'</div></div>'+
    (v.confirm?dialog(v.confirm):'')+
    (v.notice?'<div class="ys2-notice" role="status">'+text(v.notice)+(v.undo?button('undo','',ico('undo')+'되돌리기','ys2-gold'):'')+'</div>':'');
}


  // Future quotes only. Catalog rows and historical receipts retain their original units.
  const rates=new Map();
  "ovfjc.extra ovcard.flash ovcard.stamp ovwh.whistle ovwh.paper goal.fire goal.slash goal.pixel goal.flash horn.horn horn.crowd horn.fanfare horn.bells horn.airhorn horn.drum ntag.nmatch ntag.poster ntag.emblem ntag.ball mcsay.radio mcsay.tele mcsay.chat flow.mono flow.neon flow.sunset flow.ice flow.forest flg.ball flg.star flg.fire flg.flag mcst.tv mcst.chalk mcst.led mctl.tick mctl.type mctl.note tl.stamp tl.line tl.pixel tl.gold mclt.sheet mclt.tv mclt.scout mxf.ring mxf.shield mxf.hex rt.mono rt.heat rt.metal rt.aurora rt.street rt.candy rt.gem crown.on crown.fire crown.diamond crown.laurel crown.star crown.thunder crown.cosmic mcsub.tele mcsub.memo ovchat.glass ovnick.init ovnick.arm ovnick.ink ovnick.gold ovpred.ticket ovpred.note ovpred.dot ovpred.vip ovng.slip ovng.neon ovng.hand ovbadge.tag ovbadge.shield ovbadge.medal ovbadge.crown emote.cheer emote.boss emote.meme emote.local emote.weather emote.derby emote.tactic cap.sticky cap.hand cap.chalk cap.team cap.pixel cap.lcd cap.crt cap.term cap.card cap.pitch cap.sakura cap.summer cap.autumn cap.winter cap.spooky cap.xmas cap.boxing frame.scarf frame.neon frame.laurel frame.trophy gpack.gpack paper.tab nplate.brass nplate.wood nplate.marble album.cream ccase.toploader cback.wine cback.ledger cback.carbon cpack.kraft cpack.foilp cpack.tin jar.glass jar.tin jar.ceramic use.paper use.chant".split(' ').forEach(k=>rates.set(k,300));
  "ovfjc.chrome ovfjc.sprint ovfjc.folio ovpp.sprint ovpp.folio ovtop.bug ovtop.ticket ovtop.board ovtop.dot ovtop.flip2 ovtop.pennant ovtop.slate3 ovtop.scarf2 ovtop.sprint ovtop.folio ovtop.sYY ovgoal.net ovgoal.flood ovgoal.shutter ovgoal.chant ovgoal.sprint ovgoal.folio ovgoal.sYY ovother.sprint ovother.folio ovrank.odo ovrank.flip ovrank.chalk ovko.tunnel ovko.coin ovko.chant ovcard.ref ovsub.led ovsub.sign ovsub.board ovsub.band ovft.chalk ovft.wboard ovwh.board sbst.arcade sbst.neon sbst.led sbst.glitch sbst.sakura sbst.synth sbst.chrome sbst.ice sbst.scarf sbst.tape sbst.kit goal.neon goal.bolt goal.scarf goal.sakura goal.cards horn.orch horn.choir horn.anthem horn.myst flow.rainbow flow.nmatch flow.poster flow.emblem xgs.chalk xgs.neon xgs.osc q15.paper q15.neon q15.film mcsea.podium mcsea.wall mcsea.tcard mxp.nmatch mxp.poster mxf.laurel rt.myst crown.myst htb.chalk htb.wb htb.tab mcft.whistle mcft.paper mcft.board ovchat.led ovchat.booth ovchat.scarf ovchat.slate2 ovchat.forum ovchat.bus ovchat.group ovchat.radio ovchat.kit ovchat.sYY ovpred.sYY emote.record emote.legend emote.drama emote.myst cap.comic cap.cast cap.neon cap.gold cap.ticker cap.ruby cap.fire cap.galaxy cap.rainbow cap.press cap.sprint cap.folio voice.caster voice.busan voice.butler voice.idol voice.cold voice.sage paper.pink paper.eve paper.sport nplate.gold nplate.sYY opn.light opn.film nxc.ticket nxc.prog scb.cork scb.file album.leather album.carbon ccase.slab cback.foil cback.sYY cpack.vault dbg.tifo dbg.gold dbg.aurora jar.gold use.rem use.gold use.frame".split(' ').forEach(k=>rates.set(k,800));
  "ovset.terrace ovset.paper ovset.day ovfjc.plate ovfjc.bcast ovfjc.orbit ovpp.bcast ovpp.orbit ovtop.bcast ovtop.orbit ovgoal.mosaic ovgoal.smoke ovgoal.bcast ovgoal.orbit ovother.bcast ovother.orbit ovft.tablet sbst.flame sbst.storm sbst.night sbst.aurora sbst.gold sbst.galaxy sbst.champ sbst.cosmic sbst.phoenix sbst.dragon sbst.eclipse sbst.flip sbst.wood sbst.dial sbst.nmatch sbst.poster sbst.emblem goal.fwork goal.space goal.gold goal.dragon goal.phoenix goal.eclipse goal.kop goal.extra goal.chalk goal.tunnel engr.lg engr.cup engr.unb bmi.smoke bmi.tifo bmi.fireworks bmi.drone bmi.stadium flow.laser flow.plasma flow.myst mxp.emblem bg.snow bg.aurora bg.home bg.galaxy bg.flares bg.tifo ovchat.prog cap.holo cap.diamond cap.l3 cap.bcast cap.orbit ltb.paper ltb.tv ltb.led ltb.castle troom.marble troom.glass troom.navy opn.press cer.stamp cer.ribbon cer.bus album.gold ccase.wood ccase.onyx dbg.myst".split(' ').forEach(k=>rates.set(k,1800));
  "ovset.night ovset.chalk ovset.hall ovset.led ovset.sprint ovset.folio bg.nebula bg.myst dth.derby dth.stadium dth.galaxy ltb.olymp ltb.myst troom.night big.stand big.poster".split(' ').forEach(k=>rates.set(k,3600));
  "ovset.bcast ovset.orbit big.statue".split(' ').forEach(k=>rates.set(k,8100));
  "big.museum".split(' ').forEach(k=>rates.set(k,18000));
  feature.price=(k,old)=>{
    const tier=rates.get(k.replace(/\.s\d\d$/,'.sYY'));
    const d=liveShop().shop2Deal;
    let value=tier==null?old||0:tier;
    if(d && d.key===k && d.day===ledgerDay() && d.price>0) value=Math.min(d.price,value);
    return value;
  };
  feature.estimate=i=>{
    if(!i.need || i.blocked)return;
    const logs=(liveShop().log||[]).filter(r=>r&&!r.qr&&!r.pot&&(!r.source || /^(direct|match)$/.test(r.source))).slice(0,10);
    const per=logs.length>=3 ? logs.reduce((v,r)=>v+(+r.total||0),0)/logs.length : X.perMatch();
    if(per>0) i.matches=Math.ceil(i.need*X.CUR.per/per);
    i.basis=logs.length>=3?'최근 정산 기준':'경기가 적어 어림값';
  };


  function inScope(k,group){
    const [c]=split(k);
    if(town(c)||/^(gear|use)$/.test(c))return false;
    if(group==='sets')return c==='ovset'||slots.includes(c);
    if(group==='tv'&&c==='cap')return true;
    return group==='all'||(places[c]||['archive'])[0]===group;
  }
  function snapshot(s){return JSON.stringify([s.eq,s.shop2Off||{}]);}
  function removeLooks(group,keys,before){
    const prior=outfit(liveShop());
    const ok=!keys.length||tx(s=>{
      if(before!==snapshot(s))return false;
      if(keys.some(k=>!active(s,k)||!equip(s,k,false)))return false;
      if(group==='sets'||group==='tv'||group==='all')s.eq.ovset='base';
      if(group==='all')s.shop2Bare=keys;   // the front page offers them again after the shop was closed
      detach(s);
    });
    if(ok&&group==='all'&&dayLook())Y.mods.compday.undo();
    if(ok)keepOutfit(prior);
    return ok;
  }
  feature.off=group=>{
    const s=liveShop(), keys=wornKeys(s).filter(k=>inScope(k,group));
    if(!keys.length&&!(group==='all'&&dayLook())){notify('이미 기본 모습이에요.');return false;}
    const ok=removeLooks(group,keys,snapshot(s));
    notify(!ok?'저장하지 못했어요.':group==='all'?'다 벗었어요. 산 것은 그대로 있어요.':keys.length+'개를 벗었어요.');
    return ok;
  };
  feature.undo=()=>{
    const u=undoState;
    if(!u||u.scope!==B.key())return;
    const ok=tx(s=>{
      if(snapshot(s)!==u.after)return false;
      Object.keys({...s.eq,...u.eq}).forEach(c=>{
        const want=u.eq[c]||'base', now=s.eq[c]||'base';
        if(want===now)return;
        if(want==='base')equip(s,c+'.'+now,false);
        else if(ledgerOwn(s,c+'.'+want))equip(s,c+'.'+want,true);
      });
      s.shop2Off={...u.off};
      detach(s);
    });
    if(ok&&u.day)try{DAY.forEach((k,i)=>u.day[i]==null?localStorage.removeItem(k):localStorage.setItem(k,u.day[i]));Y.mods.compday.tick(data());}catch(_){}
    if(ok)forgetUndo();
    notify(ok?'바꾸기 전으로 되돌렸어요.':'다른 창의 변경을 확인해 주세요.');
  };
  // What 다 벗기 took off last, while nothing is worn
  feature.bare=s=>wornKeys(s).length||!Array.isArray(s.shop2Bare)?[]:s.shop2Bare.filter(k=>typeof k==='string'&&valid(k)&&ledgerOwn(s,k));
  feature.rewear=()=>{
    const keys=feature.bare(liveShop()), prior=outfit(liveShop());
    if(!keys.length)return;
    const ok=tx(s=>{delete s.shop2Bare;detach(s);return keys.every(k=>equip(s,k,true));});
    if(ok)keepOutfit(prior);
    notify(ok?'벗었던 '+keys.length+'개를 다시 입었어요.':'저장하지 못했어요.');
  };


  feature.names={"ovset.terrace":"테라스","ovset.paper":"1면 헤드라인","ovset.day":"토요일 3시","ovset.night":"심야 중계석","ovset.chalk":"작전판","ovset.hall":"명예의 전당","ovset.led":"전광판","ovfjc.chrome":"크롬 테두리","ovfjc.plate":"금속 명판","ovpp.bcast":"방송 선수 기록판","ovpp.manga":"만화 한 컷 선수 기록판","ovgoal.manga":"만화 한 컷 골 띠","ovpp.arcade":"오락실 대전 선수 기록판","ovgoal.arcade":"오락실 대전 골 띠","ovpp.depart":"출발 안내판 선수 기록판","ovgoal.depart":"출발 안내판 골 띠","ovpp.najeon":"나전칠기 선수 기록판","ovgoal.najeon":"나전칠기 골 띠","ovpp.jersey":"유니폼 선수 기록판","ovgoal.jersey":"유니폼 골 띠","ovpp.alley":"네온 골목 선수 기록판","ovgoal.alley":"네온 골목 골 띠","ovpp.snack":"분식집 메뉴판 선수 기록판","ovgoal.snack":"분식집 메뉴판 골 띠","ovpp.bill":"영수증 선수 기록판","ovgoal.bill":"영수증 골 띠","ovpp.groovy":"70년대 포스터 선수 기록판","ovgoal.groovy":"70년대 포스터 골 띠","ovpp.crst":"엠블럼 선수 기록판","ovgoal.crst":"엠블럼 골 띠","ovpp.hanji":"먹과 한지 선수 기록판","ovgoal.hanji":"먹과 한지 골 띠","ovpp.pure":"깔끔 화이트 선수 기록판","ovgoal.pure":"깔끔 화이트 골 띠","ovpp.dlab":"데이터 분석실 선수 기록판","ovgoal.dlab":"데이터 분석실 골 띠","ovpp.metro":"노선도 선수 기록판","ovgoal.metro":"노선도 골 띠","ovpp.isle":"잉글랜드 중계 선수 기록판","ovgoal.isle":"잉글랜드 중계 골 띠","ovpp.nova":"유럽 대항전 중계 선수 기록판","ovgoal.nova":"유럽 대항전 중계 골 띠","ovpp.term":"데이터 터미널 선수 기록판","ovgoal.term":"데이터 터미널 골 띠","ovpp.medal":"결승 무대 선수 기록판","ovgoal.medal":"결승 무대 골 띠","ovpp.debut":"개막전 선수 기록판","ovgoal.debut":"개막전 골 띠","ovpp.duel":"라이벌전 선수 기록판","ovgoal.duel":"라이벌전 골 띠","ovpp.frost":"겨울 경기 선수 기록판","ovgoal.frost":"겨울 경기 골 띠","ovpp.fcut":"축구 게임 카드 선수 기록판","ovgoal.fcut":"축구 게임 카드 골 띠","ovpp.sprint":"스프린트 선수 기록판","ovpp.folio":"폴리오 선수 기록판","ovpp.orbit":"오비트 선수 기록판","ovgoal.bcast":"방송 골 띠","ovgoal.sprint":"스프린트 골 띠","ovgoal.folio":"폴리오 골 띠","ovgoal.orbit":"오비트 골 띠","horn.horn":"두 음 경적","horn.airhorn":"세 번 나팔","ovchat.led":"빛줄 테두리","cap.sticky":"접착 메모","voice.caster":"해설위원","voice.busan":"부산 사투리","voice.butler":"집사","voice.idol":"아이돌 매니저","voice.cold":"냉철한 분석가","voice.sage":"축구 도사","troom.navy":"남색 전시실","use.evt":"팬 이벤트 지정","use.rem":"카드 은박 마감","use.frame":"기록 액자"};


  const aliases={ovfjc:'골카드 득점자 골 넣은 선수 카드 케이스',ovpp:'선수 기록 PP',ovtop:'상단 창 카드',cap:'자막 말풍선 캡션',album:'스티커북 표지',ccase:'카드 케이스 앨범 액자',title:'호칭 칭호 감독',voice:'말투 문체',sbst:'득점판 스코어',paper:'신문 지면',flow:'그래프',set:'묶음 패키지 코디'};
  const norm=t=>String(t||'').normalize('NFKC').replace(/[\s._·\/-]+/g,'').toLowerCase();
  function score(i,q){
    if(!q)return 1;
    if([i.key,i.kind,i.area].some(x=>norm(x)===q))return 4;
    if([i.name,i.oldName].some(x=>norm(x).includes(q)))return 3;
    if([i.key,i.kind,i.area,aliases[i.cat],i.cat==='set'?outfitKeys(i.id).join(' '):''].some(x=>norm(x).includes(q)))return 2;
    return norm(i.desc).includes(q)?1:0;
  }
  feature.search=(rows,v)=>{
    const q=norm(ui.q);
    const list=rows.filter(i=>{
      if(ui.filter==='can'&&!i.canBuy||ui.filter==='own'&&!i.own||ui.filter==='new'&&!NEWS(i.key))return false;
      i.rank=score(i,q);return i.rank>0;
    });
    list.sort((a,b)=>ui.sort==='price'?a.due-b.due:ui.sort==='name'?a.name.localeCompare(b.name,'ko'):b.rank-a.rank||a.kind.localeCompare(b.kind,'ko'));
    return list;
  };
  feature.searchAction=(op,k)=>{
    if(op==='wish'){
      const ok=tx(s=>{
        const w=s.wish||(s.wish={});
        if(w[k])delete w[k];else if(!ledgerOwn(s,k))w[k]=1;else return false;
      },false);
      notify(ok?((liveShop().wish||{})[k]?'찜에 담았어요.':'찜에서 뺐어요.'):'이미 보유했거나 저장하지 못했어요.');
      return true;
    }
    if(op==='filter'||op==='sort'||op==='kind')ui[op]=k;
    else if(op==='reset')Object.assign(ui,{filter:'all',kind:'',q:'',sort:'type',local:false});
    else if(op==='local')ui.local=!ui.local;
    else return false;
    ui.limit=16;ui.selected='';ui.scroll=0;draw();return true;
  };


  const readOpt=k=>{try{return localStorage.getItem('yagobi.'+k);}catch(_){return null;}};
  const isSilent=()=>!liveShop().snd||!!(Y.muted&&Y.muted('goal'));
  const hints={
    opn:'시즌 첫 리그 일정에서 한 번만 보여요.',cer:'새 우승을 기록할 때만 보여요.',
    ovother:'다른 경기의 득점 소식이 있을 때 보여요.',ovrank:'순위가 바뀔 때 보여요.',
    ovko:'경기가 시작될 때 보여요.',ovcard:'경고와 퇴장 때만 보여요.',ovsub:'교체 소식이 있어야 보여요.',
    ovft:'경기 종료 카드 본체만 바꿔요.',ovwh:'경기 종료 카드가 나타날 때만 보여요.',
    ovnick:'내가 쓴 메시지에서만 보여요.',frame:'비서 사진을 숨겼다면 액자도 보이지 않아요.',
    voice:'문장 표현만 바뀌어요. 시착하면 체험 횟수는 그대로예요.',
    ovpred:'카드 모양만 바뀌어요.',ovng:'카드 모양만 바뀌어요.',jar:'보너스 지급액은 그대로예요.',
    cpack:'포장 외형만 바뀌어요. 선수 카드는 들어 있지 않아요.',sbst:'점수판 기본음은 착용한 골 소리를 따라요.'
  };
  function panelState(piece){
    try{
      if(!piece)return null;
      if(piece==='pp'||piece==='pktrack')return null;
      if(piece==='chat'){
        const chat=JSON.parse(readOpt('fanchat'))||{}, overlay=JSON.parse(readOpt('overlay'))||{};
        return chat.on!==false&&chat.ov!==false&&overlay.on!==false;
      }
      const pcs=readOpt('infm.pcs');
      return pcs?piece.split('|').some(k=>pcs.includes(','+k+',')):null;
    }catch(_){return null;}
  }
  feature.guide=i=>{
    const c=i.cat, slot=i.six&&ui?.selected===i.key?ui.slot:i.slot;
    const overlay=/^ov/.test(c)||c==='cap';
    i.motion=c==='horn'?'소리':/^(opn|cer|ovwh|goal|ovgoal|fxwin|fxcup|fxmom|fxsave|fxone|ovko|ovcard|ovsub|htb|bmi|ovother|ovrank)$/.test(c)?'순간':
      /^(bg|flow|ovchat)\.(aurora|galaxy|rain|snow|laser|led)$/.test(i.key)?'지속':/^(q15|scb|engr)$/.test(c)?'확인 필요':'정지';
    i.info=i.info||(c==='voice'&&i.own?'문장 표현만 바뀌어요.':hints[c])||'';
    i.visible=!overlay&&!i.blocked;
    if(overlay){
      const part=i.six?slots[slot]:c;
      const piece=({ovfjc:'scorer', ovpp:'pp', ovtop:'notice|mcard', ovother:'pktrack', ovgoal:'goal', cap:'cap', ovchat:'chat', ovnick:'chat', ovpred:'chat', ovng:'chat', ovbadge:'chat'})[part];
      const chat=piece==='chat';
      const custom=part==='ovgoal'&&/^(flood|mosaic|net|sea|smoke|shutter|chant|wcup|kleague|news|arena|gift|variety|dragon|space|trophy|marquee|dancheong|wave|stained|origami|scratch|thunder|blossom|cake|s[0-9][0-9]|manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick|glass|grass|block|pulse|brush)$/.test(i.id)||part==='ovtop'&&/^(board|bug|dot|flip2|pennant|scarf2|sea|slate3|ticket|s[0-9][0-9])$/.test(i.id);
      const supported=chat||piece&&(i.six||partFamily(i.key)||custom||i.id==='base'||!!Y.single?.(c,i.id));
      const show=supported&&panelState(piece);
      i.visible=show===true;
      i.info=!supported?'이전 창 전용 · 예시만 보기':(chat?'팬 채팅':Y.single?.(c,i.id)?{ovfjc:'골 선수 카드',ovpp:'선수 기록 판',ovtop:'정보판',cap:'비서',ovother:'다른 경기장 소식'}[c]:/^(manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(i.id)&&slots.includes(part)?{ovfjc:'골 선수 카드',ovpp:'선수 기록 판',ovtop:'정보판',ovgoal:'가운데 골 장면',cap:'비서',ovother:/^(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(i.id)?'경기 종료 창':'팬 채팅과 경기 종료 창'}[part]:part==='ovtop'?'경기 카드 · 짧은 알림':part==='ovother'?'승부차기':'FM 안 그래픽')+(show===true?' 켜짐':show===false?' 꺼짐 · 예시만 보기':' · 설정에서 표시 여부 확인')+(i.info?' · '+i.info:'');
    }
    if(i.six&&slot>5){i.visible=true;i.info=['이긴 경기가 끝나면 가운데에 3초 나와요.','우승이나 승격이 확정되면 화면 아래에 나와요.','우리 골키퍼가 페널티킥을 막으면 얇은 띠로 나와요. FM 해설 자막이 켜져 있어야 해요.'][slot-6]+' 따로 산 장면을 입으면 그 장면이 먼저예요.';}
    if(/^fx/.test(c)){i.location=c==='fxsave'||/^(late|sub|rank)$/.test(i.id)&&c==='fxone'?'FM 경기 화면 아래 얇은 띠':c==='fxcup'||/^(stay|top)$/.test(i.id)&&c==='fxone'?'FM 화면 아래 방송 띠':'FM 경기 화면 가운데';i.info=c==='fxsave'?'FM 해설 자막이 켜져 있어야 나와요.':'FM 안에서만 나와요.';}
    if(c==='horn'){
      i.visible=!isSilent();
      i.info=(i.visible?'듣기를 누르면 한 번 재생해요.':'효과음 꺼짐 · 무음 유지')+' 점수판의 기본 골음 대신 들려요.';
    }
    if(!i.own&&i.req&&!X.reqOk(i.req)){
      const conditions={dec:'12월 한정',boxing:'12월 20일 ~ 1월 3일',trophy:'우승 기록 필요',final:'결승전 날',euro:'유럽 대회 경기 날',m50:'정산 50경기',bigday:'한 경기 수입 1,000 Y 이상',s3:'3시즌 달성'};
      i.blocked=conditions[i.req]||(/^sea:/.test(i.req)?'판매가 끝난 시즌판':i.blocked);
    }
    if(document.body.classList.contains('ysk-lite')&&i.motion!=='정지')i.info+=' 가볍게 모드에서 일부 효과 생략';
    if(feature.cosmetic)feature.cosmetic(i);
    i.desc=String(i.desc||'').replace(/●\s*0\b(?:\s*\(늘 정지\))?/g,'움직임 없음');
  };
  feature.controls=i=>{
    if(i.cat==='horn')return cmd('listen',i.id,isSilent()?'효과음 꺼짐':stopDemo?'듣기 중지':'미리 듣기');
    if(i.cat==='voice'&&!i.own&&!i.blocked)return liveShop().tried?.[i.id]?'<p>체험 사용 완료</p>':cmd('trial',i.id,'3경기 체험 시작');
    return '';
  };
  feature.controlsAction=(op,id)=>{
    if(op==='listen'){
      if(isSilent()){notify('효과음이 꺼져 있어요.');return true;}
      stopDemo=X.demo('horn',id);draw();return true;
    }
    if(op==='trial'){
      pending={title:'3경기 체험을 시작할까요?',button:'체험 시작',done:'3경기 체험을 시작했어요.',
        html:'<p>지금부터 문체 체험 기록을 남겨요. 코인은 쓰지 않아요.</p>',
        run:()=>{
          const token='yagobi.tonetrial', prev=localStorage.getItem(token);
          if(prev&&JSON.parse(prev).left>0)return false;
          try{localStorage.setItem(token,JSON.stringify({tone:id,left:3}));}catch(_){return false;}
          const ok=tx(s=>{if(s.tried?.[id]||s.own['voice.'+id])return false;(s.tried||(s.tried={}))[id]=Date.now();},false);
          if(!ok){if(prev===null)localStorage.removeItem(token);else localStorage.setItem(token,prev);}
          return ok;
        }};
      draw();return true;
    }
    return false;
  };


  // One-use records, lifetime displays and explicitly saved looks. All picks are local to this panel.
  const special = (() => {
    let picks = Object.create(null), scope = '', draft = '', replace = '';
    const proofs = new WeakMap();
    const labels = { rem:'선수 카드', gold:'달성한 업적', frame:'지난 경기 기록', statue:'선수' };
    const modes = { n:'평소', b:'빅매치', a:'원정' };
    const switches = { derby:'더비', final:'결승 · 준결승', stake:'우승 · 승격 · 잔류', top:'상위권 맞대결' };
    const text = v => esc(String(v == null ? '' : v));
    const panel = html => '<section class="ys2-sp">'+html+'</section>';
    const line = html => '<div class="ys2-sp-row">'+html+'</div>';
    const tip = value => '<small>'+text(value)+'</small>';
    const button = (action, value, caption, on) => '<button type="button" data-do="'+action+'" data-val="'+text(value)+'"'+
      (on==null?'':' aria-pressed="'+!!on+'"')+'>'+text(caption)+'</button>';
    const data = () => (Y.state && Y.state.data) || {};
    const target = s => (((s.x3 || {}).tg || {})[Z.ck() || '_'] || {});
    const writeTarget = s => {
      const x = s.x3 || (s.x3 = {}), t = x.tg || (x.tg = {}), ck = Z.ck() || '_';
      return t[ck] || (t[ck] = {});
    };
    function close(){
      picks = Object.create(null);
      draft = scope = replace = '';
    }
    function pick(key){
      const id = JSON.stringify([B.key(), Z.ck(), data().club, data().season, data().gameDate]);
      if (id !== scope) { close(); scope = id; }
      return picks[key] || '';
    }
    function records(id, s){
      const d = data(), t = target(s), rows = [], seen = new Set();
      const add = (key,name,src) => {
        key = String(key || '');
        if (!key || seen.has(key)) return;
        seen.add(key); rows.push({key,name,src});
      };
      const omit = t[id];
      if (Array.isArray(omit)) omit.forEach(v => seen.add(String(id === 'frame' ? v.id : v)));
      try {
        if (id === 'statue') (d.squad || []).forEach(p => {
          if (p && p.name) add((p.id||0)+'|'+p.name, p.name+(p.apps?' · '+p.apps+'경기':''), {id:p.id,n:p.name});
        });
        if (id === 'statue' || id === 'rem') {
          const c = Y.cardsAll && Y.cardsAll(d);
          ((c && c.list) || []).forEach(v => {
            if (!v) return;
            if (id === 'statue') {
              if (v.t === 'bye' && v.n) add((v.id||0)+'|'+v.n, v.n+' · 은퇴', v);
            } else {
              const type = (Y.CARD_T || {})[v.t] || {};
              add(v.k, [v.n || '카드', type.ko || v.t, v.sea].filter(Boolean).join(' · '), v);
            }
          });
        }
        if (id === 'gold') ((Y.yAchGot && Y.yAchGot(d)) || []).forEach(a => {
          if (a) add(a.id, [a.name,a.cat].filter(Boolean).join(' · '),a);
        });
        if (id === 'frame') (s.ttLog || []).concat(s.toto && s.toto.done ? [s.toto] : []).forEach(t => {
          if (!t || !t.id || t.res !== 'w') return;
          add(String(t.id)+'|'+(t.at||''), String(t.id).split('|')[0].slice(0,10)+' · '+(t.legs||[]).length+'경기',t);
        });
      } catch (_) { /* Optional player and achievement modules may not have registered. */ }
      return rows;
    }
    // No verified newspaper/chant consumers in this bundle. Existing reservations still reach fcUse.
    const verified = { paper:false, chant:false };
    function reserve(i, s = X.shop() || {}){
      if (!i || (i.cat !== 'use' && i.cat !== 'big')) return '';
      const id = i.id, q = (s.x3 || {}).q || {};
      if (i.cat === 'use') {
        if (q[id]) return '다음 경기 예약 중';
        if (id === 'evt') return '신규 판매 중지';
        if (id === 'paper' || id === 'chant') return verified[id] ? '' : '준비 중 · 아직 살 수 없어요';
        if (!/^(rem|gold|frame)$/.test(id)) return '대상 확인 필요';
      }
      const value = pick(i.key);
      if (i.key === 'big.stand') return value ? '' : '응원석 이름을 정해 주세요';
      if (!labels[id]) return '';
      if (!value) return labels[id]+' 선택 필요';
      return records(id,s).some(r => r.key === value) ? '' : '이미 적용했거나 대상이 바뀌었어요';
    }
    function choose(i, s){
      const value = pick(i.key), id = i.id, t = target(s), x = s.x3 || {};
      let html = '';
      if (i.cat === 'use') {
        const done = (x.done || {})[id], q = (x.q || {})[id];
        html += '<strong>'+(labels[id] ? '이 기록 한 건에만 적용' : '다음 경기 한 번')+'</strong>';
        if (q) html += tip('다음 경기 예약 중 · 벗어도 취소되지 않아요.');
        else if (done) html += tip('사용 완료 · '+String(done.mk || '').split('|')[0]);
        if (Array.isArray(t[id]) && t[id].length) html += tip('적용한 기록 '+t[id].length+'건 · 이미 적용한 기록은 제외해요.');
        if (!labels[id] && !q) html += tip(reserve(i,s));
      }
      if (i.key === 'big.stand') {
        if (t.stand) html += tip('저장한 이름 · '+t.stand);
        html += '<label>응원석 이름 · 최대 12자<input type="text" data-do="sp-name" data-val="big.stand" maxlength="12" value="'+
          text(draft || value || t.stand || '')+'" autocomplete="off" placeholder="이름 입력"></label>'+
          line(button('sp-accept',i.key,'이 이름 선택')+(value?'<b>'+text(value)+' 스탠드</b>':''));
      } else if (labels[id]) {
        const list = records(id,s);
        if (id === 'statue' && t.statue) html += tip('저장한 선수 · '+t.statue.n);
        html += list.length ? '<label>'+labels[id]+'<select data-do="sp-choose" data-val="'+text(i.key)+'"><option value="">고르기</option>'+
          list.map(o => '<option value="'+text(o.key)+'"'+(o.key===value?' selected':'')+'>'+text(o.name)+'</option>').join('')+'</select></label>' :
          tip('지금 선택할 수 있는 대상이 없어요.');
        const selected = list.find(o => o.key===value);
        if (selected) html += '<b>'+text(selected.name)+'</b>'+tip(({
          rem:'원래 표면 → 은박 마감 · 기록 유지',gold:'기본 메달 → 금박 메달',frame:'기록실 → 트로피룸 액자',statue:'트로피룸에 이 선수 동상 전시'
        })[id]);
      }
      if (i.cat === 'big' && i.own && value && !reserve(i,s)) html += line(button('sp-edit',i.key,'저장하기 · 무료'));
      return html;
    }
    function confirm(i){
      if (!i || !/^(big|use)$/.test(i.cat)) return '';
      const v = pick(i.key), r = labels[i.id] && records(i.id,X.shop()).find(o=>o.key===v);
      if (i.cat==='use') proofs.set(i,JSON.stringify([ledgerStamp(X.shop()),i.key,v,price(i.key),r && r.name]));
      const name = r ? r.name : i.id === 'stand' ? v+' 스탠드' : i.name;
      return panel('<strong>'+text(name)+'</strong>'+tip(i.cat==='big'?'영구 소장 · 언제든 표시를 끌 수 있어요.':
        labels[i.id]?'선택한 한 건에 즉시 적용해요. 취소할 수 없어요.':'다음 경기 한 번 · 예약 후 취소할 수 없어요.'));
    }
    function log(s, key, raw, name){
      const x = s.x3 || (s.x3 = {}), rows = x.log || (x.log = []);
      rows.unshift({k:key,pr:raw,at:Date.now(),nm:name});
      if (rows.length>40) rows.length = 40;
    }
    function mutate(s,key){
      if (!/^big\./.test(key)) return true;
      const v = pick(key);
      if (key === 'big.stand') {
        if (!v) return false;
        writeTarget(s).stand = v;
      } else if (key === 'big.statue') {
        const row = records('statue',s).find(o => o.key===v);
        if (!row) return false;
        const d = data();
        writeTarget(s).statue = {id:+row.src.id||0,n:row.src.n,c:d.club||'',s:String(d.season||'')};
      }
      if (s.x3 && s.x3.goal === key) delete s.x3.goal;
      return true;
    }
    function consume(i){
      if (!i || i.cat !== 'use' || i.blocked || reserve(i)) return false;
      const key = i.key, id = i.id, v = pick(key), raw = price(key)*X.CUR.per;
      if (key !== 'use.'+id || !Number.isSafeInteger(raw) || raw<=0) return false;
      const ok = tx(s => {
        if (reserve(i,s) || price(key)*X.CUR.per !== raw || !(s.earned - (s.spent||0) >= raw)) return false;
        const row = labels[id] && records(id,s).find(o=>o.key===v);
        if (proofs.get(i)!==JSON.stringify([ledgerStamp(s),key,v,price(key),row && row.name])) return false;
        const x = s.x3 || (s.x3 = {});
        let nm = i.name;
        if (verified[id]) {
          (x.q || (x.q={}))[id] = {at:Date.now(),v:''};
        } else {
          if (!row) return false;
          const t = writeTarget(s), list = t[id] || (t[id]=[]), h = row.src;
          if (id==='frame') list.unshift({id:v,day:String(h.id).split('|')[0].slice(0,10),n:(h.legs||[]).length,
            o:(+h.odds||0).toFixed(2),w:Math.round((h.win||0)/X.CUR.per)});
          else list.unshift(id==='gold' ? h.id : h.k);
          nm += ' · '+row.name;
        }
        log(s,key,raw,nm);
        s.spent = (+s.spent||0)+raw;
        if (s.wish) delete s.wish[key];
        return true;
      });
      if (ok) {
        delete picks[key];
        proofs.delete(i);
        if (id==='frame') try { if (Y.ybet && Y.ybet.pin) Y.ybet.pin(v); } catch (_) {}
      }
      return ok;
    }
    // Use the original thresholds. Paid skips and paid branch flags are evidence, never edit them.
    const missions = [
      [['m',3,'경기'],['w',2,'승리'],['g',5,'골']],
      [['m',10,'경기'],['cs',3,'무실점'],['aw',3,'원정 승리'],['late',1,'90분 이후 결승골']],
      [['m',25,'경기'],['w',12,'승리'],['cb',1,'역전승'],['big',3,'3골 이상 경기']]
    ];
    const options = {
      trim:[[1,'기본'],[2,'금테'],[3,'이중 금테']],
      ctr:[[1,'카운터 켜기'],[0,'끄기']],
      br:[['a','전광판'],['b','빈티지 중계']],
      chr:[['','기본'],['gray','흑백'],['gold','황금'],['night','한밤']]
    };
    const progress = (s,key) => ((s.lvx || {}).sk || {})[key] || {};
    function level(r){
      let n = 1;
      while (n<4 && (r.buy>=n+1 || missions[n-1].some(([field,goal])=>r[field]>=goal))) n++;
      return n;
    }
    function styleOptions(i,s){
      if (!i.own || i.id==='base') return '';
      const buttons = (type,on) => line(options[type].map(([v,n])=>button('sp-level',i.key+'|'+type+'|'+v,n,v===on)).join(''));
      if (Z.LV.includes(i.cat)) {
        const paid = ((s.x3||{}).lv||{})[i.key], chosen = (s.shop2Trim||{})[i.key];
        return '<strong>테두리 · 무료</strong>'+buttons('trim',+(chosen||paid||1));
      }
      if (i.cat!=='sbst') return '';
      const r = progress(s,i.key), n = level(r);
      let h = '<strong>Lv.'+n+' · 경기로 여는 꾸미기</strong>';
      if (n<4) h += tip('다음 단계 · 하나만 달성해도 돼요.')+
        tip(missions[n-1].map(([f,g,label])=>label+' '+(r[f]||0)+'/'+g).join('　'));
      if (n>=2) h += buttons('ctr', r.ctr===0 ? 0 : 1);
      if (n>=3) h += tip('연출 갈래 · 무료')+buttons('br',r.br);
      if (n>=4) h += tip('색 선택 · 무료')+buttons('chr',r.chr||'');
      return h;
    }
    function setLevel(value){
      const [key,type,v] = value.split('|'), [c,id] = key.split('.');
      if (!Object.prototype.hasOwnProperty.call(options,type)) return false;
      const opt = options[type].find(([x])=>String(x)===v);
      if (!opt || !X.item(c,id) || id==='base') return false;
      return tx(s => {
        if (!X.own(c,id)) return false;
        if (type==='trim') {
          if (!Z.LV.includes(c)) return false;
          (s.shop2Trim || (s.shop2Trim={}))[key] = opt[0];
        } else {
          const r = progress(s,key);
          if (c!=='sbst' || level(r)<({ctr:2,br:3,chr:4})[type]) return false;
          r[type] = opt[0];
        }
        return true;
      });
    }
    function extra(i){
      if (!i) return '';
      const s = X.shop() || {};
      let h = (i.cat==='big' || i.cat==='use') ? choose(i,s) : styleOptions(i,s);
      if (i.cat==='emote') {
        const it = X.item(i.cat,i.id);
        if (it && Array.isArray(it[3])) h += '<strong>문구 전체</strong>'+it[3].map(t=>tip(t)).join('');
      }
      if (i.cat==='title') {
        const r = X.titleRows().find(t=>t.id===i.id);
        if (r) h += tip(r.own ? '기록실과 같은 칭호 · 벗으면 감독' : r.need || '기록실 보상');
      }
      return h ? panel(h) : '';
    }
    const initialLooks = () => ({cur:'',L:{n:null,b:null,a:null},auto:{derby:1,final:1,stake:1,top:0},back:1});
    function looks(s){
      const l = s.looks && s.looks.L ? s.looks : initialLooks();
      const cards = Object.keys(modes).map((k,idx)=>{
        const o = l.L[k], current = o && l.cur===k && !s.shop2Detached;
        const names = Object.entries(o && o.eq || {}).filter(([,id])=>id && id!=='base').map(([c,id])=>{
          const it = X.item(c,id), g = X.cat(c);
          if (!it || !g || g.multi || /^(ptdeco|ptknit|pfin|gear|boost)$/.test(c)) return '';
          return it[1]+(X.own(c,id)?'':' → 기본');
        }).filter(Boolean);
        const actions = replace===k && o ?
          tip('저장한 차림을 지금 차림으로 바꿀까요?')+line(button('sp-save',k,'덮어쓰기')+button('sp-cancel',k,'취소')) :
          line((o?button('sp-load',k,'입기'):'')+button(o?'sp-replace':'sp-save',k,'지금 차림 저장'));
        return panel('<strong>'+modes[k]+(current?' · 선택됨':'')+'</strong>'+tip('Alt + '+(idx+1))+
          tip(o?(names.join(' · ')||'기본 차림'):'아직 저장한 차림이 없어요.')+actions);
      }).join('');
      return '<h2>저장한 룩</h2>'+tip('직접 저장할 때만 바뀌어요. 동시에 여러 개 쓰는 꾸미기와 마을은 현재 설정을 유지해요.')+
        '<div class="ys2-sp-grid">'+cards+'</div>'+panel('<strong>빅매치 룩 자동 전환</strong>'+tip('빅매치 룩을 저장한 뒤 조건을 골라 주세요.')+
          line(Object.entries(switches).map(([k,n])=>button('sp-auto',k,n+' · '+((l.auto||{})[k]?'켬':'끔'),(l.auto||{})[k])).join('')+
          button('sp-auto','back','경기 뒤 복귀 · '+(l.back?'켬':'끔'),l.back)));
    }
    function editLook(action,k){
      if (!X.lookLoad || !X.lookStore) return false;
      const prior = outfit(liveShop());
      const ok = tx(s=>{
        const l = s.looks && s.looks.L ? s.looks : (s.looks = initialLooks());
        l.auto = l.auto || initialLooks().auto;
        if (action==='sp-auto') {
          if (k==='back') l.back = l.back ? 0 : 1;
          else if (Object.prototype.hasOwnProperty.call(switches,k)) l.auto[k] = l.auto[k] ? 0 : 1;
          else return false;
          return true;
        }
        if (!Object.prototype.hasOwnProperty.call(modes,k)) return false;
        if (action==='sp-save') return (!l.L[k] || replace===k) && X.lookStore(s,l,k);
        l.tmp = 0;
        return action==='sp-load' && X.lookLoad(s,l,k);
      },action==='sp-load');
      if (ok && action==='sp-load') keepOutfit(prior);
      return ok;
    }
    function titles(){
      if (X.dexRows) X.dexRows();
      const list = X.titleRows().filter(t=>t.id!=='base' && (t.id!=='myst'||t.own));
      const on = list.find(t=>t.own && t.on);
      list.sort((a,b)=>Number(b.own)-Number(a.own));
      return '<h2>감독 칭호 · '+text(on ? on.name : '감독')+'</h2>'+tip('기록실과 도감에서 무료로 받아요. 한 번 더 누르면 감독으로 돌아가요.')+
        '<div class="ys2-sp-grid">'+list.map(t=>panel('<strong>'+text(t.name)+'</strong>'+
          (t.own ? button('pick','title.'+t.id,t.on?'입는 중 · 벗기':'입기',t.on) :
           tip(t.need || '기록실 보상')+(t.goal ? tip(t.v+' / '+t.goal) : '')))).join('')+'</div>';
    }
    function dex(){
      if (!X.dexRows) return panel(tip('도감을 불러오는 중이에요.'));
      const rows = X.dexRows(), sum = n => rows.reduce((a,r)=>a+r.count[n],0);
      const n = sum(0), total = sum(1);
      const reward = id=>{
        const it = X.item('title',id);
        return it ? tip(it[1]+(X.own('title',id)?' · 받음':'')) : '';
      };
      return '<h2>도감 · '+n+' / '+total+'</h2>'+line(button('sp-rewards','','완성한 칭호 받기'))+tip('지금 모을 수 있는 상품 기준이에요. 지난 시즌 상품과 준비 중인 상품은 빼요.')+
        '<div class="ys2-sp-grid">'+[25,50,75,100].map(p=>panel('<strong>'+p+'%</strong>'+reward('dx'+p))).join('')+'</div>'+
        '<div class="ys2-sp-grid">'+rows.map(r=>panel('<strong>'+text(r.name)+'</strong>'+line('<b>'+r.count[0]+' / '+r.count[1]+'</b>'+
        '<progress aria-label="'+text(r.name)+'" value="'+r.count[0]+'" max="'+r.count[1]+'"></progress>')+reward('dx_'+r.cat))).join('')+'</div>';
    }
    function custom(mode){
      if (mode==='looks') return looks(X.shop()||{});
      if (mode==='titles') return titles();
      if (mode==='dex') return dex();
      return '';
    }
    function handle(action,value,node,event){
      if (!action.startsWith('sp-')) return false;
      if (typeof pending!=='undefined' && pending) return true;
      pick('');
      if (action==='sp-rewards') {
        const count = X.dexClaim && X.dexClaim();
        notify(count ? '칭호 '+count+'개를 받았어요.' : count===0 ? '모든 보상을 확인했어요.' : '지급을 확인할 수 없어요.');
        return true;
      }
      if (action==='sp-name') { draft = node.value; return true; }
      if (action==='sp-choose') {
        if (event && event.type!=='change') return true;
        picks[value] = node.value;
      } else if (action==='sp-accept') {
        const field = node.closest('.ys2-sp').querySelector('input');
        draft = String(field.value).replace(/[<>"'\x60]/g,'').trim().replace(/\s+/g,' ').slice(0,12);
        picks['big.stand'] = draft;
        if (!draft) notify('이름을 입력해 주세요.');
      } else if (action==='sp-replace') replace = value;
      else if (action==='sp-cancel') replace = '';
      else {
        let ok = false;
        if (action==='sp-level') ok = setLevel(value);
        else if (action==='sp-edit' && /^big\.(stand|statue)$/.test(value)) {
          ok = tx(s => X.own('big',value.slice(4)) && mutate(s,value));
          if (ok) { delete picks[value]; draft = ''; }
        } else ok = editLook(action,value);
        replace = '';
        if (!ok) { notify('저장하지 못했어요. 다시 확인해 주세요.'); return true; }
      }
      draw();
      return true;
    }
    return {extra,custom,handle,reserve,mutate,confirm,consume,close};
  })();


  feature.cosmetic=i=>{
    const row=X.item(i.cat,i.id);
    // The older goal items are not new, but each has its own line. Seasons share one.
    if(i.cat==='ovgoal')i.desc=X.txt?.[/^s\d\d$/.test(i.id)?'ovgoal.sea':i.key]||i.desc;
    if(!row?.shop2New)return;
    i.isNew=true;
    i.desc=X.txt?.[i.key]||i.desc;
    if(i.key==='album.index'){
      i.desc='짙은 청록색 표지에 포지션별 색인을 인쇄했어요.';
      i.location='클럽하우스 · 시즌 앨범';
    }
    if(i.key==='ovchat.sidelight')i.info='팬 채팅을 켜야 보여요.';
  };

})();
