// ov-pre-v1 / ov-pre-ask-v1: 적게 · 보통 · 많이 set every match piece at once, hand-made settings come back with one press,
// and a brand-new install is asked once over FM. usage: node dev/checks/cases/ov_pre_test.js [live dir] [picture dir]
const fs = require('fs'), path = require('path'), assert = require('assert');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live'), pics = process.argv[3];
const { chromium } = require('playwright');
const src = n => fs.readFileSync(path.join(live, n), 'utf8'), app = src('app.js');
const bridge = app.slice(app.indexOf('var OVCK_W ='), app.indexOf('// end ovck bridge'));
let n = 0; const ok = name => console.log('ok ' + (++n) + ' ' + name);
const on = p => Object.fromEntries('board cap scorer goal'.split(' ').map(k => [k, { on: true }]));
async function open(b, o) {
  const p = await b.newPage({ viewport: { width: o.w || 1400, height: 900 }, deviceScaleFactor: pics ? 2 : 1 });
  p.setDefaultTimeout(6000); p.on('pageerror', e => console.log('page: ' + e.message));
  const S = { cfg: o.cfg || { on: true, pieces: on() }, v: 1, posts: 0, down: false }, tag = () => S.v.toString(16).padStart(64, '0');
  await p.route('http://ov.test/**', async r => {
    if (!r.request().url().includes('/api/')) return r.fulfill({ contentType: 'text/html', body: '<!doctype html><html' + (o.ov ? ' class="overlay"' : '') + '><body style="margin:0;background:#2c7040;font-family:Pretendard,sans-serif"></body></html>' });
    if (S.down) return r.abort();
    if (r.request().method() === 'POST') { const c = JSON.parse(r.request().postData()); S.posts++; ['baseCfgTag', 'resetPlace', 'resetSize'].forEach(k => delete c[k]); S.cfg = c; S.v++; }
    return r.fulfill({ json: { ok: true, cfg: S.cfg, cfgTag: tag(), moved: o.moved || [], sizes: { goal: 1.2 }, txt: '' } });
  });
  await p.goto('http://ov.test/' + (o.ov ? '?overlay=1&ck=1' : ''));
  await p.evaluate(ls => { for (const k in ls) localStorage.setItem(k, ls[k]); }, Object.assign({ 'yagobi.ovOne.v1': '1', 'yagobi.ovOne.info2': '1', 'yagobi.ovOne.board3': '1', 'yagobi.overlay': '{"on":true}' }, o.ls));
  await p.addScriptTag({ content: 'window.YG={mods:{},state:{data:{}}};window.sent=[];window.chrome={webview:{}};' +
    'var state={data:{}},isOverlay=' + !!o.ov + ';function loadJson(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}function saveJson(k,v){localStorage.setItem(k,JSON.stringify(v))}' +
    'function ovCfg(){return loadJson("yagobi.overlay",{})}function ovSet(k,v){var c=ovCfg();c[k]=v;saveJson("yagobi.overlay",c)}function overlayHostTick(){}function hostMessage(){}function ovLook(){return ""}function ovChatLines(fc){return +fc.ovn>=3?+fc.ovn:24}function $(i){return document.getElementById(i)}function esc(s){return String(s)}\n' + bridge });
  await p.waitForFunction(() => YG.ovck);
  await p.evaluate(() => { YG.ovck.is = k => k === 'on' ? loadJson('yagobi.overlay', {}).on === true : true; YG.ovck.set = (k, v) => ovSet(k, v); YG.ovRedraw = () => YG.mods.ovck.ovTick(true, m => sent.push(m)); });
  await p.addScriptTag({ content: src('mod-ovck.js') });
  await p.evaluate(src => { YG.loadMod = (name, done) => { if (src[name] && !YG.mods[name]) (0, eval)(src[name]); if (src[name] && done) done(); }; }, { ovstudio: src('mod-ovstudio.js') });
  p.S = S; p.ls = k => p.evaluate(k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return localStorage.getItem(k); } }, k);
  p.say = () => p.evaluate(() => (document.querySelector('.ovs-am.on strong') || { childNodes: [{}] }).childNodes[0].textContent || '');
  p.pick = async id => { const was = S.posts; await p.click('[data-ovkpre="' + id + '"]'); while (S.posts === was) await p.waitForTimeout(20); await p.waitForFunction(() => /저장했어요/.test(document.body.textContent)); };
  p.snap = async name => { if (pics) await (await p.$(o.ov ? '#ovRoot' : '.ovs-w')).screenshot({ path: path.join(pics, name + '.png') }); };
  return p;
}
(async () => {
  const b = await chromium.launch();
  const settings = async () => {
    const hand = { on: true, pieces: Object.assign(on(), { scorer: { on: false }, mcard: { on: true, hold: 33 } }), goallook: 'a' };
    const p = await open(b, { cfg: hand, ls: { 'yagobi.coach': '{"tone":"calm"}' }, moved: ['goal'] });
    await p.evaluate(() => YG.mods.ovck.toggleMc()); await p.waitForSelector('[data-ovkpre="lite"]:enabled');
    assert.equal(await p.say(), ''); await p.snap('set-first'); assert.equal(await p.evaluate(() => localStorage.getItem('yagobi.stage.goal')), 'moved');
    await p.pick('lite'); assert.equal(await p.say(), '적게'); await p.snap('set-lite');
    assert.equal(p.S.cfg.pieces.board.rot, 12); assert.equal((await p.ls('yagobi.overlay')).on, false); assert.deepEqual(await p.ls('yagobi.coach'), { tone: 'calm', freq: 'goal' });
    assert.equal((await p.ls('yagobi.ovtime')).board, 12); assert.equal((await p.ls('yagobi.ovpre.mine')).scorer, false);
    await p.pick('rich'); assert.equal(await p.say(), '많이'); const c = p.S.cfg.pieces;
    assert.ok(c.subcard.on && c.pktrack.on && c.pp.on && !c.info.on && c.board.rot === 5); assert.equal((await p.ls('yagobi.overlay')).on, true); assert.equal((await p.ls('yagobi.fanchat')).pp, false);
    await p.pick('std'); assert.equal(await p.say(), '보통'); assert.ok(!('rot' in p.S.cfg.pieces.board) && !p.S.cfg.pieces.subcard.on && !p.S.cfg.pieces.pp.on);
    ok('three buttons: pieces, turn, chat, 비서, record board; the lit one is what is really set');
    // hand-made: kept, and back with one press; untouched things stay
    await p.click('.ovs-gn[data-ovsopen="goal"]'); await p.click('[data-ovkm="scorer"]'); await p.waitForFunction(() => /저장했어요/.test(document.body.textContent)); await p.waitForTimeout(600);
    await p.click('.ovs-hd [data-ovsopen=""]'); assert.equal(await p.say(), '보통'); assert.match(await p.textContent('.ovs-am.on'), /하나 바꿈/); assert.equal((await p.ls('yagobi.ovpre.mine')).scorer, false);
    await p.pick('rich'); assert.equal((await p.ls('yagobi.ovpre.mine')).scorer, false); assert.equal(p.S.cfg.pieces.scorer.on, true); await p.snap('set-rich-mine');
    await p.pick('mine'); assert.equal(p.S.cfg.pieces.scorer.on, false); assert.equal(p.S.cfg.pieces.subcard.on, false); assert.equal(await p.say(), '');
    assert.deepEqual(p.S.cfg.pieces.mcard, { on: true, hold: 33 }); assert.equal(p.S.cfg.goallook, 'a');
    ok('쓰던 설정 comes back; cards outside the match and the style untouched');
    await p.click('[data-ovstab="place"]'); await p.click('.ovs-cn[data-ovssel="board"]'); if (!await p.$('[data-ovkdg]')) await p.click('[data-ovkpc="board"][data-v="web"]'); await p.click('[data-ovkdg="off"]'); assert.equal(await p.evaluate(() => localStorage.getItem('yagobi.stage.dodge')), 'off'); await p.snap('set-place');
    await p.click('[data-ovkdg="on"]'); assert.equal(await p.ls('yagobi.stage.dodge'), null);
    ok('겹칠 때: 비키기 / 그대로');
  };
  const small = async () => {
    const p = await open(b, { w: 900 }); await p.evaluate(() => YG.mods.ovck.toggleMc()); await p.waitForSelector('[data-ovkpre="lite"]:enabled'); await p.snap('set-narrow');
    const cut = await p.evaluate(() => [].filter.call(document.querySelectorAll('.ovs-h button,.ovs-h h2,.ovs-seg button'), e => e.scrollWidth > e.clientWidth + 1).map(e => e.className + e.textContent)); assert.deepEqual(cut, []);
    ok('narrow window: nothing cut');
  };
  const ask = async () => {
    const p = await open(b, { ov: true, ls: { 'yagobi.ovpre.ask': '1' } }), tick = () => p.evaluate(() => YG.ovRedraw());
    p.S.down = true; await tick(); await p.waitForTimeout(150); await tick(); assert.equal(await p.$('.ovk-ask'), null);   // FM not answering: not asked yet
    p.S.down = false; await p.evaluate(() => { const t = Date.now.bind(Date); let o = 6000; Date.now = () => t() + o; window.skip = ms => o += ms; });
    await tick(); await p.waitForTimeout(200); await tick(); await p.waitForSelector('.ovk-ask'); await p.snap('ask');
    assert.ok(await p.evaluate(() => /^ov:hot:\d/.test(sent.filter(m => /^ov:hot:/.test(m)).pop())), 'takes the mouse');
    assert.ok(await p.evaluate(() => { const r = document.querySelector('.ovk-ask').getBoundingClientRect(), m = /ov:show:(\d+)x(\d+)/.exec(sent.filter(m => /^ov:show/.test(m)).pop()); return +m[1] >= r.width && +m[2] >= r.height; }));
    await p.click('[data-ovkask="lite"]'); for (let i = 0; i < 60 && !p.S.posts; i++) await p.waitForTimeout(20);
    assert.equal(p.S.cfg.pieces.board.rot, 12); await tick(); assert.equal(await p.$('.ovk-ask'), null); assert.equal(await p.ls('yagobi.ovpre.ask'), null);
    const q = await open(b, { ov: true, ls: { 'yagobi.ovpre.ask': '1' } });
    await q.evaluate(() => YG.ovRedraw()); await q.waitForTimeout(200); await q.evaluate(() => YG.ovRedraw()); await q.waitForSelector('.ovk-ask');
    await q.evaluate(() => { const t = Date.now.bind(Date); Date.now = () => t() + 61000; YG.ovRedraw(); }); assert.equal(await q.$('.ovk-ask'), null); assert.equal(q.S.posts, 0); assert.equal(await q.ls('yagobi.ovpre.ask'), null);
    const z = await open(b, { ov: true }); await z.evaluate(() => YG.ovRedraw()); await z.waitForTimeout(150); await z.evaluate(() => YG.ovRedraw()); assert.equal(await z.$('.ovk-ask'), null);
    assert.ok(app.includes("if(probe7)probe7.ask=true;else localStorage.setItem('yagobi.ovpre.ask','1');") && app.includes("else if(probe7?.ask)localStorage.setItem('yagobi.ovpre.ask','1');"));   // a new install is not asked twice (round 9)
    ok('asked once, new installs only; no answer in a minute changes nothing');
  };
  await Promise.all([settings(), small(), ask()]);
  await b.close(); console.log('PASS ov_pre ' + n + '/5');
})().catch(e => { console.error('FAIL', e.stack.split('\n').slice(0, 4).join('\n')); process.exit(1); });
