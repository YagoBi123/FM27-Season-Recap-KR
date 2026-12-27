// ovt-v1 (jacob 12-22 23:08 KST "전체적으로 다른 컨셉들 5가지 테마" · "모든 오버레이" · "코인샵에넣자", picked all five 23:22): 만화 한 컷 · 오락실 대전 ·
// 출발 안내판 · 나전칠기 · 유니폼. Fetched only while one of the concept sets is worn (12-23: 네온 골목, 분식집 메뉴판, 영수증, 70년대 포스터 joined;
// 12-24: 엠블럼, 먹과 한지, 깔끔 화이트, 데이터 분석실, 노선도, 잉글랜드 중계, 유럽 대항전 중계, 축구 게임 카드, which leave the fan chat as it is). The worn id of each slot is already on <body> (app.js ysSync,
// data-ys-<slot>); this file fetches that theme's sheet and names the theme on the stage pieces (data-ovt), whose looks live in v6-ovt*.css.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.ovt) return;
  const IDS = /^(manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/, PIECE = { top: '#stBoard', cap: '#ovCapS', scorer: '#ovScorer', other: '#ovFan' }, PLAIN = /^(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/;
  function sheet(name) {
    const id = 'ovtCss-' + name; if (document.getElementById(id)) return;
    const l = document.createElement('link'); l.id = id; l.rel = 'stylesheet';
    l.href = '/v6-ovt' + (name === 'base' ? '' : '-' + name) + '.css?b=' + encodeURIComponent(window.BUILD_TAG || '');
    // a piece can change size with its theme: the stage names the boxes again once the sheet is in
    l.onload = function () { try { if (Y.mods.ovstage) Y.mods.ovstage.fit(); } catch (e) { } };
    document.head.appendChild(l);
  }
  const CLUB = /^(jersey|crst|isle|nova|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci)$/;   // these show the colour of the club
  function need(id) { if (!IDS.test(id || '')) return ''; sheet('base'); sheet(id); if (CLUB.test(id) || id === 'knit' || id === 'tifo' || id === 'tick') club(); return id; }
  // 유니폼: the cloth takes the club's own colour. A dark or middle colour is taken down until cream letters read on it (4.8 : 1);
  // a light one (yellow, white, sky) keeps its colour and takes dark letters. --jt is the same colour as ink on the cream parts.
  function lum(c) { return [.2126, .7152, .0722].reduce(function (s, w, i) { const v = c[i] / 255; return s + w * (v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); }, 0); }
  function down(c, max) { let k = 1; while (k > .05 && lum(c.map(function (v) { return v * k; })) > max) k -= .02; return c.map(function (v) { return Math.round(v * k); }); }
  let cloth = '';
  function club() {
    const b = document.body.style, m = /^#?([0-9a-f]{6})$/i.exec(b.getPropertyValue('--ys-club').trim()), n = parseInt(m ? m[1] : 'c4122c', 16);
    if (cloth === String(n)) return; cloth = String(n);
    const c = [n >> 16, n >> 8 & 255, n & 255], light = lum(c) > .35, css = function (v) { return 'rgb(' + v.join(',') + ')'; };
    const base = light ? c : down(c, .165), ink = down(c, .1), dark = down(base, light ? .3 : lum(base) * .45);
    const set = { '--jc': css(base), '--jd': css(dark), '--ji': light ? '#1d1418' : '#fff', '--jt': css(ink), '--js': light ? 'rgba(255,255,255,.55)' : css(down(base, lum(base) * .25)), '--js2': css(down(ink, lum(ink) * .4)), '--jh': light ? '#1d1418' : '#ffe08a' };
    // on a light shirt the cream bars would vanish: ours turn deep gold, theirs slate
    set['--jb1'] = light ? '#a8741a' : '#ffe9b8'; set['--jb2'] = light ? '#8a5a10' : '#e8bf62'; set['--jf'] = light ? '#5b6572' : '#b9c2cc'; set['--jtr'] = light ? 'rgba(20,5,8,.2)' : 'rgba(20,5,8,.55)'; set['--jk'] = light ? '#5b6572' : '#fff6e4'; set['--jk3'] = light ? '#8a5a10' : '#ffe08a'; set['--jk4'] = light ? '#8a5a10' : '#ffd773'; set['--jf2'] = light ? '#5b6572' : '#fff6e4';
    // 엠블럼: the plate itself is the club's colour, white letters at 6 : 1 or dark ones on a light club; --kl draws the big badge line in it
    const k = light ? c : down(c, .125), to = function (v, w, t) { return css(v.map(function (x) { return Math.round(x + (w - x) * t); })); };
    Object.assign(set, { '--kc': css(k), '--kd': light ? to(k, 0, .12) : to(k, 0, .3), '--kl': light ? to(k, 0, .1) : to(k, 255, .13), '--ki': light ? '#15171c' : '#fff', '--ks': light ? '#2b2f38' : to(k, 255, .84), '--kn': light ? '#fff' : '#10224f', '--kg': light ? '#15171c' : '#ffe08a', '--kf': light ? to(k, 0, .48) : to(k, 255, .5), '--kt': light ? to(k, 0, .16) : to(k, 0, .42) });
    // 응원 머플러: the yarn, as CompArt.Yarn() and Dye() in FM: cream reads on it, a white or grey club knits in charcoal, a yellow one in amber
    const hi = Math.max.apply(0, c), dye = function (v, on, q) { for (let i = 0; i < 30 && (lum(on) + .05) / (lum(v) + .05) < 5; i++) v = v.map(function (x) { return Math.round(x * q); }); return v; };
    const nk = hi - Math.min.apply(0, c) < 31 && hi > 89 ? [45, 52, 64] : dye(c[0] > 178 && c[1] > c[0] * .6 && c[2] < c[1] * .6 ? [c[0], Math.floor(c[1] * .72), c[2]] : c, [243, 234, 216], .94), nh = dye(nk, [240, 230, 211], .95);
    Object.assign(set, { '--nk': css(nk), '--nh': css(nh), '--nl': to(nk, 0, .45), '--nr': css([251, 246, 236].map(function (x, i) { return Math.round(x + (nh[i] - x) * .15); })) });
    Object.keys(set).forEach(function (k) { b.setProperty(k, set[k]); });
  }
  function sync() {
    ['top', 'cap', 'scorer', 'other', 'pp'].forEach(function (slot) {
      const id = need(document.body.getAttribute('data-ys-' + slot)), q = slot === 'other' && PLAIN.test(id) ? '' : PIECE[slot];
      if (slot === 'other' && !q) document.querySelectorAll(PIECE.other).forEach(function (el) { el.removeAttribute('data-ovt'); });
      if (q) document.querySelectorAll(q).forEach(function (el) { if ((el.getAttribute('data-ovt') || '') === id) return; if (id) el.setAttribute('data-ovt', id); else el.removeAttribute('data-ovt'); });
    });
  }
  Y.mods.ovt = { sync: sync, need: need };
  sync();
})(window.YG);
