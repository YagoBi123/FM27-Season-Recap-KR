// sub-drop-v2: a sub FM dropped after its goal prompt (「아니요」) leaves the waiting list soon, without the picker ever opening.
// node dev/checks/subdrop_test.js
var fs = require('fs'), path = require('path'), bad = 0;
function ok(c, t) { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t); }
['ai/SeasonRecapAI/live/mod-subs.js', 'basic/SeasonRecap/live/mod-subs.js'].forEach(function (f) {
  var src = fs.readFileSync(path.join(__dirname, '../..', f), 'utf8').replace(/\r\n/g, '\n');
  function grab(n) { var i = src.indexOf('  function ' + n + '('), j = src.indexOf('\n  }\n', i); return src.slice(i, j + 4); }
  var now = 1e6, S = { pend: [], queue: [] }, Y = { toast: function () { } };
  var t = eval('(function(S,Y,Date){function cleanName(n){return String(n||"").trim();}' + grab('minute') + grab('prune') + 'return {prune:prune};})')(S, Y, { now: function () { return now; } });
  var men = [{ name: 'Vicente' }], M = function (time, hs, as) { return { time: time, hs: hs, as: as, mineHome: true, hMen: men }; };
  S.pend.push({ out: 'Vicente', in: 'Wright', at: now, m0: 24, sc0: 0 });
  now += 3000; t.prune(M('24:54', 0, 1), true);
  ok(S.pend.length === 1 && S.pend[0].gAt === 24, f.split('/')[0] + ': goal after the send noted (gAt 24)');
  now += 5000; t.prune(M('26:10', 0, 1), true);
  ok(S.pend.length === 1, f.split('/')[0] + ': 2 min but only 8 s real → still waiting');
  now += 12000; t.prune(M('27:30', 0, 1), true);
  ok(S.pend.length === 0 && S.lost && S.lost[0].in === 'Wright', f.split('/')[0] + ': dropped → off the list, in S.lost');
  S.pend = [{ out: 'Vicente', in: 'Wright', at: now, m0: 30, sc0: 1 }]; S.lost = null; men.push({ name: 'Wright' });
  now += 20000; t.prune(M('33:00', 0, 1), true);
  ok(S.pend.length === 0 && !S.lost, f.split('/')[0] + ': on the pitch → gone, not lost');
});
console.log(bad ? '❌ ' + bad + '개 실패' : '✅ 모두 통과'); process.exit(bad ? 1 : 0);
