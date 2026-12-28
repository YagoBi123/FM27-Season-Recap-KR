// st-wear-v1 (jacob 12-22 15:25 KST card "웹 창에 다시 입히기"): the coin-shop looks that dressed the old web windows
// (비서 자막, 득점 카드 케이스, 비서 액자, 골 순간) dress the new web pieces of the stage window (mod-ovstage.js).
// Fetched only while one of them is worn. Every look stays inside the piece's own box: Yagobi.exe cuts the window
// to that box, so nothing may hang outside it (no outer shadow, no tail), and a look has one corner radius (the cut has one).
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.stwear) return;
  var MONO = 'Consolas,"D2Coding",YgLatin,"Malgun Gothic",monospace';
  // id: [background, ink, edge (2px ring), label colour, strong colour, extra rules for .cs ('' = none), extra rules for .t, pattern over the background]
  // singles-v1 (jacob 12-27 "전부 만들기"): only these two are written here; every other look is a drawing of mod-singles.js, the same one FM shows
  var CAP = {
    pixel:   ['#10142a', '#a5b4fc', '#a5b4fc', '#f0abfc', '#fde68a', 'border-radius:4px;border-width:3px', 'font-family:' + MONO, 'linear-gradient(rgba(165,180,252,.08) 50%,transparent 50%) 0 0/4px 4px'],
    term:    ['#05070a', '#4ade80', '#1f2937', '#9ca3af', '#facc15', 'border-radius:6px', 'font-family:' + MONO]
  };
  function onCol(h) { var m = /^#([0-9a-f]{6})$/i.exec(h || ''); if (!m) return '#ffffff'; var n = parseInt(m[1], 16), L = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return L > 0.6 ? '#1a1205' : '#ffffff'; }   // letter colour that reads on a plain colour
  function grad(x) { return /gradient\(/.test(x) ? x : 'linear-gradient(' + x + ',' + x + ')'; }   // a plain colour is not allowed in a lower background layer
  var css = '@keyframes stwHolo{to{background-position:100% 0}}@keyframes stwShut{from{transform:translateY(0)}to{transform:translateY(-101%)}}@keyframes stwBand{from{background-position:0 0}to{background-position:64px 0}}';
  function capCss(id, c) {
    var q = '#stRoot[data-cap="' + id + '"] #ovCapS ';
    // cap-wear-v3: the look is the plate; the box with the round face (12-23) had laid its own dark plate and ring over it
    return q + '.cs{height:84px;margin-top:-6px;gap:12px;padding:0 14px;border:2px solid transparent;border-radius:12px;background:' + (c[7] ? c[7] + ' padding-box,' : '') + grad(c[0]) + ' padding-box,' + grad(c[2]) + ' border-box;' + c[5] + '}'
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
  }
  Object.keys(CAP).forEach(function (id) { css += capCss(id, CAP[id]); });
  // A drawing on the web pieces: what lies under the words fills the plate from its right end, the picture at the right stands there while the line brings no figures of its own.
  function drawnCap(A, id, club) {
    var p = A.P[id], c = p.c, k = 84 / 76, q = '#stRoot[data-cap="' + id + '"] #ovCapS ';
    return capCss(id, [c.bg === '#010203' ? A.yarn(club) : A.dye(c.bg, club), c.ink, 'transparent', c.soft, c.hot, 'padding:0 14px;border:0;border-radius:' + Math.min(c.round || 4, 38) + 'px', ''])
      + q + '.cs{background:' + A.pic(id, 'bg', club) + ' right center/max(100%,' + Math.ceil(624 * k) + 'px) 100% no-repeat,' + A.dye(c.bg, club) + '}'
      + q + '.cs:not(:has(.sd))::after{content:"";position:absolute;inset:0;pointer-events:none;background:' + A.pic(id, 'tail', club) + ' right center/auto 100% no-repeat}'
      + q + '.cs:not(:has(.sd)) .pn{padding-right:' + Math.round((624 - p.tl) * k + 2) + 'px}' + q + '.ph .co-av{box-shadow:0 0 0 2px ' + A.dye(c.ring, club) + '!important}';
  }
  function drawnCase(A, id, club) {
    var p = A.P[id], c = p.c, q = '#stRoot[data-fjc="' + id + '"] #ovScorer ', bg = A.pic(id, 'bg', club);
    return q + '.fjg{--gold:' + c.hot + '}' + q + '.fjg.s1{background:' + bg + ' center/100% 100% no-repeat,' + c.bg + ';border-radius:' + (c.round || 0) + 'px}'
      + q + '.fjg.s1,' + q + '.fjg.s1 :is(.fjg-n,b,strong,span){color:' + c.ink + '}' + q + '.fjg.s1 :is(.fjg-k,small){color:' + c.soft + '}' + q + '.fjg-pill{background:' + (A.lum(c.bg) > .4 ? 'rgba(20,20,20,.08)' : 'rgba(255,255,255,.1)') + '}'
      + q + '.fjl{--a:' + c.hot + ';--o:' + A.mix(c.bg, c.ink, .28) + ';--c:' + A.mix(c.bg, c.ink, .08) + ';--k:' + c.soft + ';background:' + bg + ' center/100% 100% no-repeat,' + c.bg + ';color:' + c.ink + ';border-radius:' + (c.round || 0) + 'px}'
      + q + '.fjl :is(.fl-b,.fl-q){--a:inherit;--o:inherit;--c:inherit;--k:inherit}' + q + '.fjl :is(.fl-t,.fl-u,.fl-d){color:' + c.soft + '}' + q + '.fjl .fl-d b{color:inherit}' + q + '.fjl .fl-n small{color:' + c.hot + '}'
      + q + '.fjl .fl-t>b,' + q + '.fjl .fl-m b:last-child{background:' + (c.fill || c.hot) + ';color:' + (A.lum(c.fill || c.hot) > .3 ? '#14161a' : '#ffffff') + '}' + q + '.fjl .fl-m b{background:var(--c)}'
      + q + '.fjl .fl-P{background:' + A.pic(id, 'tail', club) + ' center/100% 100% no-repeat,' + c.side + '}' + q + '.fjl .fl-P:after{background:linear-gradient(0deg,rgba(20,22,26,.85),transparent)}';
  }
  function drawnFrame(A, id, club) {
    var p = A.P[id].p, q = '#stRoot[data-frame="' + id + '"] #ovCapS .ph';
    return q + '{position:relative;overflow:visible;background:none!important}' + q + ' .co-av{position:absolute!important;left:' + (p[0] - p[2]) + '%;top:' + (p[1] - p[2]) + '%;width:' + 2 * p[2] + '%!important;height:' + 2 * p[2] + '%!important;border-radius:50%!important;box-shadow:none!important}'
      + q + '::after{content:"";position:absolute;inset:0;pointer-events:none;background:' + A.url(A.hoop(id, club)) + ' center/100% 100% no-repeat}';
  }
  // 골 순간 2: an entrance over the scorer card, inside its own box
  css += '#stRoot[data-goal] #ovScorer .fjg.s1{position:relative}'
    + '#stRoot[data-goal="shutter"] #ovScorer .fjg.s1::after{content:"";position:absolute;inset:0;z-index:5;pointer-events:none;background:repeating-linear-gradient(#0a0d14 0 7px,#f6b73c 7px 9px,#0a0d14 9px 16px);animation:stwShut .7s .15s cubic-bezier(.6,0,.3,1) both}'
    + '#stRoot[data-goal="chant"] #ovScorer .fjg.s1::before{content:"";display:block;height:10px;background:repeating-linear-gradient(90deg,var(--club,#f6b73c) 0 32px,#ffffff 32px 64px);animation:stwBand 1.2s linear 4}'
    + '@media (prefers-reduced-motion:reduce){#stRoot[data-cap] #ovCapS .cs,#stRoot[data-goal] #ovScorer .fjg.s1::after,#stRoot[data-goal] #ovScorer .fjg.s1::before{animation:none}#stRoot[data-goal="shutter"] #ovScorer .fjg.s1::after{display:none}}';
  var st = document.createElement('style'); st.id = 'stwear-css'; st.textContent = css; document.head.appendChild(st);

  function word(raw, cat) { var m = new RegExp('(?:^| )' + cat + '-([a-z0-9]+)').exec(raw || ''); return m ? m[1] : ''; }
  var art = document.createElement('style'); art.id = 'stwear-art'; document.head.appendChild(art);
  Y.mods.stwear = {
    apply: function (root, raw) {
      if (!root) return;
      var set = function (k, v) { if (v) root.setAttribute(k, v); else root.removeAttribute(k); }, A = Y.mods.singles, own = Y.single || function () { return ''; };
      var cap = word(raw, 'cap'), fjc = word(raw, 'ovfjc'), fr = word(raw, 'frame'), goal = word(raw, 'ovgoal'), drawn = [own('cap', cap), own('ovfjc', fjc), own('frame', fr)];
      set('data-goal', goal === 'shutter' || goal === 'chant' ? goal : '');
      if (drawn.join('') && !A) { set('data-cap', CAP[cap] ? cap : ''); if (Y.loadMod) Y.loadMod('singles', function () { Y.mods.stwear.apply(root, raw); }); return; }
      var club = Y.state && Y.state.data && Y.state.data.color, sig = drawn.join('|') + '|' + club, put = [drawnCap, drawnCase, drawnFrame], id = drawn.map(function (w) { return w.slice(1); });
      if (art.getAttribute('data-sig') !== sig) { art.setAttribute('data-sig', sig); art.textContent = id.map(function (v, i) { return v && A.P[v] ? put[i](A, v, club) : ''; }).join(''); }
      set('data-cap', id[0] || (CAP[cap] ? cap : '')); set('data-fjc', id[1]); set('data-frame', id[2]);
    }
  };
})(window.YG);
