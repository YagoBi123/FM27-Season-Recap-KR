// laliga-cast-v1: when the broadcast graphics that need the page's figures are asked for. usage: node cast_test.js [live dir] [port]
// The real app.js runs against the mock server; the module is handed one read after another and every post to /api/cast is caught.
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
const LIVE = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live')), PORT = +process.argv[3] || 27431, RUN = fs.mkdtempSync(os.tmpdir() + '/ca-');
const BASEF = path.resolve(__dirname, '../../livetest/live_desk8_bfd.json'), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
// The settings window alone, as ov_time_test.js opens it.
const PAGE = `<!doctype html><html><body><button id="b" style="position:fixed;right:10px;top:4px">o</button><script>
window.chrome={webview:{postMessage(){}}};window.posts=[];
let cfg={on:true,goallook:'h',lookv:1,pieces:{board:{on:true,web:true},cap:{on:true,where:'board'},scorer:{on:true,web:true},pp:{on:true},goal:{on:true,hold:7},info:{on:false}},ui:{quick:true}};
window.fetch=(u,o)=>{if(o&&o.method==='POST'){const b=JSON.parse(o.body);posts.push(b);cfg=JSON.parse(o.body);if('testGoal' in cfg)window.tgUp=cfg.testGoal;delete cfg.testGoal;delete cfg.setSize;delete cfg.resetSize;delete cfg.resetPlace;return Promise.resolve({ok:true,json:()=>Promise.resolve({ok:true,moved:[]})});}
  return Promise.resolve({ok:true,json:()=>Promise.resolve(Object.assign({moved:[],sizes:{goal:1.2},testGoal:!!window.tgUp},JSON.parse(JSON.stringify(cfg))))});};
const web={on:true};window.YG={mods:{},ovck:{rows:['on'],lines:()=>8,is:k=>!!web[k],set:(k,v)=>{web[k]=v},count:()=>1,allOff(){},back(){},flash(){},cur:()=>'m',opt(){},reset(){},moveAll(){},prev:()=>null,settings(){}}};
</script></body></html>`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle', t0: 0, speed: 1, patch: {} }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: BASEF }) });
  process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } }); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript("localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');");
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.loadMod, null, { timeout: 20000 });
  // app.js hands its helpers over with the first read of a live match; then the mock server goes quiet again.
  await pg.evaluate(async () => { await new Promise(r => YG.loadMod('bcast', r)); const M = YG.mods.bcast; window.__tick = M.tick; M.tick = (d, x) => { window.__X = window.__X || x; }; });
  fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 20, patch: {} }));
  await pg.waitForFunction(() => window.__X, null, { timeout: 25000 }).catch(() => { });
  const rows = await pg.evaluate(async () => {
    const M = YG.mods.bcast, T = M._t, R = [], ok = (n, c, m) => R.push([n, !!c, m == null ? '' : JSON.stringify(m)]);
    // --- pure rules ---
    const v = a => a.map((x, i) => ({ t: (i + 1) * 3, v: x }));
    ok('flip: theirs, then ours', JSON.stringify(T.flip(v([0, -1, -2, -3, -3, -1, 1, 2.5]))) === '{"to":1,"at":6}', T.flip(v([0, -1, -2, -3, -3, -1, 1, 2.5])));
    ok('flip: ours, then theirs', T.flip(v([0, 2, 3, 2, 1, -1, -3])).to === -1); ok('flip: one step is not a flip', !T.flip(v([0, -2, -2, -2, -2, -1, 3])));
    ok('flip: never theirs', !T.flip(v([0, 1, 1, 2, 2, 3, 3]))); ok('flip: too early', !T.flip(v([-2, -2, -2, 2, 3]))); ok('flip: an old one', !T.flip(v([-2, -2, -2, 1, 1, 1, 1, 1, 1, 2, 3])));
    const pts = [{ t: 3, hh: 1, ah: 0, hx: 0.1, ax: 0 }, { t: 12, hh: 2, ah: 1, hx: 0.3, ax: 0.1 }, { t: 20, hh: 2, ah: 5, hx: 0.3, ax: 0.9 }], S = T.sway(pts, true, 21);
    ok('sway: twelve minutes, both ways round', S.length === 7 && S[6].v < -3 && T.sway(pts, false, 21)[6].v === -S[6].v, S);
    const tab = (a, b, c, d, l) => [{ team: '우리', mine: true, points: a, left: l }, { team: '나', points: b, left: l }, { team: '다', points: c, left: l }, { team: '라', points: d, left: l }];
    const P = (t, us, them, o) => T.point(Object.assign({ rows: t, opp: '라', us, them, up: 0, down: 0, upper: false }, o));
    ok('point: draw enough', P(tab(80, 77, 60, 50, 1), 1, 1).sub === '이대로 끝나면 우승 확정', P(tab(80, 77, 60, 50, 1), 1, 1));
    ok('point: a goal needed', P(tab(80, 79, 60, 50, 1), 1, 1).sub === '한 골 더 넣으면 우승 확정', P(tab(80, 79, 60, 50, 1), 1, 1));
    ok('point: settled before', P(tab(90, 70, 60, 50, 1), 0, 0) === null); ok('point: open season', P(tab(80, 79, 78, 77, 5), 2, 0) === null);
    ok('point: promotion', P(tab(80, 90, 77, 50, 1), 1, 1, { up: 2, upper: true }).title === '승격 포인트'); ok('point: no word for Europe', P(tab(80, 90, 77, 50, 1), 1, 1, { up: 2 }) === null);
    ok('point: staying up', P(tab(30, 90, 77, 27, 1), 1, 1, { down: 1 }).title === '잔류 포인트'); ok('point: going down', P(tab(30, 90, 77, 32, 1).map((r, i) => i === 3 ? { team: '마', points: 32, left: 0 } : r).concat({ team: '라', points: 60, left: 1 }), 0, 1, { down: 1 }).bad === 1);
    ok('point: missing figure', P(tab(80, null, 60, 50, 1), 1, 0) === null);
    ok('colours: FM first, then the crest, never two alike', JSON.stringify([T.inks({}, { hcol: '#b82222' }, { ink: () => '#1a49b8' }), T.inks({}, { hcol: '#b82222', acol: '#b01c20' }, {}), T.inks({}, {}, {})]) === '[{"us":"#b82222","them":"#1a49b8"},{"us":"#b82222","them":"#aab4c6"},{"us":"","them":""}]');
    const Q = T.race([3, 3, 1, 3, 3], [{ season: 'a', pts: [3, 0, 0, 1, 3, 3] }, { season: 'b', pts: [3, 3, 3, 1, 3, 0] }, { season: 'c', pts: [3] }], 'a');
    ok('race: this year, last year, the best', Q.n === 5 && Q.d === 6 && Q.rows.map(r => r.v).join() === '13,7,13', Q); ok('race: last year unknown', T.race([3, 3, 3, 3, 3], [], 'a') === null);
    ok('duel: only what both have', T.compare({ goals: 9, assists: 2, attrs: { Pace: 15, Strength: 9 } }, { goals: 1, attrs: { Pace: 12, Strength: 14 } }, 'F').map(r => r.b + r.on).join() === '시즌 골1,스피드1,몸싸움2');
    ok('duel: clubs', T.clubs({ pos: 3, points: 60, gf: 40, ga: 30, form: 'WWDWL' }, { pos: 8, points: 50, gf: 45, ga: 30, form: 'WLLLL' }).map(r => r.on).join() === '1,1,2,0,1');
    ok('josa', T.josa('스완', '이', '가') === '스완이' && T.josa('메시', '이', '가') === '메시가');

    // --- whole matches through app.js: castTick makes X from the first read of a live match ---
    const base = JSON.parse(JSON.stringify(YG.state.data)), OPP = base.table[6].team, DAY = '2029-04-28', real = Date.now, sleep = ms => new Promise(r => setTimeout(r, ms));
    const F = window.fetch; let got = [], on = 'dir,ring,path,xi,flow,tower,race,duel,point,tag,tail', n = 1, last = ['', []], off = 0; Date.now = () => real() + off;
    window.fetch = (u, o) => { if (String(u) !== '/api/cast') return F(u, o); const j = JSON.parse(o.body); if (j.show) { got.push(j.show); n++; last = [j.show.kind, []]; } if (j.rat) { got.rat = j.rat; got.app = j.app; } return Promise.resolve(new Response(JSON.stringify({ ok: true, on, n, kind: last[0], w: last[1] }))); };
    const X = window.__X && Object.assign({}, window.__X), tick = window.__tick;
    const men = t => Array.from({ length: 11 }, (_, i) => ({ name: t ? (base.squad[i] || {}).name : '상대 ' + i, no: i + 1 }));
    const mk = (min, us, them, more) => Object.assign(JSON.parse(JSON.stringify(base)), { gameDate: DAY, liveMatch: { match: Object.assign({ live: true, date: DAY, home: base.club, away: OPP, comp: base.division, gcRun: 'r' + (mk.run || 0), hs: us, as: them, time: min + ':10', period: min > 45 ? 'SecondHalf' : 'FirstHalf', hMen: men(1), aMen: men(0), hcol: '#aa2222', acol: '#2244aa' }, more) } });
    ok('app.js hands over its helpers', !!X); if (!X) return R;
    const say = [], chat = []; X.say = t => t && say.push(t); X.chat = L => chat.push(L[0]); let L = { pts: [], ev: [] }; X.mem = () => L;
    const step = async (d, wait) => { off += wait || 3000; tick(d, X); await sleep(25); }, kinds = () => got.map(g => g.kind).join(), clear = () => { got = []; say.length = 0; chat.length = 0; mk.run = (mk.run || 0) + 1; M._s.at = 0; };
    clear(); await step(mk(0, 0, 0)); await step(mk(0, 0, 0)); await sleep(300); await step(mk(0, 0, 0));
    ok('duel before kick-off, once', kinds() === 'duel' && got[0].rows.length >= 3, got[0] && Object.assign({}, got[0], { img: Object.keys(got[0].img || {}) })); ok('duel: the 비서 and the chat go on with it', say.length === 1 && chat.length === 1, [say, chat]); ok('ratings sent once', got.rat ? Object.keys(got.rat).length > 0 : true, got.rat);
    { clear(); const none = { hMen: [], aMen: [] }, d = mk(0, 0, 0, none); await step(d); await step(d); await sleep(300); ok('duel: the two clubs before FM names the line-ups', kinds() === 'duel' && got[0].at === 0 && /\|r\d+$/.test(got[0].key), got[0] && got[0].key);
      clear(); const e = mk(0, 0, 0, none); e.scouted = [{ name: '상대 3', club: OPP, pos: 'DC', apps: 9 }]; await step(e); await step(e); await sleep(60); ok('duel: waits for the men while one of theirs is known', !got.length, kinds()); await step(e, 9000); await sleep(300); ok('duel: but not for ever', kinds() === 'duel', kinds()); }
    { clear(); const d = mk(0, 0, 0), sq = d.squad, H = d.liveMatch.match.hMen; const late = sq.slice(11).find(p => p.name && !H.some(h => h.name === p.name)); late.rating = 7.31; late.apps = 9; const no = H[2].name; sq.find(p => p.name === no).rating = 0; sq.find(p => p.name === no).apps = 0; await step(d); const was = got.rat, app = got.app; H[1] = { name: late.name, no: 77 }; await step(d); await step(d); ok('ratings: a man who came into the eleven late', !(late.name in was) && got.rat[late.name] === 7.31, [was, got.rat]); ok('ratings: no average = how many matches', app && app[no] === 0 && !(no in was), app); }
    clear(); L = { pts: [{ t: 2, hh: 0, ah: 1, hx: 0, ax: .1, hf: 1 }, { t: 6, hh: 0, ah: 3, hx: 0, ax: .3, hf: 1 }, { t: 9, hh: 0, ah: 4, hx: 0, ax: .4, hf: 1 }, { t: 15, hh: 0, ah: 5, hx: 0, ax: .5, hf: 1 }, { t: 21, hh: 3, ah: 5, hx: .5, ax: .5, hf: 1 }, { t: 24, hh: 5, ah: 5, hx: .8, ax: .5, hf: 1 }, { t: 27, hh: 7, ah: 5, hx: 1.2, ax: .5, hf: 1 }], ev: [] };
    await step(mk(20, 0, 0)); await step(mk(22, 0, 0)); await step(mk(24, 0, 0)); await step(mk(27, 0, 0)); await step(mk(28, 0, 0)); await step(mk(30, 0, 0));
    ok('flip once', got.filter(g => g.kind === 'flow').length === 1, got.filter(g => g.kind === 'flow')); ok('flip: the reason in words', say.some(s => /흐름이 우리 쪽/.test(s)), say);
    got = []; say.length = 0; await step(mk(45, 0, 0, { period: 'HalfTime' })); await step(mk(45, 0, 0, { period: 'HalfTime' })); await step(mk(45, 0, 0, { period: 'HalfTime' }));
    ok('nothing over the half-time page', !got.length && !say.length, [kinds(), say]);
    got = []; say.length = 0; await step(mk(60, 0, 1)); await step(mk(60, 0, 1), 9000); await step(mk(62, 1, 1)); ok('tower waits eight seconds', !/tower/.test(kinds()), kinds());
    await step(mk(63, 2, 1), 9000); await step(mk(63, 2, 1), 9000); await step(mk(63, 2, 1), 9000); await step(mk(63, 2, 1)); await sleep(900); const tw = got.filter(g => g.kind === 'tower');
    ok('tower: once, us and the two next to us', tw.length === 1 && tw[0].rows.length === 3 && tw[0].rows.filter(r => r.on === 1 && /점$/.test(r.c) && r.w === 2).length === 1 && tw[0].rows.map(r => r.v).sort().join() === '0,1,2', tw); { const I = tw[0] && tw[0].img || {}, U = await window.__X.lig(base), N = async (n, nation) => (await window.__X.lig(Object.assign({}, base, { division: n, nation: nation, hasLeagueLogo: false }))); ok('tower: the crests of the three and the name of the league', !!I[tw[0].rows.findIndex(r => r.on === 1)] && tw[0].tag === U.name && !!U.name, [Object.keys(I), tw[0].tag, tw[0].lg]);
      const E = await N('프리미어리그', '잉글랜드'), K = await N('K리그 1', '대한민국'); ok('league: the look and our emblem of one of the four', E.id === 'epl' && E.name === '프리미어리그' && E.img && E.img.length > 800, [E.id, E.name, (E.img || '').length]); ok('league: any other keeps the look of the user', K.id === '' && K.name === 'K리그 1' && !K.img, K); } ok('tower: how to score, in words', say.length === 1 && /위/.test(say[0]), say);
    on = 'dir'; await step(mk(5, 0, 0)); await step(mk(5, 0, 0)); clear(); await step(mk(0, 0, 0)); await step(mk(0, 0, 0)); await sleep(200); ok('switched off: nothing is sent', !got.length, kinds());
    on = 'none'; await step(mk(5, 0, 0)); await step(mk(5, 0, 0)); got = []; await step(mk(45, 0, 0, { period: 'HalfTime' })); ok('all off: nothing is sent', !got.length); on = 'xi,path,ring'; clear();
    M._s.at = 0; await step(mk(5, 0, 0)); await step(mk(6, 0, 0)); n++; last = ['path', ['스완', '9', '4']]; await step(mk(7, 1, 0)); ok('FM drew the way of the goal: the 비서 names the man', /^스완이 시작한 공이 골이 됐어요\./.test(say[0]) && !/\d/.test(say[0]) && chat.length === 1, [say, chat]);
    ok('castUp: what was shown, for the 비서 and the 정보판', YG.castUp('path') && YG.castUp('path').w[0] === '스완' && Math.abs(YG.castUp('path').at - Date.now()) < 60000 && YG.castUp('over') === null, YG.castUp('path'));
    for (const [kind, w, words, talk] of [['over', ['Marković', 'Yalcouyé', '4'], null, 1], ['more', ['왼쪽', ''], /^왼쪽이 비었어요/, 1], ['more', ['오른쪽', 'ball'], /^오른쪽에 우리 선수가/, 1], ['count', ['6'], null, 1], ['turn', ['4-2-3-1', '3-4-3'], null, 1], ['after', ['1', '4'], /효과가 있어요/, 0], ['after', ['4', '1'], /한 번 더/, 0], ['after', ['', ''], null, 0], ['tail', ['A', '35', 'B'], null, 1], ['offside', ['A', ''], null, 1], ['offside', ['9번 B', 'foe'], null, 1], ['bat', ['A', '4', 'goal'], null, 1], ['miss', ['A'], null, 1], ['clutch', ['A', '1', '3'], null, 1], ['pull', ['A', 'B', '3'], null, 1], ['cross', ['7', '오른쪽'], null, 1], ['cross', ['6', ''], null, 0], ['wall', ['A', '3', ''], null, 1], ['score', ['A', '2', '1'], null, 1], ['again', [''], null, 0], ['free', ['25', '4'], null, 0], ['xi', ['4-2-3-1', 'A'], null, 0]]) {
      clear(); on = 'over'; M._s.off = 0; M._s.at = 0; await step(mk(5, 0, 0)); say.length = chat.length = 0; n++; last = [kind, w]; await step(mk(7, 0, 0)); ok('told: ' + kind + ' ' + w, (words ? words.test(say[0] || '') : !say.length) && chat.length === talk, [say, chat]); }
    { const w = [], was = window.fetch; window.fetch = (u, o) => { if (String(u) === '/api/cast' && JSON.parse(o.body).want) w.push(JSON.parse(o.body).want); return was(u, o); };
      YG.castWant('more', 'L'); YG.castWant('more', 'L'); YG.castWant('foe', 9); YG.castWant('mark', '시즌 10호', 'Rui Araki'); await sleep(60); window.fetch = was; const g = YG.mods.bcast._g(); ok('castWant: each wish once, with its match', w.length === 3 && w.every(x => x.m === g.id + '|' + g.run) && w[1].v === '9' && w[2].n === 'Rui Araki', w); }
    clear(); const none = window.fetch; window.fetch = (u, o) => String(u) === '/api/cast' ? (got.push({ kind: 'ask' }), Promise.resolve(new Response('', { status: 404 }))) : F(u, o); for (let i = 0; i < 6; i++) await step(mk(5, 0, 0)); ok('an older plugin is left alone', got.length <= 2, got.length); window.fetch = none;
    // race: last season's log and this season's
    clear(); on = 'race'; M._s.off = 0; M._s.at = 0; const day = i => '2028-1' + (i % 3) + '-' + String(10 + (i / 3 | 0)).padStart(2, '0'); X.history = () => ({ cur: Array.from({ length: 43 }, (_, i) => ({ date: '2028-09-' + String(1 + i % 28).padStart(2, '0'), res: i % 3 ? 'W' : 'L' })), seas: { '2027/28': Array.from({ length: 46 }, (_, i) => ({ date: '2027-09-' + String(1 + i % 28).padStart(2, '0'), res: i % 2 ? 'W' : 'D' })) } });
    await step(mk(93, 2, 0)); await step(mk(94, 2, 0, { period: 'FullTime', done: false })); await step(mk(94, 2, 0, { period: 'FullTime' })); ok('race at the whistle', kinds() === 'race' && got[0].rows.length === 2 && got[0].title === '44경기까지 모은 승점', got);
    // jacob 12-26: the plate stood over the cup when FM handed the trophy over
    clear(); X.left = d => d.table.map(r => ({ mine: r.mine, team: r.team, points: r.mine ? 99 : 50, left: 1 })); await step(mk(93, 2, 0)); await step(mk(94, 2, 0, { period: 'FullTime' })); await step(mk(94, 2, 0, { period: 'FullTime' })); ok('race: never on the day of the title', !kinds(), kinds());
    // the band with the trophy of this competition
    on = 'point'; clear(); M._s.at = 0; let asked = ''; X.picture = u => { asked = u; return Promise.resolve(u ? 'QUJD' : null); }; X.up = () => 1; X.upper = () => false; X.left = d => d.table.map((r, i) => ({ mine: r.mine, team: r.team, points: r.mine ? 80 : i === 3 ? 78 : 40, left: 1 }));
    for (let i = 0; i < 6; i++) await step(mk(75, 1, 0), 9000); await sleep(300); const pt = got.filter(g => g.kind === 'point')[0]; ok('point: with the trophy of the competition', pt && pt.title === '우승 포인트' && pt.img.p === 'QUJD' && pt.img.u === 'QUJD' && asked === '/img/trophy/' + encodeURIComponent(base.division), [got.map(g => [g.kind, g.title]), asked]);
    return R;
  });
  rows.push(['no page errors', !errs.length, errs.slice(0, 3).join(' | ')]);
  for (const w of [1280, 1920]) {
    const q = await b.newPage({ viewport: { width: w, height: 800 } }), ok = (n, c, m) => rows.push([n + ' (' + w + ')', !!c, JSON.stringify(m)]);
    await q.route('http://ck.test/', r => r.fulfill({ contentType: 'text/html', body: PAGE })); await q.goto('http://ck.test/');
    await q.addScriptTag({ content: fs.readFileSync(path.join(LIVE, 'mod-ovck.js'), 'utf8') });
    await q.addStyleTag({ content: fs.readFileSync(path.join(LIVE, 'v6-ovstudio.css'), 'utf8') });
    const mods = Object.fromEntries(['ovstudio', 'goalpick'].map(n => [n, fs.readFileSync(path.join(LIVE, 'mod-' + n + '.js'), 'utf8')]));
    await q.evaluate(src => { YG.loadMod = (n, done) => { if (!src[n]) return; if (!YG.mods[n]) (0, eval)(src[n]); if (done) done(); }; }, mods);
    await q.evaluate(() => YG.mods.ovck.toggleMc(document.getElementById('b'))); await sleep(300); await sleep(200);
    const see = async g => { await q.click('[data-ovstab="see"]'); await q.click('[data-ovsopen="' + g + '"]'); }, each = async f => { const out = []; for (const g of ['goal', 'shot', 'flow', 'season']) { await see(g); out.push(...await q.$$eval('[data-ovkcast]', f)); await q.click('.ovs-hd [data-ovsopen=""]'); } return out; };
    const on = () => each(a => a.filter(x => x.getAttribute('aria-checked') === 'true').map(x => x.dataset.ovkcast)), cast = () => q.evaluate(() => (posts[posts.length - 1] || {}).ui?.cast), tap = async k => { if (/^(all|none)$/.test(k)) { await q.click('[data-ovstab="place"]'); await q.click('.ovs-cn[data-ovssel="cast"]'); } else await see(await q.evaluate(k => YG.mods.ovck.core.castGrp(k), k)); await q.click((/^(all|none)$/.test(k) ? '.ovs-r ' : '') + '[data-ovkcast="' + k + '"]'); await sleep(500); };
    ok('settings: thirty-nine on at first, the scoreboard goal off', (await on()).length === 39 && !(await on()).includes('board') && !(await on()).includes('flow') && !(await q.$('[data-ovkcast="sky"]')), await on());
    await tap('tail'); ok('settings: one off alone', (await cast()).split(',').length === 39 && /,v2$/.test(await cast()) && !/tail/.test(await cast()), await cast()); await tap('board'); ok('settings: the scoreboard goal', /board/.test(await cast()));
    await tap('none'); ok('settings: all off', await cast() === 'none' && !(await on()).length, await cast()); await tap('flow'); ok('settings: one on alone', await cast() === 'flow,v2', await cast()); await tap('none'); await tap('all'); { const old = await q.evaluate(() => ['path,film', 'path,film,v2', 'none'].map(c => (typeof YG.mods.ovck.core === 'function' ? YG.mods.ovck.core() : YG.mods.ovck.core).castOn({ cfg: { ui: { cast: c } } }).length)); ok('settings: a list saved before has the new ones', old.join() === '26,2,0', old); } ok('settings: as at first', (await on()).length === 39);
    const cutOff = await each(a => a.filter(x => x.scrollWidth > x.clientWidth + 1 || parseFloat(getComputedStyle(x).fontSize) < 11).map(x => x.textContent)); ok('settings: nothing cut or tiny', !cutOff.length, cutOff);
    if (process.env.SHOT) await q.screenshot({ path: process.env.SHOT + w + '.png' }); await q.close();
  }
  const bad = rows.filter(r => !r[1]); rows.forEach(r => { if (!r[1] || process.env.V) console.log((r[1] ? 'ok   ' : 'FAIL ') + r[0] + (r[2] ? '  ' + r[2] : '')); });
  console.log((rows.length - bad.length) + '/' + rows.length + ' passed'); await b.close(); srv.kill(); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
