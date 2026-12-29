// 배우는 야고비 (mod-learn.js): which half-time tips move, which never do. node dev/checks/learn_test.cjs
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const ed of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const store = {}, list = [], Y = { mods: { htrx: { grade: (r) => ({ v: r.up ? 'up' : 'dn', why: '' }) } }, esc: String, careerKey: (d, k) => k, loadJson: (k, f) => store[k] || f, mcStore: () => ({ list }), loadMod() {} };
  global.window = { YG: Y }; global.document = { addEventListener() {} };
  eval(fs.readFileSync(path.join(__dirname, '../..', ed, 'live/mod-learn.js'), 'utf8'));
  const L = Y.mods.learn, d = { club: 'us' }, T = { line: { c: 'bad', h: 'xG 0.40 : 1.20 밀려요', p: '수비 라인을 한 칸 내리고' }, shot: { c: 'warn', h: '유효 슈팅 1 / 7', p: '' }, tack: { c: 'warn', h: '태클 성공 3 : 12', p: '' }, lose: { c: 'bad', h: '0-1 지는 중', p: '' } };
  const kinds = [['3-1 앞서는 중', 'lead'], ['0-2 · 🧊 버티기', 'chase'], ['10명으로 싸워요', 'red'], ['역습형인데 점유 62%', 'att'], ['점유형인데 점유 41%', 'poss'], ['낮은 블록인데 상대 기회 6', 'def'], ['슈팅 3 : 11 · 유효 1 : 5 밀려요', 'def'], ['동점이지만 밀려요 (xG 0.20 : 0.90)', 'push'], ['🧭 상대 슈팅 4개에 xG 0.90 · 뒷공간', 'back'], ['비슷한 흐름 (xG 0.50 : 0.60)', 'etc'], ['xG 1.20인데 무득점', 'etc'], ['전반 계획대로', 'etc']];
  kinds.forEach(([h, k]) => assert.equal(L._.kind({ h, p: '' }), k, h));
  assert.equal(L._.kind({ h: 'xG 0.40 : 1.20 밀려요', p: '한 골을 따라가야 해요. 수비 라인은 지금 높이 그대로 두고' }), 'dm');
  let n = 0; const seed = (home, tip, ups) => ups.forEach((up) => { const id = 'm' + n++; list.push({ id, mineHome: home, home: 'us', away: 'x', hs: 0, as: 0, up }); (store.htrx = store.htrx || { L: [] }).L.push({ m: id, t: [tip] }); (store.htfix = store.htfix || { L: [] }).L.push({ m: id, h: tip.h }); });
  const ord = (tips, home) => L.order(d, tips.map((t) => ({ ...t })), home), h = (o) => o.map((t) => t.h);
  const A = [T.line, T.shot, T.lose];
  assert.deepEqual(h(ord(A, false)), h(A), 'nothing recorded: the same order');
  seed(false, T.line, [0, 0]); assert.deepEqual(h(ord(A, false)), h(A), 'two cases are not enough');
  seed(false, T.line, [0]); let o = ord(A, false);
  assert.deepEqual(h(o), h([T.shot, T.line, T.lose]), 'three misses away: behind the next tip, 지는 중 keeps its place'); assert.match(o[0].ln, /원정에서 3번 모두 안 통해서 뒤로 뺐어요/);
  assert.deepEqual(h(ord(A, true)), h(A), 'home is judged on its own');
  o = ord([T.line, T.lose], false); assert.deepEqual(h(o), h([T.line, T.lose]), 'the only movable tip stays'); assert.match(o[0].ln, /모두 안 통한/);
  seed(true, T.tack, [1, 1, 0]); assert.deepEqual(h(ord([T.shot, T.tack], true)), h([T.tack, T.shot]), 'a proven tip goes before an equally urgent one'); assert.deepEqual(h(ord([T.line, T.tack], true)), h([T.line, T.tack]), 'but not before a more urgent one');
  store.htfix.L = []; assert.deepEqual(h(ord(A, false)), h(A), 'advice that was not followed does not count');
  console.log('✅ learn', ed);
}
