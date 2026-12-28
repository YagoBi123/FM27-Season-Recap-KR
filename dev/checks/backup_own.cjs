// bk-own-v1: each save's backup files go to a folder of their own, and each backup has a file of its own.
//   node dev/checks/backup_own.cjs ai/SeasonRecapAI/live
'use strict';
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(process.argv[2], 'mod-backup.js'), 'utf8');
const take = (name) => { const at = src.indexOf('  function ' + name + '('), end = Math.min(...['\n  function ', '\n  // ', '\n  async '].map(s => src.indexOf(s, at + 5)).filter(i => i > 0)); if (at < 0) throw Error(name); return src.slice(at, end); };
const sent = [], window = { __yagobiShell: true, chrome: { webview: { postMessage: s => sent.push(s) } } };
const make = new Function('window', 'log', ['canon', 'fileName', 'fileData', 'hostOk', 'folderName', 'toDisk'].map(take).join('\n') + '\nreturn { toDisk, folderName };')(window, () => { throw Error('not sent'); });
let bad = 0; const ok = (what, v) => { console.log((v ? 'OK    ' : 'FAIL  ') + what); if (!v) bad++; };
const at = Date.UTC(2026, 11, 28, 10, 5, 0), m = (id, career, more) => Object.assign({ id, career, club: '레이턴 오리엔트', season: '2026/27', kind: 'season', at }, more);
const put = x => { make.toDisk(x, { items: { a: '1' } }); const p = sent.pop().slice(8).split('\n'); return { dir: p[0], name: p[1], json: p.slice(2).join('\n') }; };
const a = put(m('bk1', 'Leyton A|2026-07-01')), b = put(m('bk2', 'Leyton B|2026-07-01')), a2 = put(m('bk3', 'Leyton A|2026-07-01')), long = put(m('bk4', 'x'.repeat(300) + '|2026-07-01', { club: '가'.repeat(80) + '\nB' }));
ok('two saves of one club, same first day: two folders', a.dir !== b.dir);
ok('the same save: the same folder', a.dir === a2.dir);
ok('two backups in the same minute: two files', a.name !== a2.name);
ok('folder still starts with the club: ' + a.dir, a.dir.startsWith('레이턴 오리엔트 20260701-'));
ok('a long name keeps its end under the 60 letters Yagobi.exe takes', long.dir.length <= 60 && /-[0-9a-f]{8}$/.test(long.dir) && a.name.length <= 60);
ok('the content is whole', JSON.parse(long.json).app === 'Yagobi' && JSON.parse(a.json).career === 'Leyton A|2026-07-01');
ok('no career name: club only', put(m('bk5', '')).dir === '레이턴 오리엔트');
process.exit(bad ? 1 : 0);
