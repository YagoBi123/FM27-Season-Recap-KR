// pi-path-v1 (PC 12-09 카디프 25'): the 비서's 'FM에서 바꾸는 곳' line — one player's advice points at that player's 개인 지침, team advice at 팀 지침.
// usage: node fp_test.js <live dir>   (reads app.js only; no browser)
const fs = require('fs'), path = require('path'); const src = fs.readFileSync(path.join(process.argv[2], 'app.js'), 'utf8');
const i = src.indexOf('  var FM_PATH = '), j = src.indexOf("  try { document.addEventListener('toggle'", i); global.window = {}; eval(src.slice(i, j));
let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const C = [['박지성 경고를 받았어요. 개인 지침에서 태클을 약하게 두면 안전해요.', '해당 선수 › 개인 지침'], ['교체하거나 개인 지침으로 태클을 약하게 해 주세요.', '해당 선수 › 개인 지침'],
  ['경고를 받은 선수가 2명이에요. 모두 개인 지침에서 태클을 약하게 두고, 파울이 많은 선수부터 교체를 생각해요.', '해당 선수 › 개인 지침'], ['태클을 더 강하게 해 봐요', '팀 지침 › 공 미소유 시 › 태클'], ['크로스를 막도록 바꿔 봐요', '팀 지침 › 공 미소유 시 › 크로스 플레이']];
C.forEach((c, k) => { const p = fmPath(c[0]); ok('P' + k, p === 'FM: 전술 › ' + c[1], c[0].slice(0, 30) + ' → ' + p); });
ok('P9', !/개별 지시/.test(src), "app.js에 '개별 지시' 없음 (FM 화면 말 = 개인 지침)");
console.log(pass + '/' + n); process.exit(pass === n ? 0 : 1);
