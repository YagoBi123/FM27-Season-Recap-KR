// sub-face-v1: FM's live list has names but no player ids. Every board card finds the photo through our squad, bench men too.
// usage: node dev/checks/cases/sub_face_test.js <live folder>
const fs = require('fs'), path = require('path'), assert = require('assert'), vm = require('vm');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live'), src = fs.readFileSync(path.join(live, 'mod-infm.js'), 'utf8'), cb = fs.readFileSync(path.join(live, 'mod-chatboard.js'), 'utf8');
function cut(name) { const a = src.indexOf('  function ' + name + '('); assert.ok(a >= 0, name); let i = src.indexOf('{', a), n = 0; for (; i < src.length; i++) { if (src[i] === '{') n++; else if (src[i] === '}' && --n === 0) break; } return src.slice(a, i + 1); }
const ctx = vm.createContext({});
vm.runInContext('function cn(s){return String(s||"").trim();}var MEN={of:null,by:{}};' + cut('squadMan') + cut('faceOf'), ctx);
const d = { squad: [{ name: "Ollie O'Neill", id: 11, number: 18 }, { name: 'Che Adams', id: 12, number: 9 }, { name: '김민수', id: 13 }, { name: '김민수', id: 14 }] };
assert.equal(ctx.faceOf(d, { name: "Ollie O'Neill", id: null }), '/img/face/11');   // came on, no id in the live list
assert.equal(ctx.faceOf(d, { name: 'Che Adams' }), '/img/face/12');
assert.equal(ctx.faceOf(d, { name: 'Che Adams', id: 77 }), '/img/face/77');         // an id in the live list wins
assert.equal(ctx.faceOf(d, { name: '김민수' }), undefined);                          // two men with one name: no photo rather than the wrong one
assert.equal(ctx.faceOf(d, { name: 'constructor' }), undefined);
assert.equal(ctx.faceOf({ squad: [{ name: 'Che Adams', id: 5 }] }, { name: 'Che Adams' }), '/img/face/5');   // a new squad list replaces the table
assert.equal(ctx.faceOf({}, { name: 'Che Adams' }), undefined); assert.equal(ctx.faceOf(null, null), undefined);
assert.ok(!/\.test\(String\([\w[\].]+\.id\)\) \? '\/img\/face\/' \+ [\w[\].]+\.id : undefined/.test(src.replace(/var face = function \(n, id\).*|if \(q\.length === 1.*/g, '')), 'a card still reads the photo from the live id only');
assert.ok(/mid = c\.sf\.slice\(0, 2\)\.map\(r => '<div class="p3 sf"/.test(cb) && /\(sh \|\| shirt\(nm\)\) \+ \(okFace\(f\)/.test(cb));
console.log('PASS sub_face ' + path.relative(process.cwd(), live));
