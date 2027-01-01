// form-one-v1 (버밍엄 2027-01-01): a pair of one place stands left and right as on FM's tactics screen, whoever rates higher.
// Also: eleven places in the depth chart, and the places FM leaves empty are said on 내 전술. node dev/checks/form_pair.cjs (mock on PORT, default 27027)
const { chromium } = require('playwright'), port = process.env.PORT || 27027;
const C = { GK: 1, DR: 4, DL: 8, DCL: 0x100010, DCR: 0x200010, DMC: 128, MCR: 0x200400, MCL: 0x100400, AMR: 2048, AML: 4096, STC: 16384 }, LINE = { GK: 0, D: 1, DM: 2, M: 3, AM: 4, ST: 5 };
const FM = ['GK', 'DR', 'DCR', 'DCL', 'DL', 'DMC', 'MCR', 'MCL', 'AMR', 'AML', 'STC'], SEA = ['GK', 'DR', 'DCR', 'DCL', 'DL', 'DMCR', 'DMCL', 'AMR', 'AMC', 'AML', 'STC'];
const AT = 'Acceleration Aggression Agility Anticipation Balance Bravery Composure Concentration Corners Crossing Decisions Determination Dribbling Finishing FirstTouch Flair Heading JumpingReach Leadership LongShots Marking NaturalFitness OffTheBall Pace Passing Positioning Stamina Strength Tackling Teamwork Technique Vision WorkRate Reflexes Handling OneOnOnes AerialReach CommandOfArea Kicking Throwing'.split(' ');
(async () => {
  const src = await (await fetch(`http://127.0.0.1:${port}/api/live`)).json(), b = await chromium.launch(); let bad = 0;
  const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', t); };
  for (const hi of ['Right', 'Left']) {
    const d = structuredClone(src); delete d.liveMatch; const gk = d.squad.find(p => p.keeper), m = [gk, ...d.squad.filter(p => !p.keeper)].slice(0, 11);
    m[2].name = 'Right'; m[3].name = 'Left'; [m[2], m[3]].forEach(p => { p.pos = 'CB'; p.apps = 40; p.rating = p.name === hi ? 7.95 : 7.9; });
    d.squad.forEach((p, i) => { p.attrs = {}; AT.forEach((a, k) => { p.attrs[a] = 9 + (i * 7 + k * 3) % 8; }); });
    d.lineup = SEA.map((c, i) => { const x = c === 'GK' ? ['', 'GK', ''] : c.match(/^(DM|AM|ST|D|M)(CL|CR|C|L|R)$/); return { name: m[i].name, id: m[i].id, pos: c, line: LINE[x[1]], index: { L: -2, CL: -1, C: 0, CR: 1, R: 2, '': 0 }[x[2]] }; }); d.formation = '4-2-3-1';
    const j = { ok: true, at: String(d.gameDate).slice(0, 10), readAt: new Date().toISOString(), name: 'FM', ip: '4-3-3 DM 넓게', oop: '4-1-4-1', men: FM.map((c, i) => ({ i, name: i && i !== 9 ? m[i].name : '', id: i && i !== 9 ? m[i].id : null, ipPos: String(C[c]), oopPos: String(C[c]) })) };
    const c = await b.newContext({ viewport: { width: 1536, height: 1000 } }), p = await c.newPage(), json = o => r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
    await p.addInitScript(() => { for (const [k, v] of Object.entries({ 'yagobi.whatsnew': '9.9.9', 'yagobi.v6': '1', 'yagobi.v6.tour': '1' })) localStorage.setItem(k, v); });
    await p.route('**/api/live*', json(d)); await p.route('**/api/tactics/mine', json(j)); await p.goto(`http://127.0.0.1:${port}/`); await p.waitForTimeout(3000);
    const cb = await p.evaluate(() => YG_YG().bestXi(YG.state.data).filter(s => s.pos === 'CB').sort((a, b) => a.side - b.side).map(s => s.best && s.best.name).join());
    say(cb === 'Left,Right', `best XI pair, higher rated ${hi}: ${cb}`);
    const n = await p.evaluate(() => YG.dkCheck(YG.state.data).rows.reduce((t, r) => t + r.need, 0)); say(n === 11, 'depth places ' + n);
    await p.evaluate(() => YG.navGo('tactic')); await p.waitForFunction(() => document.querySelector('#main .tl-pcap'), null, { timeout: 12000 }).catch(() => { }); await p.waitForTimeout(800);
    say(/GK · LW 자리는 FM에서 비어 있어요/.test(await p.evaluate(() => document.querySelector('#main').innerText)), 'empty places said'); await c.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
