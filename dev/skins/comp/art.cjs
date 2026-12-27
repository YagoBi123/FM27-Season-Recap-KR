// 방 제목 띠, 선수단 판, 신문 머리에 까는 바탕 그림: 홈 큰 화면의 무늬(lux/motif.js)를 그 대회 머리 색(lux/colours.json) 위에 그대로 얹어 art.json 으로 써요. 무늬나 색을 고친 뒤: node dev/skins/comp/art.cjs
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, f), COL = JSON.parse(fs.readFileSync(at('lux/colours.json'), 'utf8'));
const mot = i => i, rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), MO = {};
new Function('MO', 'mot', 'rep', fs.readFileSync(at('lux/motif.js'), 'utf8') + ';MO.star = SP')(MO, mot, rep);
const ID = { uel: 'roar', ecl: 'road', epl: 'isle' }, out = {};
// 머리 색이 홈 바탕과 다른 대회는 무늬 색도 그 위에 맞춰요
const RE = { bund: s => s.replace(/#9d0711/g, '#2b2b2b'), sci: s => s.replace(/#d3b678/g, '#0d2049').replace(/#e6d2a0/g, '#142b5c'), shield: s => s.replace(/#b9c4da/g, '#2b3c70') };
const extra = { epl: '', lc: '<pattern id="e" width="56" height="112" patternUnits="userSpaceOnUse"><g fill="#0c6a4a"><circle cx="14" cy="20" r="6"/><circle cx="42" cy="76" r="6"/></g></pattern><path fill="url(#e)" d="M700 0h900v420H700z"/>', nova: `<g fill="none" transform="translate(1290 210) scale(3.4)" stroke-width=".35">${['#8ea2ff', '#7fd4ff', '#b79cff', '#6f86ff'].map((c, i) => `<path transform="scale(${(1 - i * .08).toFixed(2)})" stroke="${c}" opacity=".55" d="${MO.star}"/>`).join('')}</g>` };
for (const k in COL) {
  const bg = /--x-hd:(#\w+)/.exec(COL[k])[1]; let s = k in extra ? extra[k] : MO[k].replace(/^<svg[^>]*>|<\/svg>$/g, ''); if (RE[k]) s = RE[k](s); if (k === 'fa') s = `<g opacity=".3">${s}</g>`;
  out[ID[k] || k] = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 420' preserveAspectRatio='xMidYMid slice'><path fill='${bg}' d='M0 0h1600v420H0z'/>${s.replace(/"/g, "'")}</svg>`;
}
fs.writeFileSync(at('art.json'), JSON.stringify(out, null, 1) + '\n'); for (const k in out) console.log(k, out[k].length);
