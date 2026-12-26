// st-wear-v1 (jacob 12-22 15:25 KST card "웹 창에 다시 입히기"): the coin-shop looks that dressed the old web windows
// (비서 자막 31, 득점 카드 케이스 4, 골 순간 2) dress the new web pieces of the stage window (mod-ovstage.js).
// Fetched only while one of them is worn. Every look stays inside the piece's own box: Yagobi.exe cuts the window
// to that box, so nothing may hang outside it (no outer shadow, no tail), and a look has one corner radius (the cut has one).
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.stwear) return;
  var MONO = 'Consolas,"D2Coding",YgLatin,"Malgun Gothic",monospace';
  // id: [background, ink, edge (2px ring), label colour, strong colour, extra rules for .cs ('' = none), extra rules for .t, pattern over the background]
  var CAP = {
    comic:   ['#ffffff', '#111111', '#111111', '#d61f2c', '#d61f2c', 'border-width:3px', 'font-weight:900', 'radial-gradient(rgba(17,17,17,.13) 1.2px,transparent 1.3px) 0 0/7px 7px'],
    cast:    ['linear-gradient(90deg,#ff5a4d 0 6px,#0d121c 6px)', '#f4f6fa', '#27303f', '#ff8a80', '#ffd778', 'padding-left:14px', ''],
    neon:    ['#080a16', '#f0f6ff', '#22d3ee', '#22d3ee', '#f0abfc', 'box-shadow:inset 0 0 14px rgba(34,211,238,.55)', 'text-shadow:0 0 8px rgba(34,211,238,.6)'],
    gold:    ['linear-gradient(135deg,#fde68a,#f59e0b)', '#2a1a00', '#fff3c4', '#7a4a00', '#7a1f00', '', 'font-weight:800'],
    holo:    ['linear-gradient(110deg,#17203f,#3a1f5c,#12403a,#17203f)', '#ffffff', 'linear-gradient(110deg,#7dd3fc,#f0abfc,#86efac)', '#a5f3fc', '#f0abfc', '', ''],
    sticky:  ['linear-gradient(#fef9a8,#fde86a)', '#3f3a0a', '#e7cf45', '#8a6d00', '#b45309', 'border-radius:6px', ''],
    hand:    ['#fffdf5', '#1e3a8a', '#c9c3ad', '#64748b', '#b91c1c', '', 'font-style:italic;font-family:"Nanum Pen Script","Gowun Dodum",YgLatin,"Malgun Gothic",cursive', 'repeating-linear-gradient(transparent 0 21px,rgba(30,58,138,.16) 21px 22px)'],
    chalk:   ['#1f3b2c', '#f0fdf4', '#8a6a44', '#bbf7d0', '#fde68a', 'border-width:4px;border-radius:8px', 'letter-spacing:.2px'],
    team:    ['var(--c1)', '#ffffff', 'rgba(255,255,255,.55)', '#ffffff', '#ffe08a', '', 'text-shadow:0 1px 2px rgba(0,0,0,.45)'],
    pixel:   ['#10142a', '#a5b4fc', '#a5b4fc', '#f0abfc', '#fde68a', 'border-radius:4px;border-width:3px', 'font-family:' + MONO, 'linear-gradient(rgba(165,180,252,.08) 50%,transparent 50%) 0 0/4px 4px'],
    lcd:     ['#9ca86b', '#1a2010', '#5f6a3c', '#333d1c', '#000000', 'border-radius:6px;box-shadow:inset 0 2px 6px rgba(0,0,0,.25)', 'font-family:' + MONO + ';font-weight:700'],
    crt:     ['#041208', '#86efac', '#14532d', '#4ade80', '#fde68a', 'border-radius:14px', 'font-family:' + MONO + ';text-shadow:0 0 6px rgba(134,239,172,.6)', 'repeating-linear-gradient(rgba(134,239,172,.09) 0 1px,transparent 1px 3px)'],
    term:    ['#05070a', '#4ade80', '#1f2937', '#9ca3af', '#facc15', 'border-radius:6px', 'font-family:' + MONO],
    ticker:  ['linear-gradient(90deg,#b91c1c 0 10px,#f8fafc 10px)', '#111827', '#b91c1c', '#b91c1c', '#b91c1c', 'border-radius:4px;padding-left:18px', 'font-weight:800'],
    card:    ['#facc15', '#1a1400', '#a16207', '#713f12', '#b91c1c', 'border-radius:8px', 'font-weight:800'],
    pitch:   ['repeating-linear-gradient(90deg,#15803d 0 38px,#166534 38px 76px)', '#ffffff', '#ffffff', '#dcfce7', '#fde68a', '', 'text-shadow:0 1px 2px rgba(0,0,0,.4)'],
    sakura:  ['linear-gradient(135deg,#fbcfe8,#fce7f3)', '#831843', '#f9a8d4', '#be185d', '#be185d', '', ''],
    summer:  ['linear-gradient(#7dd3fc 0 62%,#fde68a 62%)', '#0c4a6e', '#38bdf8', '#075985', '#c2410c', '', 'font-weight:700'],
    autumn:  ['linear-gradient(135deg,#c2410c,#92400e)', '#fff7ed', '#fdba74', '#fed7aa', '#fde68a', '', ''],
    winter:  ['linear-gradient(135deg,#e0f2fe,#f8fafc)', '#0c4a6e', '#bae6fd', '#0369a1', '#1d4ed8', '', '', 'radial-gradient(#ffffff 1.6px,transparent 1.8px) 0 0/26px 26px'],
    spooky:  ['#1c0f2e', '#fb923c', '#7c3aed', '#c4b5fd', '#a3e635', '', ''],
    xmas:    ['#14532d', '#fef2f2', 'repeating-linear-gradient(45deg,#dc2626 0 8px,#ffffff 8px 16px)', '#fca5a5', '#fde68a', 'border-width:4px', ''],
    boxing:  ['linear-gradient(135deg,#1e293b,#0f172a)', '#f8fafc', '#f2b632', '#f2b632', '#fca5a5', 'border-style:double;border-width:5px', ''],
    ruby:    ['linear-gradient(135deg,#9f1239,#4c0519)', '#ffe4e6', '#fda4af', '#fecdd3', '#fde68a', '', ''],
    fire:    ['linear-gradient(0deg,#7c2d12,#c2410c 55%,#f59e0b)', '#fff5cc', '#fbbf24', '#fde68a', '#ffffff', '', 'text-shadow:0 1px 3px rgba(60,10,0,.6)'],
    galaxy:  ['radial-gradient(circle at 20% 30%,#4c1d95,#1e1b4b 60%,#0b1026)', '#f5d0fe', '#a78bfa', '#c4b5fd', '#67e8f9', '', ''],
    rainbow: ['#ffffff', '#1f2937', 'linear-gradient(90deg,#f87171,#fbbf24,#4ade80,#60a5fa,#c084fc)', '#7c3aed', '#db2777', 'border-width:4px', ''],
    diamond: ['linear-gradient(135deg,#e0f2fe,#ffffff 45%,#c7d2fe)', '#1e293b', 'linear-gradient(135deg,#ffffff,#93c5fd,#ffffff)', '#3730a3', '#1d4ed8', '', ''],
    press:   ['#ffffff', '#111111', '#7a1f2b', '#7a1f2b', '#7a1f2b', 'border-radius:4px', 'font-weight:700', 'repeating-linear-gradient(135deg,transparent 0 22px,rgba(122,31,43,.09) 22px 44px)'],
    l3:      ['linear-gradient(90deg,#f2b632 0 6px,#7a1f2b 6px,#4a1019)', '#ffffff', '#4a1019', '#f2b632', '#f2b632', 'border-radius:2px;padding-left:16px', 'font-weight:700'],
    rule:    ['#f7f3e8', '#2a2218', '#b9a98a', '#8a6d3b', '#b91c1c', 'border-radius:4px', '', 'linear-gradient(90deg,transparent 0 58px,rgba(185,28,28,.35) 58px 59px,transparent 59px) padding-box,repeating-linear-gradient(transparent 0 20px,rgba(42,34,24,.14) 20px 21px)']
  };
  // 득점 카드 케이스: [--gold, card background, ink ('' = keep), extra rules for .fjg.s1, extra rules for .fjg-top]
  var FJC = {
    chrome: ['#dfe6ee', 'linear-gradient(135deg,#3b4350,#1b2028 40%,#4a5361 52%,#161a21)', '', 'box-shadow:inset 0 0 0 2px #c9d2dd,inset 0 0 0 3px rgba(0,0,0,.5)', 'border-bottom-color:#dfe6ee'],
    plate:  ['#f6c453', 'linear-gradient(135deg,#3a2a08,#17100a 45%,#4a360c 55%,#120c06)', '', 'box-shadow:inset 0 0 0 3px #f6c453,inset 0 0 0 4px rgba(0,0,0,.55)', ''],
    extra:  ['#f4efe2', 'linear-gradient(#17140f,#0f0d0a)', '', 'box-shadow:inset 0 0 0 2px #f4efe2,inset 0 0 0 5px #17140f,inset 0 0 0 6px #f4efe2', 'border-bottom:4px double #f4efe2'],
    margin: ['#b08d57', 'linear-gradient(#1a1d24,#14161c)', '', 'padding:10px;box-shadow:inset 0 0 0 9px #efe7d6,inset 0 0 0 10px #b08d57', '']
  };
  function onCol(h) { var m = /^#([0-9a-f]{6})$/i.exec(h || ''); if (!m) return '#ffffff'; var n = parseInt(m[1], 16), L = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return L > 0.6 ? '#1a1205' : '#ffffff'; }   // letter colour that reads on a plain colour
  function grad(x) { return /gradient\(/.test(x) ? x : 'linear-gradient(' + x + ',' + x + ')'; }   // a plain colour is not allowed in a lower background layer
  var css = '@keyframes stwHolo{to{background-position:100% 0}}@keyframes stwShut{from{transform:translateY(0)}to{transform:translateY(-101%)}}@keyframes stwBand{from{background-position:0 0}to{background-position:64px 0}}';
  Object.keys(CAP).forEach(function (id) {
    var c = CAP[id], q = '#stRoot[data-cap="' + id + '"] #ovCapS ';
    // cap-wear-v3: the look is the plate; the box with the round face (12-23) had laid its own dark plate and ring over it
    css += q + '.cs{height:84px;margin-top:-6px;gap:12px;padding:0 14px;border:2px solid transparent;border-radius:12px;background:' + (c[7] ? c[7] + ' padding-box,' : '') + grad(c[0]) + ' padding-box,' + grad(c[2]) + ' border-box;' + c[5] + '}'
      + q + '.cs .ph{width:60px;height:60px;margin:0;padding:0;background:none}' + q + '.cs .pn{align-self:stretch;height:auto;padding:0;border:0;border-radius:0;background:none}'
      + q + '.cs .k em{background:' + c[1] + ';color:' + onCol(c[1]) + ';-webkit-text-fill-color:' + onCol(c[1]) + '}' + q + '.cs.idle .t{opacity:.8}' + q + '.sd b,' + q + '.sd b+u+b{color:inherit}' + q + '.sd span{color:inherit;opacity:.85}' + q + '.ar{border-left-color:currentColor}' + q + '.cvb i,' + q + '.cbar i{background:' + c[4] + '}'
      + q + '.cs,' + q + '.cs .t{color:' + c[1] + '}' + (c[6] ? q + '.t{' + c[6] + '}' : '')
      + q + '.k,' + q + '.k>span{background:none;-webkit-text-fill-color:' + c[3] + ';color:' + c[3] + '}'
      + q + '.t b,' + q + '.t em,' + q + '.ok{color:' + c[4] + '}'
      // st-wear-v2 (shop audit 12-22 night): the 비서 line got a slanted picture block, a time line and a % ring in the data-lab purple and pink;
      //   a worn look carries them too (its strong colour), so a yellow card no longer sits beside a purple block
      + q + '.co-av{background-color:' + c[4] + ';color:' + onCol(c[4]) + '}' + q + '.tl i{background:' + c[4] + '}'
      + q + '.rg{background:conic-gradient(' + c[4] + ' calc(var(--v)*1%),' + (onCol(c[1]) === '#ffffff' ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.18)') + ' 0)}' + q + '.rg i{background:' + c[1] + ';color:' + onCol(c[1]) + '}'
      + q + '.pd i{background:' + c[1] + ';opacity:.3}' + q + '.pd i.on{background:' + c[4] + ';opacity:1}';
  });
  Object.keys(FJC).forEach(function (id) {
    var c = FJC[id], q = '#stRoot[data-fjc="' + id + '"] #ovScorer ';
    css += q + '.fjg{--gold:' + c[0] + '}' + q + '.fjg.s1{background:' + c[1] + ';' + c[3] + '}' + (c[4] ? q + '.fjg-top{' + c[4] + '}' : '')
      + (c[2] ? q + '.fjg.s1,' + q + '.fjg.s1 :is(.fjg-n,.fjg-k,b,strong,small,span){color:' + c[2] + '}' + q + '.fjg-pill{background:rgba(26,23,18,.07)}' : '');
  });
  // 골 순간 2: an entrance over the scorer card, inside its own box
  css += '#stRoot[data-goal] #ovScorer .fjg.s1{position:relative}'
    + '#stRoot[data-goal="shutter"] #ovScorer .fjg.s1::after{content:"";position:absolute;inset:0;z-index:5;pointer-events:none;background:repeating-linear-gradient(#0a0d14 0 7px,#f6b73c 7px 9px,#0a0d14 9px 16px);animation:stwShut .7s .15s cubic-bezier(.6,0,.3,1) both}'
    + '#stRoot[data-goal="chant"] #ovScorer .fjg.s1::before{content:"";display:block;height:10px;background:repeating-linear-gradient(90deg,var(--club,#f6b73c) 0 32px,#ffffff 32px 64px);animation:stwBand 1.2s linear 4}'
    + '@media (prefers-reduced-motion:reduce){#stRoot[data-cap] #ovCapS .cs,#stRoot[data-goal] #ovScorer .fjg.s1::after,#stRoot[data-goal] #ovScorer .fjg.s1::before{animation:none}#stRoot[data-goal="shutter"] #ovScorer .fjg.s1::after{display:none}}';
  var st = document.createElement('style'); st.id = 'stwear-css'; st.textContent = css; document.head.appendChild(st);

  function pick(raw, cat, table) { var m = new RegExp('(?:^| )' + cat + '-([a-z0-9]+)').exec(raw || ''); return m && table[m[1]] ? m[1] : ''; }
  Y.mods.stwear = {
    caps: Object.keys(CAP), cases: Object.keys(FJC),
    apply: function (root, raw) {
      if (!root) return;
      var set = function (k, v) { if (v) root.setAttribute(k, v); else root.removeAttribute(k); };
      set('data-cap', pick(raw, 'cap', CAP)); set('data-fjc', pick(raw, 'ovfjc', FJC)); set('data-goal', pick(raw, 'ovgoal', { shutter: 1, chant: 1 }));
    }
  };
})(window.YG);
