// sub-slash-v1: bench positions from FM's squad text, incl. "D/WB (R)" (PC 225: Laird showed '–'). node dev/checks/subpos_test.js
var fs = require('fs'), path = require('path'), bad = 0;
['ai/SeasonRecapAI/live/mod-subs.js', 'basic/SeasonRecap/live/mod-subs.js'].forEach(function (f) {
  var src = fs.readFileSync(path.join(__dirname, '../..', f), 'utf8').replace(/\r\n/g, '\n');
  function grab(n) { var i = src.indexOf('  function ' + n + '('), j = src.indexOf('\n  }\n', i); return src.slice(i, j + 4); }
  var Y = { posName: function (x) { return { DC: 'CB', ST: 'ST', GK: 'GK' }[x] || null; }, mcBitPos: function () { return ''; } };
  var t = eval('(function(Y){' + src.match(/  var GROUP\s*=\s*[^\n]+\n/)[0] + grab('posOf') + grab('posAll') + 'return {posOf:posOf,posAll:posAll};})')(Y);
  [['D/WB (R)', 'RB', 'RB RWB'], ['M/AM (RL)', 'RM', 'RM LM RW LW'], ['D (C)', 'CB', 'CB'], ['DM, M (C)', 'CDM', 'CDM CM'], ['GK', 'GK', 'GK'], ['AM (C), ST (C)', 'CAM', 'CAM ST'], ['WB (L)', 'LWB', 'LWB']].forEach(function (c) {
    var p = t.posOf({}, { pos: c[0] }, 1), a = t.posAll({ pos: c[0] }).join(' ');
    var ok = p === c[1] && a === c[2]; if (!ok) bad++;
    console.log((ok ? '✅ ' : '❌ ') + f.split('/')[0] + ' ' + c[0] + ' → ' + p + ' | ' + a);
  });
});
console.log(bad ? '❌ ' + bad + '개 실패' : '✅ 모두 통과'); process.exit(bad ? 1 : 0);
