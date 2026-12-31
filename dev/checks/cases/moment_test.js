// moment-v1: when the coin shop's win, title/promotion, MOM and save scenes may play. usage: node moment_test.js [live dir]
// The real app.js runs against the mock server; the page is handed one read after another and every scene it asks FM for is caught.
const main=require('./r13_case.cjs');
const fs=require('node:fs'), rows=[];
main.run(async ({browser:b, dir:RUN, port:PORT}) => {
  fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle', t0: 0, speed: 1, patch: {} }));
  const errs = [];
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } }); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript("localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');");
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.loadMod, null, { timeout: 20000 });
  await pg.evaluate(() => new Promise(r => YG.loadMod('moment', r)));
  const pure = await pg.evaluate(() => {
    const T = YG.mods.moment._t, R = [], ok = (n, c, m) => R.push([n, !!c, m == null ? '' : JSON.stringify(m)]), clean = s => String(s || '').trim();
    const V = o => T.verdict(o);
    ok('over: league FullTime', T.over({ period: 'FullTime' }, true, 90)); ok('over: level cup FullTime waits', !T.over({ period: 'FullTime' }, false, 90, false)); ok('over: settled cup FullTime', T.over({ period: 'FullTime' }, false, 90, true)); ok('over: settled cup, left at 57', !T.over({ period: 'FullTime' }, false, 57, true));
    const C = o => T.settledCup(o); ok('settled: single tie', C({ us: 2, them: 1, leg: 0 }) && !C({ us: 1, them: 1, leg: 0 }) && !C({ us: null, them: 1, leg: 0 })); ok('settled: first leg', C({ us: 1, them: 1, leg: 1 }));
    ok('settled: second leg', C({ us: 1, them: 0, leg: 2, agg: { f: 3, a: 2 } }) && !C({ us: 1, them: 0, leg: 2, agg: { f: 2, a: 2 } }) && !C({ us: 2, them: 0, leg: 2, agg: null }));
    ok('over: left at 57', !T.over({ done: true, period: 'SecondHalf' }, true, 57)); ok('over: done at 93', T.over({ done: true, period: 'SecondHalf' }, true, 93));
    ok('over: extra time running', !T.over({ period: 'ExtraTimeFirstHalf' }, false, 98));
    ok('league win', V({ us: 2, them: 1, league: true, leg: 0 }).win); ok('league draw', V({ us: 1, them: 1, league: true, leg: 0 }).win === false);
    ok('cup level waits', V({ us: 1, them: 1, leg: 0 }) === null); ok('cup level, FM wrote a draw', V({ us: 1, them: 1, leg: 0, drawn: true }).win === false);
    ok('cup win after extra time', V({ us: 2, them: 1, leg: 0, extra: true }).sub === '연장전');
    let v = V({ us: 1, them: 1, leg: 0, pens: { w: 'W', u: 4, t: 3 } }); ok('shoot-out won', v.win && v.sub === '승부차기 4 - 3', v);
    ok('shoot-out lost', V({ us: 1, them: 1, leg: 0, pens: { w: 'L', u: 3, t: 4 } }).win === false); ok('shoot-out score unknown', V({ us: 1, them: 1, leg: 0, pens: { w: 'W' } }).sub === '승부차기');
    ok('first leg won', V({ us: 1, them: 0, leg: 1 }).sub === '1차전'); ok('first leg drawn', V({ us: 0, them: 0, leg: 1 }).win === false);
    v = V({ us: 0, them: 1, leg: 2, agg: { f: 3, a: 2 } }); ok('second leg lost, through', v.win && v.thru && v.sub === '합계 3 - 2', v);
    ok('second leg won, out', V({ us: 1, them: 0, leg: 2, agg: { f: 1, a: 2 } }).win === false); ok('second leg, sum unknown', V({ us: 2, them: 0, leg: 2, agg: null }) === null);
    ok('second leg level waits', V({ us: 1, them: 0, leg: 2, agg: { f: 2, a: 2 } }) === null); ok('second leg, shoot-out', V({ us: 1, them: 0, leg: 2, agg: { f: 2, a: 2 }, pens: { w: 'W', u: 5, t: 4 } }).thru);
    ok('leg read', T.leg({ leg2: true }, '') === 2 && T.leg(null, '준결승 1차전') === 1 && T.leg(null, 'Semi Final 2nd Leg') === 2 && T.leg(null, '3라운드', true) === 1 && T.leg(null, '3라운드') === 0);
    ok('final read', T.isFinal('결승') && T.isFinal('Final') && !T.isFinal('준결승') && !T.isFinal('Semi Final') && !T.isFinal('Quarter-Final') && !T.isFinal('8강') && !T.isFinal('준준결승') && !T.isFinal('결승 토너먼트'));
    const tab = (a, b, c, d, l) => [{ team: '우리', mine: true, points: a, left: l }, { team: '나', points: b, left: l }, { team: '다', points: c, left: l }, { team: '라', points: d, left: l }];
    ok('champion at the whistle', T.clinch(tab(80, 76, 70, 60, 2), 2, '라', 1, 0, false) === 'champion'); ok('level on points is not certain', T.clinch(tab(80, 77, 70, 60, 2), 2, '라', 1, 0, false) === 'up');
    ok('a draw can be enough', T.clinch(tab(80, 74, 60, 50, 2), 0, '라', 1, 1, false) === 'champion'); ok('rival is the opponent', T.clinch(tab(80, 79, 60, 50, 2), 0, '나', 1, 0, false) === 'champion');
    ok('promotion', T.clinch(tab(80, 85, 75, 60, 2), 2, '라', 1, 0, false) === 'up'); ok('nothing certain', T.clinch(tab(70, 72, 71, 70, 5), 2, '라', 1, 0, false) === '');
    ok('missing points', T.clinch(tab(80, null, 70, 60, 2), 2, '라', 1, 0, false) === ''); ok('small table', T.clinch(tab(80, 1, 1, 1, 0).slice(0, 2), 2, '라', 1, 0, true) === '');
    const sq = [{ name: 'Jack Butler', pos: 'GK', keeper: true }, { name: 'Sam Walker', pos: 'GK', keeper: true }, { name: 'Alex Swan', pos: 'ST' }];
    ok('keeper', T.keepers([{ name: 'Sam Walker' }, { name: 'Alex Swan' }], sq, [], clean).join() === 'Sam Walker,Walker'); ok('keeper shares a surname', T.keepers([{ name: 'Sam Walker' }], sq, [{ name: 'Kyle Walker' }], clean).join() === 'Sam Walker');
    ok('keeper replaced', T.keepers([{ name: 'Sam Walker', off: 60 }, { name: 'Jack Butler' }], sq, [], clean)[0] === 'Jack Butler'); ok('keeper unknown', !T.keepers([{ name: 'Alex Swan' }], sq, [], clean).length);
    ok('lowest place', T.lowest(tab(80, 76, 70, 60, 2), '라', 1, 0, false) === 1 && T.lowest(tab(60, 76, 70, 58, 1), '나', 0, 1, false) === 4 && T.lowest(tab(60, 76, 70, 55, 1), '나', 0, 1, false) === 3 && T.lowest(tab(60, null, 70, 55, 1), '나', 0, 1, false) === 0);
    ok('drops', T.drops([{}, { zone: 'playoff' }, {}, {}, { zone: 'playoff' }, { zone: 'down' }]) === 2);
    const all = {}; 'clean turn derby streak big pens giant hundred round'.split(' ').forEach(k => all[k] = 1); const W = (o, one) => T.special(Object.assign({ us: 2, them: 1, sub: '', place: 5, played: 20 }, o), one || all);
    ok('special: a plain win', W({}) === ''); ok('special: rarest first', W({ sub: '승부차기 4 - 3', us: 1, them: 1, knock: true }) === 'pens' && W({ knock: true, low: [0, 1] }) === 'round' && W({ low: [0, 1], derby: true }) === 'turn' && W({ derby: true, them: 0 }) === 'derby');
    ok('special: only what is worn', W({ low: [0, 1], derby: true }, { derby: 1 }) === 'derby' && W({ low: [0, 1] }, { clean: 1 }) === '');
    ok('special: giant', W({ place: 14, oppPlace: 2 }) === 'giant' && W({ place: 7, oppPlace: 2 }) === '' && W({ place: 14, oppPlace: 2, played: 3 }) === '' && W({ place: 14, oppPlace: 0 }) === '');
    ok('special: numbers', W({ us: 5 }) === 'big' && W({ us: 4 }) === '' && W({ run: 3 }) === 'streak' && W({ run: 4 }) === '' && W({ run: 10 }) === 'streak' && W({ wins: 200 }) === 'hundred' && W({ wins: 0 }) === '' && W({ them: 0 }) === 'clean');
    const more = {}; 'jinx hat fort train'.split(' ').forEach(k => more[k] = 1);   // shop-room-v1: a hat-trick, five more unbeaten at home, an old jinx, a win away
    ok('special: hat-trick, home run, jinx, away', W({ goals: 3 }, more) === 'hat' && W({ goals: 2 }, more) === '' && W({ homeRun: 10 }, more) === 'fort' && W({ homeRun: 7 }, more) === '' && W({ winless: 3 }, more) === 'jinx' && W({ winless: 2 }, more) === '' && W({ away: true }, more) === 'train');
    const wo = T.worn('win-scarf one-kick one-late xx-a'); ok('worn read', wo.win === 'scarf' && wo.one.kick && wo.one.late && !wo.xx);
    ok('upper league', T.upper('리그 원') === '챔피언십' && T.upper('스코틀랜드 챔피언십') === '' && T.upper('세리에 B') === '');
    return R;
  });
  pure.forEach(r => rows.push(r));
  // Report prerequisite failures before a missing scene can hide them.
  if(pure.some(r=>!r[1])){
    for(const [title,pass,info] of pure)if(!pass)console.log('FAIL '+title+' · '+info);
    throw Error('결과 판정에 실패하여 장면을 검사할 수 없음');
  }

  // Whole matches with app.js's own helpers: they are taken from the first read it hands over with an item worn, then app.js is unplugged.
  await pg.evaluate(() => { const M = window.__M = YG.mods.moment, t = M.tick; M.tick = function (d, w, X) { window.__X = window.__X || X; }; window.__tick = t; window.__w = setInterval(() => localStorage.setItem('yagobi.moments', 'win-scarf'), 20); });
  fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle', t0: 0, speed: 1, bump: 5, patch: {} }));
  await pg.waitForFunction(() => window.__X, null, { timeout: 20000 });
  await pg.evaluate(() => { clearInterval(__w); __M.tick = __tick; YG.mods.moment = { tick() { }, off() { }, wait: () => 0 }; localStorage.removeItem('yagobi.moments'); });
  // SHARD remains optional. An unsharded run exercises every match in order.
  const res = await pg.evaluate(async ([part, parts]) => {
    const M = window.__M, X = window.__X, T = M._t, base = JSON.parse(JSON.stringify(YG.state.data)), out = []; let got = [], count = 0, skipped = false; const add = out.push.bind(out); out.push = r => skipped ? 0 : add(r);   // a check after a match belongs to that match
    const OPP = '밀월', DAY = '2027-10-20';
    // Drive the original tick, settle, retry and refusal callbacks in deadline
    // order. Keep I/O and image decoding real, independent of machine speed.
    const NativeImage=window.Image, later=window.setTimeout, cancel=window.clearTimeout;
    const timers=new Map(), loading=new Set();
    let time=Date.now(), ticket=-1;
    window.Image=function(...args) {
      const image=new NativeImage(...args);
      const pending=new Promise(done=>{
        image.addEventListener('load',done,{once:true});
        image.addEventListener('error',done,{once:true});
      });
      loading.add(pending);
      pending.then(()=>loading.delete(pending));
      return image;
    };
    window.Image.prototype=NativeImage.prototype;
    window.setTimeout=(fn,ms,...xs)=>{
      const key=ticket--;
      timers.set(key,{at:time+Math.max(0,Number(ms)||0),run:()=>fn(...xs)});
      return key;
    };
    window.clearTimeout=id=>{if (!timers.delete(id)) cancel.call(window,id);};
    async function sleep(ms) {
      const end=time+ms;
      for (;;) {
        // Yield to the browser so chained promises can enqueue more work.
        do {
          if (loading.size) await Promise.all([...loading]);
          await new Promise(resolve=>later.call(window,resolve,0));
        } while (loading.size);
        let key, next;
        for (const [id,t] of timers)
          if (t.at<=end && (!next || t.at<next.at)) { key=id; next=t; }
        if (!next) break;
        timers.delete(key); time=next.at; next.run();
      }
      time=end;
    }
    let refuse = []; T.hook((o, no) => { got.push(o); if (o.play && refuse.includes(o.play.key[0])) { o.no = 1; setTimeout(no, 5); } });   // refuse: kinds switched off in FM
    let cur = null;
    Object.defineProperty(YG.state, 'data', { get: () => cur || base, set() { }, configurable: true });
    const usual = 'win-scarf cup-lift mom-card save-glove', real = Date.now; let worn = usual, off = 0, now = {};
    X.worn = () => worn; Date.now = () => time + off;
    const place = X.place; X.ev = m => m._ev || []; X.place = (d, m, ...a) => m._place || (now.place ? now.place : place(d, m, ...a)); X.derby = () => !!now.derby; X.wins = () => now.wins || { row: 0, league: 0 };
    async function match(o) {
      worn = o.worn || usual; now = o; T.reset(); got = []; localStorage.removeItem('yagobi.momentdone'); localStorage.removeItem('yagobi.momentup.' + (base.career || base.club));
      const mk = (m, extra) => Object.assign(JSON.parse(JSON.stringify(base)), { gameDate: DAY, trophyRooms: [], seasonComplete: false, next: [{ date: DAY, comp: o.comp || 'EFL 컵', opp: OPP, home: true, league: !!o.league, stage: o.stage || '', leg2: o.leg2 }].concat(o.after || []), recent: o.recent || [], liveMatch: { match: m && Object.assign({ date: DAY, home: base.club, away: OPP, comp: o.comp || 'EFL 컵', gcRun: 'r' + o.n, hMen: [{ name: 'Alex Swan', no: 9, goals: 2, rating: 8.4 }], aMen: [{ name: 'Away Man', rating: 9 }] }, m) } }, o.base || {}, extra || {});
      for (const s of o.steps) { off += s.skip || 0; cur = mk(s.m, s.x); M.tick(cur, worn, X, false); await sleep(s.wait || 30); M.tick(cur, worn, X, false); }
      await sleep(o.end || 2600); M.tick(cur, worn, X, false); await sleep(120);
      return got.filter(g => g.play && !g.no && g.play.key[0] !== 'c').map(g => g.play);   // the title's poster for the wall is looked at by itself
    }
    const live = (h, a, min, p) => ({ live: true, hs: h, as: a, time: min + ':10', period: p || 'SecondHalf' }), done = (h, a, min, p, more) => Object.assign({ live: false, done: true, hs: h, as: a, time: min + ':10', period: p || 'FullTime' }, more);
    const say = L => L.map(p => p.id + ':' + (p.text.sub || '') + (k => k.length ? '[' + k + ']' : '')(p.on.filter(x => x !== 'cup')) + (p.num.h != null ? p.num.h + '-' + p.num.a : '') + (p.with ? ' + ' + p.with.id : '')).join(' ');
    const run = async (name, o, want) => { if ((skipped = count++ % parts !== part)) return; o.n = name; const s = say(await match(o)); out.push([name, s === want, s === want ? s : 'got "' + s + '" want "' + want + '"']); };
    const first = { date: '2027-10-06', comp: 'EFL 컵', opp: OPP, home: false, league: false, gf: 1, ga: 2 };
    await run('a win and our MOM in one post', { league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', { potm: 'Alex Swan', potmRating: 8.5 }) }] }, 'scarf:2-1 + card');
    const walls = () => got.filter(g => g.wall).map(g => g.wall);
    out.push(['the sheet for the dressing room comes once', (w => w.length === 1 && w[0].man[1] === 'Swan' && w[0].man.length === 4 && w[0].score.join() === '2,1' && w[0].line === '승리 · 밀월전' && !w[0].title && w[0].cells.length <= 3 && w[0].cells.every(r => r.length === 4 && r[1] !== 'Swan' && r.every(x => typeof x === 'string')))(walls()), JSON.stringify(walls()).slice(0, 700)]);
    out.push(['the MOM part has his words', got.some(g => g.play && g.play.with && g.play.with.key[0] === 'p' && g.play.with.text.name === 'Alex Swan' && g.play.with.text.rate === '8.4'), JSON.stringify(got.filter(g => g.play).map(g => g.play.with))]);
    const star = { potm: 'Alex Swan', potmRating: 8.4 }, cupday = { comp: 'FA컵', stage: '결승', steps: [{ m: live(2, 0, 88) }, { m: done(2, 0, 94, 'FullTime', star) }] };
    await run('draw with our MOM', { league: 1, comp: base.division, steps: [{ m: live(1, 1, 88) }, { m: done(1, 1, 94, 'FullTime', star) }] }, 'card:');
    await run('defeat with our MOM', { league: 1, comp: base.division, steps: [{ m: live(1, 2, 88) }, { m: done(1, 2, 94, 'FullTime', star) }] }, 'card:');
    await run('a title keeps win and MOM away', cupday, 'lift:');
    await run('no title scene worn: FM is asked for the bar, the win keeps its turn', Object.assign({}, cupday, { worn: 'win-scarf' }), 'bar: scarf:2-0');
    refuse = ['t']; await run('no title scene worn and no bar in FM: the win alone', Object.assign({}, cupday, { worn: 'win-scarf' }), 'scarf:2-0'); refuse = [];
    const duo = (name, o, want) => run(name, Object.assign({ league: 1, comp: base.division }, o), want);
    await duo('FM names our MOM a second late', { steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94), wait: 900 }, { m: done(2, 1, 94, 'FullTime', star) }] }, 'scarf:2-1 + card');
    await duo('FM names him too late: the win alone', { end: 900, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94), wait: 2700 }, { m: done(2, 1, 94, 'FullTime', star) }] }, 'scarf:2-1');
    await duo('won, their MOM: the win alone', { steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', { potm: 'Away Man', potmRating: 9 }) }] }, 'scarf:2-1');
    await duo('MOM not worn: the win alone', { worn: 'win-scarf', end: 900, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', star) }] }, 'scarf:2-1');
    const hero = () => got.filter(g => g.play && g.play.key[0] === 'c').map(g => g.play);
    if (!skipped) { await match(cupday); const h = hero(); out.push(['the title hangs on the wall with our MOM', h.length === 1 && h[0].id === 'lift' && h[0].on.includes('hero') && h[0].num.u === '2' && h[0].num.o === '0' && h[0].text.tag === '우승' && h[0].text.comp === 'FA컵' && !!h[0].with && h[0].with.text.name === 'Alex Swan', JSON.stringify(h).slice(0, 600)]);
      const w = walls()[0]; out.push(['the sheet says the title', !!w && w.line === '우승 확정 · 밀월전' && w.comp === 'FA컵' && w.title === '1', JSON.stringify(w).slice(0, 700)]); }
    refuse = ['w']; await run('win switched off: MOM', { league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', star) }] }, 'card:');
    refuse = ['t']; await run('title switched off: win and MOM', cupday, 'scarf:2-0 + card');
    refuse = ['t', 'w']; await run('title and win switched off: MOM', cupday, 'card:'); refuse = [];
    await run('win not worn: MOM', { worn: 'mom-card', league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', star) }] }, 'card:');
    await run('league draw, their MOM', { league: 1, comp: base.division, steps: [{ m: live(1, 1, 88) }, { m: done(1, 1, 94, 'FullTime', { potm: 'Away Man', potmRating: 9 }) }] }, '');
    out.push(['a draw has its sheet too', walls().length === 1 && walls()[0].line === '무승부 · 밀월전' && walls()[0].man[0] === '우리 팀 최고 평점', JSON.stringify(walls()).slice(0, 700)]);
    await run('goal chalked off at the whistle', { league: 1, comp: base.division, end: 1900, steps: [{ m: live(2, 1, 93) }, { m: done(2, 1, 95), wait: 500 }, { m: done(1, 1, 95) }] }, '');
    await run('cup level at 90, still playing', { steps: [{ m: live(1, 1, 88) }, { m: live(1, 1, 91, 'FullTime') }, { m: live(1, 1, 97, 'ExtraTimeFirstHalf') }] }, '');
    await run('cup win at FullTime, before done', { steps: [{ m: live(2, 1, 88) }, { m: live(2, 1, 94, 'FullTime') }] }, 'scarf:2-1');
    await run('cup final won at FullTime, before done', { comp: 'FA컵', stage: '결승', steps: [{ m: live(2, 0, 88) }, { m: live(2, 0, 93, 'FullTime', ) }] }, 'lift:');
    out.push(['title carries the score', got.some(g => g.play && / 2 : 0 /.test(g.play.text.score || '')), JSON.stringify(got.filter(g => g.play).map(g => g.play.text))]);
    await run('second leg won but level on the sum at FullTime', { leg2: true, recent: [first], steps: [{ m: live(1, 0, 88) }, { m: live(1, 0, 94, 'FullTime') }] }, '');
    await run('second leg settled at FullTime', { leg2: true, recent: [first], steps: [{ m: live(3, 1, 88) }, { m: live(3, 1, 94, 'FullTime') }] }, 'scarf:합계 4 - 3[thru]3-1');
    await run('extra time win', { steps: [{ m: live(1, 1, 88) }, { m: live(2, 1, 110, 'ExtraTimeSecondHalf') }, { m: done(2, 1, 121) }] }, 'scarf:연장전2-1');
    await run('shoot-out win', { steps: [{ m: live(1, 1, 118, 'ExtraTimeSecondHalf') }, { m: done(1, 1, 120, 'PenaltyShootout', { mscore: '1 - 1 (4 - 3)' }) }] }, 'scarf:승부차기 4 - 31-1');
    await run('shoot-out loss', { steps: [{ m: live(1, 1, 118, 'ExtraTimeSecondHalf') }, { m: done(1, 1, 120, 'PenaltyShootout', { mscore: '1 - 1 (3 - 4)' }) }] }, '');
    await run('first leg win', { stage: '준결승 1차전', steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94) }] }, 'scarf:1차전1-0');
    await run('second leg won and through', { leg2: true, recent: [first], steps: [{ m: live(3, 1, 88) }, { m: done(3, 1, 94) }] }, 'scarf:합계 4 - 3[thru]3-1');
    await run('second leg won but out', { leg2: true, recent: [Object.assign({}, first, { gf: 0, ga: 3 })], steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94) }] }, '');
    await run('second leg lost but through', { leg2: true, recent: [Object.assign({}, first, { gf: 3, ga: 0 })], steps: [{ m: live(0, 1, 88) }, { m: done(0, 1, 94) }] }, 'scarf:합계 3 - 1[thru]0-1');
    await run('second leg level, FM names the shoot-out', { leg2: true, recent: [first], steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 120) }, { m: done(1, 0, 120), x: { recent: [{ date: DAY, comp: 'EFL 컵', opp: OPP, league: false, gf: 1, ga: 0, aggF: 2, aggA: 2, penWin: true }, first] } }] }, 'scarf:승부차기[thru]1-0');
    await run('cup final won on penalties', { comp: 'FA컵', stage: '결승', steps: [{ m: live(1, 1, 118, 'ExtraTimeSecondHalf') }, { m: done(1, 1, 120, 'PenaltyShootout', { mscore: '1 - 1 (5 - 4)' }) }] }, 'lift:');
    await run('cup final lost', { comp: 'FA컵', stage: '결승', steps: [{ m: live(0, 1, 88) }, { m: done(0, 1, 94) }] }, '');
    await run('left at 57, no result yet', { league: 1, comp: base.division, steps: [{ m: live(3, 0, 57) }, { m: done(3, 0, 57, 'SecondHalf') }] }, '');
    // moment-here-v1: nothing of a match comes up once its screens are gone
    const wonLater = { recent: [{ date: DAY, opp: OPP, league: true, gf: 4, ga: 1 }] };
    await run('left at 57, FM says won later: nothing', { league: 1, comp: base.division, end: 2600, steps: [{ m: live(1, 0, 57) }, { m: null }, { m: null, wait: 3200, x: wonLater }, { m: null, x: wonLater }] }, '');
    const cupTie = () => out.push(['a cup win says so, a league win does not', got.filter(g => g.play).every(g => g.play.on.includes('cup') === !now.league), JSON.stringify(got.filter(g => g.play).map(g => g.play.on))]);
    await run('a cup win', { steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94) }] }, 'scarf:2-1'); cupTie();
    await run('one lost read is not leaving', { league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: null }, { m: done(2, 1, 94) }] }, 'scarf:2-1'); cupTie();
    await run('level cup tie, left before FM settled it: nothing', { steps: [{ m: live(1, 1, 88) }, { m: live(1, 1, 94, 'FullTime') }, { m: null, wait: 3200 }, { m: null, x: { recent: [{ date: DAY, comp: 'EFL 컵', opp: OPP, league: false, gf: 1, ga: 1, penWin: true }] } }] }, '');
    const T0 = (mine, next, played) => base.table.map((r, i) => Object.assign({}, r, { mine: r.team === base.club })).sort((a, b) => b.mine - a.mine).map((r, i) => Object.assign(r, { pos: i + 1, points: i ? next - i : mine, played: played == null ? 44 : played, zone: i < 2 ? 'up' : i < 6 ? 'playoff' : '' }));
    const tb = (a, b, p) => ({ table: T0(a, b, p), chart: null, status: { position: 1 } });
    const lad = tb(90, 87);
    await run('title sealed at the whistle', { league: 1, comp: base.division, base: lad, end: 4600, steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94) }] }, 'lift:');
    if (!skipped) out.push(['the sheet says the title is settled', walls().some(w => w.line === '우승 확정 · 밀월전' && w.title === '1' && !w.comp), JSON.stringify(walls()).slice(0, 700)]);
    await run('title needs a rival to slip: win waits', { league: 1, comp: base.division, base: tb(90, 91), end: 1900, steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94) }] }, '');
    await run('… and comes as the title when they do', { league: 1, comp: base.division, base: tb(90, 91), steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94), wait: 1700 }, { m: done(1, 0, 94), x: tb(93, 90, 45) }] }, 'lift:');
    await run('settled on a day off', { base: tb(90, 91, 44), steps: [{ m: null }, { m: null, x: tb(94, 91, 45) }] }, 'lift:');
    await run('already settled before the first read', { base: tb(98, 85, 45), steps: [{ m: null }, { m: null }] }, '');
    await run('told once', { league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94), wait: 1800 }, { m: done(2, 1, 94), wait: 300 }, { m: null }] }, 'scarf:2-1');
    // moment-more-v1: the sixteen moments
    const ALL = usual + ' ' + 'kick red clean turn derby stay rank top late sub streak big pens giant hundred round'.split(' ').map(x => 'one-' + x).join(' '), G = (t, who, home, more) => Object.assign({ k: 'goal', t, who, home: home !== false }, more), L = { league: 1, comp: base.division, worn: ALL };
    const lv = (h, a, min, more, p) => Object.assign(live(h, a, min, p), more), txt = () => skipped ? Array(9).fill({}) : got.filter(g => g.play).map(g => g.play.text);
    await run('kick-off', Object.assign({}, L, { steps: [{ m: lv(0, 0, 0, {}, 'FirstHalf') }, { m: lv(0, 0, 1, {}, 'FirstHalf') }] }), 'kick:');
    await run('kick-off: joined later', Object.assign({}, L, { steps: [{ m: lv(0, 0, 9, {}, 'FirstHalf') }] }), '');
    await run('red cards', Object.assign({}, L, { steps: [{ m: lv(0, 0, 50) }, { m: lv(0, 0, 60, { _ev: [{ k: 'red', t: 60, who: 'Away Man', home: false }] }) }, { m: lv(0, 0, 70, { _ev: [{ k: 'red', t: 60, who: 'Away Man', home: false }, { k: 'red', t: 70, who: 'Alex Swan', home: true }] }) }] }), 'red:[them] red:');
    out.push(['red card words', txt()[0].note === OPP + ' · 10명' && txt()[1].min === '70′', JSON.stringify(txt())]);
    await run('late winner', Object.assign({}, L, { steps: [{ m: lv(1, 1, 88, { _ev: [G(10, 'Alex Swan'), G(20, 'Away Man', false)] }) }, { m: lv(2, 1, 93, { _ev: [G(10, 'Alex Swan'), G(20, 'Away Man', false), G(90, 'Alex Swan', true, { tx: '90+3' })] }) }] }), 'late:');
    out.push(['late minute', txt()[0].min === '90+3′' && txt()[0].line === 'Alex Swan', JSON.stringify(txt())]);
    await run('a late goal that changes nothing', Object.assign({}, L, { steps: [{ m: lv(2, 0, 88, { _ev: [G(10, 'Alex Swan'), G(20, 'Alex Swan')] }) }, { m: lv(3, 0, 91, { _ev: [G(10, 'Alex Swan'), G(20, 'Alex Swan'), G(91, 'Alex Swan')] }) }] }), '');
    const sub = [{ name: 'Alex Swan', no: 9, on: 60, goals: 1, rating: 7 }];
    await run('goal by a substitute', Object.assign({}, L, { steps: [{ m: lv(0, 0, 65, { hMen: sub }) }, { m: lv(1, 0, 70, { hMen: sub, _ev: [G(70, 'Alex Swan')] }) }] }), 'sub:');
    await run('goals from before we looked', Object.assign({}, L, { steps: [{ m: lv(1, 0, 91, { hMen: sub, _ev: [G(90, 'Alex Swan')] }) }] }), '');
    const mid = tb(50, 40, 20), stp = (pl, skip, min) => ({ skip, m: lv(0, 0, min || 40, { _place: pl }) });
    await run('our place moves and holds', Object.assign({}, L, { base: mid, steps: [stp(5), stp(8), stp(8, 9000)] }), 'rank:[down]');
    out.push(['rank words', txt()[0].line === '5위 → 8위' && txt()[0].from === '5위에서' && txt()[0].comp === base.division, JSON.stringify(txt())]);
    await run('our place flickers', Object.assign({}, L, { base: mid, steps: [stp(5), stp(8), stp(5, 4000), stp(8, 4000), stp(5, 1000)] }), '');
    await run('comeback takes the place of the win', Object.assign({}, L, { place: 3, steps: [{ m: lv(0, 2, 40) }, { m: lv(3, 2, 88) }, { m: done(3, 2, 94) }] }), 'turn:0 : 2에서 3 : 2로');
    const back = { place: 3, steps: [{ m: lv(0, 2, 40) }, { m: lv(3, 2, 88) }, { m: done(3, 2, 94, 'FullTime', star) }] };
    await run('comeback: our MOM beside it', Object.assign({}, L, back), 'turn:0 : 2에서 3 : 2로 + card');
    refuse = ['x']; await run('special wins switched off: the plain one', Object.assign({}, L, back), 'scarf:3-2 + card');
    refuse = ['x', 'w']; await run('special and plain wins switched off: MOM', Object.assign({}, L, back), 'card:'); refuse = [];
    await run('derby', Object.assign({}, L, { place: 3, derby: true, steps: [{ m: lv(2, 1, 88) }, { m: done(2, 1, 94) }] }), 'derby:' + base.division);
    await run('hundredth league win', Object.assign({}, L, { wins: { row: 0, league: 99 }, base: mid, steps: [{ m: lv(2, 1, 88) }, { m: done(2, 1, 94) }] }), 'hundred:' + base.division);
    await run('five in a row', Object.assign({}, L, { place: 3, wins: { row: 4, league: 10 }, steps: [{ m: lv(2, 1, 88) }, { m: done(2, 1, 94) }] }), 'streak:' + base.division + '[k1,k2,k3,k4,k5]');
    await run('cup round', { worn: ALL, stage: '3라운드', steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94) }] }, 'round:EFL 컵');
    await run('group stage is no round', { worn: ALL, comp: '챔피언스 리그', stage: '리그 페이즈', steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94) }] }, 'scarf:2-1');
    await run('a title comes before all of it', { worn: ALL, comp: 'FA컵', stage: '결승', steps: [{ m: live(5, 0, 88) }, { m: done(5, 0, 94) }] }, 'lift:');
    await run('a defeat brings nothing', Object.assign({}, L, { derby: true, steps: [{ m: lv(1, 2, 88) }, { m: done(1, 2, 94) }] }), '');
    const low = base.table.map(x => Object.assign({}, x)).sort((a, b) => a.mine - b.mine), N = low.length; low.splice(N - 5, 0, low.pop()); const safe = low.map((x, i) => Object.assign(x, { pos: i + 1, played: 44, won: 10, points: x.mine ? 50 : i < N - 5 ? 80 - i : 44 - i + N - 4, zone: i < 2 ? 'up' : i >= N - 3 ? 'down' : '' }));
    await run('safe', Object.assign({}, L, { base: { table: safe, chart: null, status: { position: N - 4 } }, steps: [{ m: lv(1, 0, 88) }, { m: done(1, 0, 94) }] }), 'stay:');
    const second = T0(60, 62, 20).sort((a, b) => b.points - a.points).map((x, i) => Object.assign(x, { pos: i + 1 }));
    await run('to the top', Object.assign({}, L, { base: { table: second, chart: null, status: { position: 2 } }, place: 1, steps: [{ m: lv(2, 1, 88) }, { m: done(2, 1, 94) }] }), 'top:');
    await run('데이터 분석실 win carries the numbers', { worn: 'win-dlabw', steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', { hStats: { TotalShots: 14, ExpectedGoals: 1.84, TotalPossession: 57 }, aStats: { TotalShots: 8, ExpectedGoals: .92, TotalPossession: 43 } }) }] }, 'dlabw:2-1');
    out.push(['match numbers', txt()[0].x0h === '1.84' && txt()[0].x1a === '8' && txt()[0].x3h === '57%' && Object.keys(txt()[0]).length <= 24, JSON.stringify(txt())]);
    await run('노선도 win carries the goals', { worn: 'win-metrow', steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', { _ev: [G(23, 'Alex Swan'), G(40, 'Away Man', false), G(90, 'Tom Hill', true, { tx: '90+1' })] }) }] }, 'metrow:2-1');
    out.push(['goals as stations', txt()[0].g0 === 'Swan' && txt()[0].g1m === '90+1′' && !txt()[0].g2, JSON.stringify(txt())]);
    // cast-v1: 잉글랜드 중계, 유럽 대항전 중계, 축구 게임 카드 tell the win from our side
    const men = [{ name: 'Alex Swan', rating: 8.4, goals: 2 }, { name: 'Tom Hill', rating: 7.6 }], cast = { hMen: men, _ev: [G(23, 'Alex Swan'), G(40, 'Away Man', false), G(90, 'Alex Swan', true, { tx: '90+1' })], hStats: { TotalShots: 14, ExpectedGoals: 1.84, TotalPossession: 57 }, aStats: { TotalShots: 8, ExpectedGoals: .92, TotalPossession: 43 } };
    const castRun = id => run(id + ' plays', { worn: 'win-' + id, league: 1, comp: base.division, wins: { row: 2, league: 5 }, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', Object.assign({}, star, cast)) }] }, id + ':');
    const more = (name, ok) => { let r = false, e = ''; try { r = skipped || ok(txt()[0]); } catch (x) { e = x.message; } out.push([name, !!r, e || JSON.stringify(txt()[0])]); };
    await castRun('islew'); more('one man, one line, both sides named', t => t.g0 === 'Swan 23′, 90+1′' && !t.g1 && t.o0 === 'Man 40′' && t.us === base.club && t.op === OPP && t.mom === 'Swan' && t.rate === '8.4');
    await castRun('novaw'); more('goals in one line and the numbers', t => t.g0 === 'Swan 23′, 90+1′' && t.o0 === 'Man 40′' && t.x0h === '1.84' && t.x1a === '8' && t.x2h === '57%');
    await castRun('fcutw'); more('the calm look says the same as the competitions', t => t.g0 === 'Swan 23′, 90+1′' && t.x1h === '14' && t.x2a === '43%');
    worn = usual; Date.now = real; skipped = false;
    window.Image=NativeImage; window.setTimeout=later; window.clearTimeout=cancel;
    // saves: armed with our keeper's name, disarmed after
    T.reset(); got = []; const gk = (base.squad || []).filter(p => p.keeper)[0];
    cur = Object.assign({}, base, { liveMatch: { match: { live: true, date: DAY, home: base.club, away: OPP, hs: 0, as: 0, time: '10:00', period: 'FirstHalf', hMen: [{ name: gk && gk.name }], aMen: [] } } }); M.tick(cur, worn, X, false);
    const arm = got.filter(g => 'save' in g).pop(); out.push(['save armed', !!gk && arm && arm.save && arm.save.id === 'glove' && arm.save.gk.length > 0, JSON.stringify(arm)]);
    out.push(['FM hears which scenes are worn', got.some(g => g.worn === 'save cup'), JSON.stringify(got.filter(g => 'worn' in g))]);
    M.off(); const dis = got.filter(g => 'save' in g).pop(); out.push(['save disarmed', dis && dis.save === null, JSON.stringify(dis)]);
    return out.slice();
  }, (process.env.SHARD || '0/1').split('/').map(Number));
  res.forEach(r => rows.push(r)); rows.push(['no page errors', !errs.length, errs.slice(0, 2).join(' | ')]);
  rows.forEach(r => { if (!r[1] || process.env.ALL) console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + ' · ' + r[2]); }); const f = rows.filter(r => !r[1]).length; console.log(f ? 'FAIL ' + f + '/' + rows.length : 'ALL PASS ' + rows.length);
  process.exitCode = f ? 1 : 0;
}, {data:require('./r12_fixtures.cjs').data('desk')}).catch(main.fail);
