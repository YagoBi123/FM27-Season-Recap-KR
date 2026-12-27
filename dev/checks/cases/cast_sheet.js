// cast-tale-v1: a picture of the broadcast cards as the drawing code makes them, without FM. SHEET=/tmp/s.json dotnet test --filter The_cards_for_a_look, then: node cast_sheet.js /tmp/s.json out.png [face.png], COLS and FONT=<woff2> if wanted
const fs = require('fs'), { chromium } = require('playwright'), [, , from, to, face] = process.argv;
(async () => {
  const all = JSON.parse(fs.readFileSync(from, 'utf8')), pic = face ? 'data:image/png;base64,' + fs.readFileSync(face).toString('base64') : '', b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1660, height: 900 }, deviceScaleFactor: 2 });
  await p.setContent('<body style="margin:0;background:#3b7a45;font-family:Pretendard,\'Noto Sans KR\',\'Noto Sans CJK KR\',sans-serif"><canvas id=c></canvas>');
  await p.evaluate(async ({ all, pic, COLS, font }) => {
    if (font) { const f = new FontFace('Pretendard', 'url(data:font/woff2;base64,' + font + ')', { weight: '100 900' }); document.fonts.add(await f.load()); }
    const img = pic ? await new Promise(d => { const i = new Image(); i.onload = () => d(i); i.src = pic; }) : null, c = document.getElementById('c'), W = 412, cols = COLS, rows = Math.ceil(all.length / cols), H = 226; c.width = W * cols * 2; c.height = H * rows * 2; c.style.width = W * cols + 'px'; const g = c.getContext('2d'), col = (n, a) => 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
    all.forEach((s, i) => {
      g.setTransform(2, 0, 0, 2, 2 * (W * (i % cols) + 14 - s.body[0]), 2 * (H * (i / cols | 0) + 212 - s.body[1] - s.body[3]));
      for (const [f, n, rgb, a, wide, shut] of s.shapes) { g.beginPath(); for (let j = 0; j < n; j++) g[j ? 'lineTo' : 'moveTo'](s.pts[f + 2 * j], s.pts[f + 2 * j + 1]); if (shut) g.closePath(); if (wide > 0) { g.lineWidth = wide; g.strokeStyle = col(rgb, a); g.stroke(); } else { g.fillStyle = col(rgb, a); g.fill(); } }
      for (const [, x, y, w, h, r, a] of s.pics) if (img) { g.save(); g.globalAlpha = a; g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); g.drawImage(img, x, y, w, h); g.restore(); }
      g.textBaseline = 'middle'; for (const [t, x, y, w, size, rgb, a, al] of s.words) { g.font = '700 ' + size + 'px Pretendard,"Noto Sans KR","Noto Sans CJK KR",sans-serif'; g.fillStyle = col(rgb, a); g.textAlign = al < 0 ? 'left' : al ? 'right' : 'center'; g.fillText(t, al < 0 ? x : al ? x + w : x + w / 2, y); }
    });
  }, { all, pic, COLS: +process.env.COLS || 4, font: process.env.FONT ? fs.readFileSync(process.env.FONT).toString('base64') : '' });
  await (await p.$('#c')).screenshot({ path: to }); await b.close();
})();
