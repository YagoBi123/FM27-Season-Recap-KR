// ov-studio-v1, ov-amount-v1: the settings window of the main page (mod-ovstudio.js over mod-ovck.js). 볼 것: three amounts, six groups, every single
// graphic, the last match. 모양: looks. 자리와 크기: the picture, a switch per piece, dragging, 처음 값으로. 되돌리기 for all of it. usage: node dev/checks/cases/ov_studio_test.js [live dir] [picture dir]
const fs = require('fs'), path = require('path'), assert = require('assert');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live'), pics = process.argv[3];
const { withCase } = require('./r2_mock.cjs');
const src = n => fs.readFileSync(path.join(live, n), 'utf8');
const PAGE = `<!doctype html><html><body style="margin:0;font-family:sans-serif"><button id="b">o</button><style>${src('v6-ovstudio.css')}</style><script>
window.chrome={webview:{postMessage(){}}};window.posts=[];window.fmOn=true;window.opened=[];window.worn={ovset:'ovset.base'};window.sizes={};window.alphas={};window.places={};
window.cfg={on:true,goallook:'h',extra:5,pieces:{board:{on:true,web:false},cap:{on:true,where:'board'},scorer:{on:true,web:false},pp:{on:false},goal:{on:true,hold:7},info:{on:false},mcard:{on:true,hold:33}},ui:{quick:true}};
window.fetch=(u,o)=>{if(!fmOn)return Promise.reject(Error('off'));if(o&&o.method==='POST'){const b=JSON.parse(o.body);posts.push(b);cfg=JSON.parse(o.body);if(b.setSize)sizes.goal=b.setSize.goal/100;if(b.resetSize)for(const k of [].concat(b.resetSize))delete sizes[k];if(b.resetPlace)for(const k of [].concat(b.resetPlace))delete places[k];if(b.setAlpha)for(const k in b.setAlpha){if(b.setAlpha[k]<100)alphas[k]=b.setAlpha[k]/100;else delete alphas[k];}['setAlpha','setSize','testGoal','arrange','resetSize','resetPlace'].forEach(k=>delete cfg[k]);return Promise.resolve({ok:true,json:()=>Promise.resolve({ok:true,moved:Object.keys(places),sizes,alphas})});}
  return Promise.resolve({ok:true,json:()=>Promise.resolve(Object.assign({moved:Object.keys(places),sizes,alphas},JSON.parse(JSON.stringify(cfg))))});};
const web={on:true},opt={'pl.chat':'br','sz.chat':'m',ovn:'17',op:'100',when:'match'};
const rows=c=>c==='ovset'?[['ovset.base','먹빛'],['ovset.arcade','오락실']]:c==='fxwin'?[['fxwin.base','기본'],['fxwin.drum','응원 북']]:[[c+'.base','기본']];
window.YG={mods:{},shop:{__x:{shop:()=>({eq:{}})},open(k){opened.push(k)}},openSettings(k){opened.push('set:'+k)},loadMod(n,done){const s=SRC[n];if(!s)return;if(!YG.mods[n])(0,eval)(s);done&&done();},
 ovck:{rows:['on'],lines:()=>8,is:k=>!!web[k],set:(k,v)=>{web[k]=v},count:()=>1,allOff(){},back(){},flash(){},cur:k=>opt[k]||'',opt(k,v){opt[k]=v},reset(){opt['pl.chat']='br';localStorage.removeItem('yagobi.ovzoom');localStorage.removeItem('yagobi.ovbox')},moveAll(){},prev:()=>null,settings(){}}};
YG.mods.shop2={mine:cs=>Object.fromEntries(cs.map(c=>[c,rows(c).map(r=>({key:r[0],name:r[1],wear:(worn[c]||c+'.base')===r[0]}))])),wear(k){worn[k.split('.')[0]]=k;return true;},
 shelf:c=>rows(c).slice(1).map(r=>({key:r[0],id:r[0].split('.')[1],name:r[1],own:true,wear:worn[c]===r[0]})).concat(c==='ovchat'||c==='ovpp'?[]:[{key:c+'.neon',id:'neon',name:'네온',own:false,wear:false,price:9000}])};
window.SRC={};</script></body></html>`;
withCase(live, async ({ context, url }) => {
  let n = 0; const ok = s => console.log('ok ' + (++n) + ' ' + s), errs = [];
  const open = async (w, h, off, tab, ls, seed) => { const ctx = await context({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    await p.route(url + '/studio', r => r.fulfill({ contentType: 'text/html', body: PAGE })); await p.goto(url + '/studio');
    if (seed) await p.evaluate(seed);
    await p.evaluate(o => { SRC = o.s; fmOn = !o.off; }, { off, s: { ovstudio: src('mod-ovstudio.js'), goalpick: src('mod-goalpick.js'), ovshots: src('mod-ovshots.js') } }); await p.evaluate(l => { for (const k in l) localStorage.setItem(k, l[k]); }, ls || {});
    await p.addScriptTag({ content: src('mod-ovck.js') }); await p.evaluate(() => YG.mods.ovck.toggleMc(document.getElementById('b'))); await p.waitForTimeout(400); if (tab !== 'see') await p.click('[data-ovstab="place"]'); return p; };
  const tab = (p, k) => p.click('[data-ovstab="' + k + '"]');
  const save = async p => { await p.waitForTimeout(650); return p.evaluate(() => cfg); };
  const pick = (p, k) => p.click('.ovs-cn[data-ovssel="' + k + '"]'), txt = (p, s) => p.$eval(s, e => e.textContent);
  const LOG = { 'yagobi.cast.log': JSON.stringify({ id: '1', opp: '해솔 유나이티드', L: [['combo', 12], ['combo', 31], ['mouth', 40], ['wall', 81], ['hard', 82], ['turn', 83], ['nothing', 84], ['tower', 88]] }) };
  const amounts = async () => {
    let c, p = await open(1600, 1000, false, 'see', LOG); const first = JSON.stringify(await p.evaluate(() => cfg)), lit = q => p.$$eval(q + '.on', a => a.map(e => e.getAttribute('data-v') || e.getAttribute('data-ovkpre')).join()), on = (g, l) => p.click('.ovs-rows [data-ovsgrp="' + g + '"][data-v="' + l + '"]');
    await save(p); assert.equal(await p.evaluate(() => posts.length), 0); assert.equal(await lit('.ovs-am'), ''); assert.equal(await p.$('[data-ovkpre="mine"]'), null); ok('볼 것 opens first and changes nothing by itself');
    await p.click('[data-ovkpre="std"]'); c = await save(p); assert.equal(c.ui.castmax, 'shot:6,flow:4'); assert.match(c.ui.cast, /,v2,v3,v4$/); assert.equal(await lit('.ovs-am'), 'std'); assert.equal(await lit('.ovs-rows button'), 'mid,mid,mid,mid,mid,mid'); assert.equal(c.extra, 5); assert.equal(c.goallook, 'h'); assert.equal(c.pieces.mcard.hold, 33);
    await on('flow', 'low'); c = await save(p); assert.equal(c.ui.castmax, 'shot:6,flow:1'); assert.equal(await lit('.ovs-am'), 'std'); assert.match(await txt(p, '.ovs-am.on'), /하나 바꿈/);
    await on('shot', 'off'); c = await save(p); assert.equal(c.ui.castmax, 'shot:0,flow:1'); assert.doesNotMatch(c.ui.cast, /wall|mouth/); assert.match(await txt(p, '.ovs-am.on'), /둘 바꿈/); assert.equal((await lit('.ovs-rows button')).split(',')[1], 'off'); ok('three amounts, then a group on its own');
    await p.click('.ovs-gn[data-ovsopen="shot"]'); await p.click('[data-ovkcast="wall"]'); c = await save(p); assert.match(c.ui.cast, /\bwall\b/); assert.equal(c.ui.castmax, 'shot:3,flow:1'); await p.click('.ovs-hd [data-ovsgrp="shot"][data-v="all"]'); c = await save(p); assert.equal(c.ui.castmax, 'shot:12,flow:1'); assert.equal(await p.$$eval('.ovs-ic.off:not(:has([data-ovsput]))', a => a.length), 0);
    const all = await p.$$eval('.ovs-ic', a => a.length); await p.click('[data-ovsfilt="back"]'); assert.ok(await p.$$eval('.ovs-ic', a => a.length) < all); ok('one graphic, 모두 켜기, the parts of a group; the first one on in a group that is off comes');
    await p.click('.ovs-hd [data-ovsopen=""]'); await p.click('[data-ovkpre="mine"]'); c = await save(p); assert.deepEqual([c.pieces.scorer.on, c.pieces.pp.on, c.pieces.board.on, c.ui.castmax || ''], [true, false, true, '']); assert.equal(await lit('.ovs-am'), ''); ok('쓰던 설정으로 돌아가기: no cap, as it was'); 
    await p.evaluate(f => { cfg = JSON.parse(f); }, first); await p.click('[data-ovkpre="lite"]'); c = await save(p); assert.equal(c.ui.castmax, 'shot:3,flow:1'); await p.click('[data-ovsundo]'); c = await save(p); assert.ok(!c.ui.castmax); assert.equal(await lit('.ovs-am'), '');
    ok('되돌리기 takes an amount back');
    // the last match, the newest first; a name nobody knows is left out
    const row = k => '.ovs-la [data-ovscast="' + k + '"]'; assert.equal(await p.$$eval('.ovs-li', a => a.length), 5); assert.match(await txt(p, '.ovs-li b'), /실시간 순위/); assert.match(await txt(p, '.ovs-la'), /해솔 유나이티드전/); await p.click('[data-ovsseen]'); assert.equal(await p.$$eval('.ovs-li', a => a.length), 6);
    await p.click(row('combo') + '[data-v="less"]'); c = await save(p); assert.equal(c.ui.castless, 'combo'); await p.click(row('wall') + '[data-v="off"]'); c = await save(p); assert.doesNotMatch(c.ui.cast, /\bwall\b/); assert.match(c.ui.cast, /mouth/); await p.click(row('wall') + '[data-v="on"]'); await p.click(row('combo') + '[data-v="on"]'); c = await save(p); assert.match(c.ui.cast, /\bwall\b/); assert.ok(!c.ui.castless);
    ok('지난 경기에 나온 것: 그만 보기, 덜 보기, 그대로'); await p.click('[data-ovsplayit="wall"]'); await p.waitForTimeout(200); assert.ok(await p.$eval('[data-ovsplayit="wall"] canvas', e => e.width > 40)); await p.context().close();
    // each graphic has a line and a group of its own, and a film or a sketch
    p = await open(1600, 1000, false, 'see'); const seen = []; for (const g of ['goal', 'shot', 'flow', 'season']) { await p.click('.ovs-gn[data-ovsopen="' + g + '"]'); seen.push(...await p.$$eval('[data-ovkcast]', a => a.map(e => [e.getAttribute('data-ovkcast'), !!e.querySelector('small').textContent]))); await p.click('.ovs-hd [data-ovsopen=""]'); }
    const kinds = await p.evaluate(() => YG.mods.ovck.core.CAST.reduce((o, r) => o.concat(r[1].map(x => x[0])), [])); assert.deepEqual(seen.map(x => x[0]).sort(), kinds.slice().sort()); assert.deepEqual(seen.filter(x => !x[1]), []);
    const lone = await p.evaluate(() => YG.mods.ovck.core.CAST.reduce((o, r) => o.concat(r[1].map(x => x[0])), []).filter(k => !YG.mods.ovshots.has(k))); assert.deepEqual(lone.filter(k => !/^(best|long)$/.test(k)), []); ok('all ' + kinds.length + ' graphics: one group, one line, one picture'); await p.context().close();
    // the names of the shot group are the same in the game
    const cs = fs.readFileSync(path.join(live, '../src/SeasonReview.Core/CastAmount.cs'), 'utf8'), web = /shot: '([a-z,]+)'/.exec(src('mod-ovck.js'))[1].split(','); web.forEach(k => assert.ok(cs.includes('"' + k + '"'), k)); ok('the same groups in FM');
  };
  // A named preset is reversible. An FM drag and its per-window web equivalent are not.
  for (const [w,h] of [[1920,1080],[1280,720],[420,860]]) {
    const ls = {'yagobi.stage.pos':'{"board":[0.1,0.2]}', 'yagobi.stage.size':'{"board":1.3}', 'yagobi.ovzoom':'{"chat":1.2}', 'yagobi.ovbox':'{"chat":{"w":420,"h":300}}'};
    const page = await open(w,h,false,'place',ls,() => {
      sizes = {board:1.3,info:1.2,goal:1.3}; alphas = {board:.6}; places = {board:[20,50],goal:[5,10],cast:[600,120]};
      YG.ovck.opt('pl.chat','free:0.1000:0.2500'); cfg.pieces.scorer.place7 = 'tr';
    });
    const state = () => page.evaluate(keys => ({sizes,alphas,places,chat:YG.ovck.cur('pl.chat'),hold:cfg.pieces.mcard.hold,place:cfg.pieces.scorer.place7,
      web:Object.fromEntries(keys.map(k => [k,localStorage.getItem(k)])),resets:posts.filter(x => x.resetPlace || x.resetSize).length}),Object.keys(ls));
    const initial = await state();
    assert.deepStrictEqual(initial.sizes,{board:1.3,info:1.2,goal:1.3});
    assert.deepStrictEqual(initial.web,ls); assert.strictEqual(initial.alphas.board,.6);
    await page.click('[data-ovsfirst]'); await save(page);
    const after = await state();
    await page.click('[data-ovsundo]'); await save(page);
    const restored = await state();
    assert.deepStrictEqual(after,{...initial,sizes:{...initial.sizes,goal:1},alphas:{},hold:undefined,place:undefined});
    assert.deepStrictEqual(restored,initial);
    assert.match(await txt(page,'.ovs-rs span'),/표시 항목.*시간.*투명도.*골 크기.*정보판 크기.*옮긴 자리/);
    assert.ok(await page.$eval('.ovs-rs',e => [e,...e.children].every(n => n.scrollWidth <= n.clientWidth+1) && e.getBoundingClientRect().right <= innerWidth));
    await page.context().close();
  }
  ok('처음 값으로, 저장, 되돌리기 preserve custom sizes and free positions');
  let p = await open(1600, 1000), c;
  assert.equal(await p.$$eval('.ovs-l>.ovs-cs>.ovs-c', a => a.length), 8); assert.match(await txt(p, '.ovs-r h3'), /골 장면/); ok('eight chips, 골 장면 is open');
  // switches: a chip and the panel say the same
  await p.click('.ovs-c [data-ovkm="scorer"]'); c = await save(p); assert.equal(c.pieces.scorer.on, false); assert.equal(await p.$('.ovs-p.p-scorer'), null); assert.equal(c.extra, 5); assert.equal(c.pieces.mcard.hold, 33);
  await p.click('[data-ovsundo]'); c = await save(p); assert.equal(c.pieces.scorer.on, true); assert.ok(await p.$('.ovs-p.p-scorer')); ok('switch off, 되돌리기 brings it back, the rest of the file is untouched');
  // fields of the old settings page
  await pick(p, 'board'); await p.click('[data-ovsput="pieces.board.table"]'); c = await save(p); assert.equal(c.pieces.board.table, false); await p.click('[data-ovktp="board"][data-v="12"]'); c = await save(p); assert.equal(c.pieces.board.rot, 12); assert.match(await txt(p, '.ovs-c.sel small'), /12초/);
  await p.click('[data-ovsundo]'); await p.click('[data-ovsundo]'); c = await save(p); assert.ok(!('rot' in c.pieces.board) && !('table' in c.pieces.board)); ok('time and single switches save; two steps back leave no trace');
  // '골 · 퇴장 띠' now lives in the board studio, not the checklist.
  const strip = '[data-ovsput="pieces.board.gstrip"]';
  await p.click(strip); c = await save(p); assert.strictEqual(c.pieces.board.gstrip, false);
  await p.click(strip); c = await save(p); assert.strictEqual(c.pieces.board.gstrip, true);
  await p.click('[data-ovsundo]'); await p.click('[data-ovsundo]'); c = await save(p);
  assert.ok(!('gstrip' in c.pieces.board)); ok('board goal strip off, on and undo');
  await tab(p, 'look');
  // looks: an owned set is worn, one on sale opens the shop at that item
  await p.click('[data-ovkwear="ovset.arcade"]'); assert.equal(await p.evaluate(() => worn.ovset), 'ovset.arcade'); await p.click('[data-ovsundo]'); assert.equal(await p.evaluate(() => worn.ovset), 'ovset.base');
  await p.click('[data-ovkst="a"]'); c = await save(p); assert.equal(c.goallook, 'a'); await p.click('[data-ovsundo]'); c = await save(p); assert.equal(c.goallook, 'h'); ok('looks: worn, changed and undone');
  await p.click('[data-ovslook="goal"]'); await p.click('[data-gpk="foe"][data-v="grey"]'); c = await save(p); assert.equal(c.pieces.goal.against, 'grey'); await tab(p, 'place');
  // dragging: the chat anywhere, the scorer card to the nearest named place; a plain click only selects
  const drag = async (sel, dx, dy) => { const r = await p.$eval(sel, e => { const q = e.getBoundingClientRect(); return [q.left + 20, q.top + 20]; }); await p.mouse.move(r[0], r[1]); await p.mouse.down(); await p.mouse.move(r[0] + dx / 2, r[1] + dy / 2); await p.mouse.move(r[0] + dx, r[1] + dy); await p.mouse.up(); await p.waitForTimeout(60); };
  await drag('.ovs-p.p-on', -400, -200); assert.match(await p.evaluate(() => YG.ovck.cur('pl.chat')), /^free:0\.\d{4}:0\.\d{4}$/); assert.match(await txt(p, '.ovs-r h3'), /팬 채팅/); assert.match(await txt(p, '.ovs-c.sel small'), /내가 옮긴/);
  await drag('.ovs-p.p-scorer', 700, 0); c = await save(p); assert.equal(c.pieces.scorer.place7, 'tr'); assert.deepEqual((await p.evaluate(() => posts.filter(x => x.resetPlace).pop())).resetPlace, 'scorer'); assert.match(await txt(p, '.ovs-r h3'), /득점 카드/); ok('dragging in the picture');
  // goal: size is a one-shot, sample plays only in the picture
  await pick(p, 'goal'); await p.click('[data-ovssize="130"]'); await save(p); assert.deepEqual((await p.evaluate(() => posts.filter(x => x.setSize).pop())).setSize, { goal: 130 }); await p.waitForTimeout(200); assert.match(await txt(p, '[data-ovssize="130"]'), /크게/); assert.ok(await p.$('[data-ovssize="130"].on'));
  const before = await p.evaluate(() => posts.length); await p.click('[data-ovsplay]'); assert.ok(await p.$('.ovs-pic.play')); await p.click('[data-ovsplay]'); assert.equal(await p.$('.ovs-pic.play'), null); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => posts.length), before); ok('GOAL size, ▶ in the picture writes nothing');
  // lists of choices
  await p.click('[data-ovsrare]'); await pick(p, 'notice'); await p.click('.ovs-ck button:nth-child(2)'); c = await save(p); assert.deepEqual(c.pieces.notice.kinds, ['inj', 'rec', 'con']);
  await tab(p, 'see'); await p.click('.ovs-gn[data-ovsopen="flow"]'); await p.click('[data-ovkcast="ring"]'); c = await save(p); assert.match(c.ui.cast, /ring/); await tab(p, 'place'); ok('알릴 소식, 중계 그래픽');
  // 처음 값으로: pieces, times, places; a card outside the match keeps its on/off and what is worn stays
  const startReset = await p.evaluate(() => posts.length);
  await p.evaluate(() => { worn.ovset = 'ovset.arcade'; }); await p.click('[data-ovsfirst]'); c = await save(p); assert.ok(c.pieces.board.on && !c.pieces.pp.on && !('place7' in c.pieces.scorer) && !('kinds' in c.pieces.notice) && !('hold' in c.pieces.mcard) && c.pieces.mcard.on); assert.doesNotMatch(c.ui.cast, /ring/);
  assert.equal(await p.evaluate(() => worn.ovset), 'ovset.arcade'); assert.deepStrictEqual(await p.evaluate(i => posts.slice(i).filter(x => x.resetPlace || x.resetSize),startReset), []); await p.click('[data-ovsundo]'); c = await save(p); assert.deepEqual(c.pieces.notice.kinds, ['inj', 'rec', 'con']); assert.match(c.ui.cast, /ring/); ok('처음 값으로, and back');
  await p.click('[data-ovkall="off"]'); c = await save(p); assert.ok(!c.pieces.board.on && !c.pieces.goal.on); assert.match(await txt(p, '[data-ovkall]'), /다시 켜기/); await p.click('[data-ovsundo]'); c = await save(p); assert.ok(c.pieces.board.on && c.pieces.goal.on); ok('전부 끄기, and back');
  // see-v1: one value for each piece, beside its place and size; never written into the settings file
  const see = k => p.$$eval('.ovs-r [data-ovksee].on', a => a.map(e => e.getAttribute('data-v')).join()), dim = v => p.click('.ovs-r [data-ovksee][data-v="' + v + '"]'), A = () => p.evaluate(() => Object.assign({}, alphas));
  await pick(p, 'board'); assert.equal(await see(), '100'); await dim(60); c = await save(p); assert.deepEqual(await A(), { board: .6 }); assert.ok(!('setAlpha' in c) && !('alphas' in c)); assert.equal(await see(), '60'); assert.match(await p.$eval('.ovs-p.p-board', e => e.getAttribute('style')), /--see:0\.6/);
  await pick(p, 'notice'); await dim(80); await save(p); assert.equal(Object.keys(await A()).filter(k => /^push-/.test(k)).length, 5); await pick(p, 'mcard'); assert.equal(await see(), '80'); assert.match(await txt(p, '.ovs-r'), /함께 바뀌어요/);
  await pick(p, 'cast'); await dim(40); await save(p); assert.equal((await A()).cast, .4); await pick(p, 'mo'); await dim(80); await save(p); assert.equal((await A()).mocup, .8); await p.click('[data-ovsundo]'); await save(p); assert.equal((await A()).mocup, undefined); assert.equal((await A()).cast, .4);
  await p.click('[data-ovsfirst]'); await save(p); assert.deepEqual(await A(), {}); await p.click('[data-ovsundo]'); await save(p); assert.equal((await A()).board, .6); assert.equal((await A())['push-c'], .8);
  await pick(p, 'pp'); if (await p.$eval('.ovs-c [data-ovkm="pp"]', e => e.getAttribute('aria-pressed') !== 'true')) await p.click('.ovs-c [data-ovkm="pp"]'); await save(p); assert.doesNotMatch(await txt(p, '.ovs-r'), /바탕 진하기/);
  await pick(p, 'on'); assert.match(await txt(p, '.ovs-r'), /투명도/); assert.equal(await p.$('.ovs-r [data-ovksee]'), null); ok('투명도: every piece, notices together, back and 처음 값으로');
  // leaving: shop, settings, Esc
  await tab(p, 'look'); await p.click('[data-ovslook="goal"]'); await p.click('[data-ovsbuy="ovgoal.neon"]'); assert.equal(await p.$('.ovs'), null); assert.deepEqual(await p.evaluate(() => opened), ['ovgoal.neon']); await p.evaluate(() => YG.mods.ovck.toggleMc(null, 'on')); await p.click('[data-ovsset]'); assert.equal(await p.evaluate(() => opened[1]), 'set:match');
  await p.evaluate(() => YG.mods.ovck.toggleMc(document.getElementById('b'))); await p.keyboard.press('Escape'); assert.equal(await p.$('.ovs'), null); assert.equal(await p.evaluate(() => document.activeElement.id), 'b'); ok('shop item, settings page, Esc gives the focus back'); await p.context().close();
  // FM off: only the chat can be changed, said once
  p = await open(1280, 720, true); assert.ok(await p.$eval('.ovs-c [data-ovkm="board"]', e => e.disabled)); assert.ok(!await p.$eval('.ovs-c [data-ovkm="on"]', e => e.disabled)); assert.match(await txt(p, '.ovs-msg'), /FM이 켜지면/); await p.click('.ovs-c [data-ovkm="on"]'); assert.equal(await p.evaluate(() => YG.ovck.is('on')), false); ok('without FM: the chat only'); await p.context().close();
  await amounts();
  // slow-v1: off at first, one press on, one press off, and 처음 값으로 takes it out
  p = await open(1366, 768, false, 'see'); await p.click('.ovs-gn[data-ovsopen="shot"]'); const slow = '.ovs-in[data-ovsput="ui.castslow"]', lit = () => p.$eval(slow, e => e.getAttribute('aria-checked'));
  assert.equal(await lit(), 'false'); await p.click(slow); c = await save(p); assert.equal(c.ui.castslow, '1'); assert.equal(await lit(), 'true'); await p.click(slow); c = await save(p); assert.equal(c.ui.castslow, ''); await p.click(slow); await tab(p, 'place'); await p.click('[data-ovsfirst]'); c = await save(p); assert.equal(c.ui.castslow, ''); ok('잠깐 느리게');
  if (pics) { await tab(p, 'see'); await p.click('.ovs-gn[data-ovsopen="shot"]'); await p.click(slow); await p.$eval(slow, e => e.scrollIntoView()); await p.waitForTimeout(400); await p.screenshot({ path: path.join(pics, 'slow.png') }); }
  // sizes: nothing spills or is cut, every piece
  for (const [w, h] of [[900, 700], [1024, 700], [1280, 720], [1366, 768], [1920, 1080], [2560, 1300]]) { p = await open(w, h); await p.click('[data-ovsrare]');
    for (const k of ['on', 'board', 'cap', 'scorer', 'goal', 'info', 'pp', 'cast', 'mo', 'subcard', 'pktrack', 'mcard', 'notice', 'recap']) { await pick(p, k); const bad = await p.evaluate(() => { const W = document.querySelector('.ovs-w').getBoundingClientRect(); return [...document.querySelectorAll('.ovs button,.ovs h3,.ovs h4,.ovs p')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W.right + 1 || r.left < W.left - 1 || e.scrollWidth > e.clientWidth + 2 && !/ovs-(cn|t)\b/.test(e.className)); }).map(e => e.className + ':' + e.textContent.slice(0, 24)); }); assert.deepEqual(bad, [], w + ' ' + k); }
    for (const at of ['', 'goal', 'shot', 'flow', 'board', 'chat', 'season', 'set', 'lgoal', 'mo', 'on', 'part']) {
      if (/^(set|lgoal|mo|on|part)$/.test(at)) { await tab(p, 'look'); await p.click('[data-ovslook="' + at.replace('lgoal', 'goal') + '"]'); } else { await tab(p, 'see'); if (at) await p.click('.ovs-gn[data-ovsopen="' + at + '"]'); }
      const bad = await p.evaluate(() => { const W = document.querySelector('.ovs-w').getBoundingClientRect(); return [...document.querySelectorAll('.ovs button,.ovs h3,.ovs h4,.ovs p,.ovs-ic,.ovs-li')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W.right + 1 || r.left < W.left - 1 || e.scrollWidth > e.clientWidth + 2 && !/ovs-(cn|t|pv|gn)\b/.test(e.className)); }).map(e => e.className + ':' + e.textContent.slice(0, 24)); }); assert.deepEqual(bad, [], w + ' page ' + at); }
    if (pics) await p.screenshot({ path: path.join(pics, 'studio-' + w + '.png') }); await p.context().close(); }
  ok('fits at six sizes, all fourteen pieces'); assert.deepEqual(errs, []); console.log('PASS ov_studio ' + n + '/' + n);
}, { timeout: 145000 }).catch(e => { console.log('FAIL ' + (e.stack || e.message)); process.exit(1); });
