// stop-min-v1 (PC 12-27, 제천 2-0): a goal the card called 45+1' was 45' in the result window and the 매치센터. usage: node stop_min_test.js [live dir]
const fs = require('fs'), path = require('path'), LIVE = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live'));
const src = fs.readFileSync(path.join(LIVE, 'app.js'), 'utf8'), rows = [], ok = (n, a, b) => rows.push([n, JSON.stringify(a) === JSON.stringify(b), a]);
const cut = n => { const a = src.indexOf('\n  function ' + n + '('), l = src.slice(a + 1, src.indexOf('\n', a + 1)); return /\}\s*$/.test(l) ? l : src.slice(a, src.indexOf('\n  }\n', a) + 4); };
const A = new Function('state', 'incLog', 'diagNote', 'mcIncStudy', 'mcMinute', 'mcIncVoid', 'mcIncKind', 'mcIncRaw', 'MC_INC_SEEN', ['mcId', 'incKinds', 'mcIncOg', 'mcIncMin', 'mcIncAbs', 'mcIncTx', 'mcEvOrd', 'mcStopTx', 'mcIncApply'].map(cut).join('\n') + '\nreturn mcIncApply;')(
  {}, () => {}, () => {}, () => {}, () => 46, () => false, () => 'goal', () => 'goal', {});
const run = (time, was) => { const L = { ev: was ? [was] : [], seen: {} }; A({ hs: 1, as: 0, hInc: [{ type: 'goal', time, p: '한 가람' }], aInc: [] }, L); return [L.ev[0].t, L.ev[0].tx]; };
const g = o => Object.assign({ k: 'goal', home: true }, o);
ok("our clock said 45+1", run("45'", g({ t: 46, hf: 1 })), [45, '45+1']); ok("FM's own label stays", run("45+2'", g({ t: 46, hf: 1 })), [45, '45+2']); ok('the label it had before stays', run("45'", g({ t: 45, tx: '45+3', inc: 1 })), [45, '45+3']);
ok('90 the same', run("90'", g({ t: 94, hf: 2 })), [90, '90+4']); ok('a plain 45th minute', run("45'", g({ t: 45, hf: 1 })), [45, undefined]); ok('early in the second half is not added time', run("45'", g({ t: 46, hf: 2 })), [45, undefined]);
ok('another minute is left alone', run("12'", g({ t: 14, hf: 1 })), [12, undefined]); ok('not seen live', run("45'"), [45, undefined]);
rows.forEach(([n, c, m]) => console.log((c ? '✅ ' : '❌ ') + n + (c ? '' : ' ' + JSON.stringify(m)))); process.exit(rows.every(r => r[1]) ? 0 : 1);
