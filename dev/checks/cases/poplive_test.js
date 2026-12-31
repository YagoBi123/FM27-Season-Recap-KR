// pop-live-v1 (queue D3): the popup-open check gives the same answer as the selector it replaces.  node poplive_test.js <live dir>
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const src = fs.readFileSync(process.argv[2] + '/app.js', 'utf8'), i = src.indexOf("var POP1 = ['ynote-wrap'"), j = src.indexOf('var tick = function () {', i);
  const SEL = /var SEL = '([^']+)'/.exec(src)[1]; let ok = true; const is = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) ok = false; };
  is(i > 0 && j > i, 'the live-list check is in app.js');
  const b = await chromium.launch(), pg = await b.newPage(); await pg.setContent('<body><aside class="drawer" id="drawer" hidden></aside><div class="overlay" hidden></div><div id="x"></div></body>');
  const cases = [['nothing open', ''], ['drawer shown', 'D'], ['overlay shown', 'O'], ['a span.overlay is not a popup', '<span class="overlay"></span>'], ['an aside without .drawer', '<aside></aside>'],
    ...['ynote-wrap', 'intake-ov', 'np-ov', 'mp-ov', 'tw-ov', 'rw-ov', 'celebrate', 'diag-ov', 'pl-ov', 'pn-ov', 'gc-ov', 'ysh-ov', 'yz-ov'].map(c => [c, '<div><p class="a ' + c + ' b"></p></div>']), ['hidden="" overlay inside a box', '<div><div class="overlay" hidden=""></div></div>'], ['second overlay shown', '<div class="overlay"></div>']];
  const out = await pg.evaluate(([code, SEL, cases]) => {
    const f = new Function(code + '; return { popOn: popOn, any: function () { return popOn() || POP2.some(popHas); } };')(), res = [];
    const dr = document.getElementById('drawer'), ov = document.querySelector('.overlay'), x = document.getElementById('x');
    cases.forEach(c => { dr.hidden = c[1] !== 'D'; ov.hidden = c[1] !== 'O'; x.innerHTML = c[1].length > 1 ? c[1] : '';
      res.push([c[0], !!document.querySelector(SEL) === f.popOn(), !!document.querySelector(SEL + ', .pl-ov, .pn-ov, .gc-ov, .ysh-ov, .yz-ov') === f.any(), f.any()]); });
    return res;
  }, [src.slice(i, j), SEL, cases]);
  out.forEach(r => is(r[1] && r[2], r[0] + ' → ' + (r[3] ? 'open' : 'closed') + ', same as the selector'));
  await b.close(); console.log(ok ? 'ALL OK' : 'FAILED'); process.exit(ok ? 0 : 1);
})();
