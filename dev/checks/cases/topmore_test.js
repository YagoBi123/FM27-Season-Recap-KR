// top-more-v1 (jacob 12-12 "위에 나오는 정보도 더 넣고"): 6 new top-strip cards show only when their numbers are real
// usage: node topmore_test.js <live dir>
const fs = require('fs'), vm = require('vm'), path = require('path'); const LIVE = process.argv[2]; const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
const H = { loadJson: (k, d) => d, saveJson() { }, cleanName: s => String(s || '').trim(), esc: s => String(s), mcId: m => m.date, yic: (a, b) => b };
const win = { YG: H, addEventListener() { }, localStorage: { getItem() { return null; }, setItem() { } } };
const doc = { getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; }, createElement() { return { style: {}, setAttribute() { }, appendChild() { } }; }, head: { appendChild() { } }, body: { appendChild() { }, classList: { contains() { return false; } } }, addEventListener() { } };
win.YG = { pnoteH: H }; vm.runInNewContext(fs.readFileSync(path.join(LIVE, 'mod-pnote.js'), 'utf8'), { window: win, document: doc, localStorage: win.localStorage, setTimeout() { }, setInterval() { }, clearTimeout() { }, fetch() { return Promise.resolve({}); }, location: { search: '' }, navigator: {} });
const P = win.YG.mods.pnote, K = {}; P.board && 0; try { P.tick && P.tick({ liveMatch: null }); } catch (e) { } P._cards.forEach(k => K[k.id] = k);
const txt = r => r ? [r.t, r.l1, r.l2].join(' · ').replace(/<[^>]*>/g, '') : null;
// a season of 10 watched matches (Bradford home), goals with minutes
const G = (us, t) => ({ k: 'goal', home: us, t: String(t) });
const R = [[[G(1, 12), G(1, 80), G(0, 85)], 2, 1], [[G(1, 78), G(1, 88)], 2, 0], [[G(0, 5), G(1, 82)], 1, 1], [[G(1, 30), G(0, 81)], 1, 1], [[G(1, 77)], 1, 0], [[G(0, 20), G(0, 83)], 0, 2], [[G(1, 9), G(1, 90)], 2, 0], [[G(0, 44), G(1, 79), G(1, 86)], 2, 1], [[G(0, 33)], 0, 1]]
  .map((x, i) => ({ id: 'r' + i, date: '2027-09-' + (10 + i), home: 'Bradford', away: 'Opp' + i, mineHome: true, hs: x[1], as: x[2], ev: x[0] }));
H.mcThisSeason = () => R;
const men = [{ name: 'Andy Cook', goals: 0, saves: 0 }, { name: 'Sam Walker', saves: 4 }, { name: 'Calum Kavanagh', goals: 1 }];
const C = (o) => Object.assign({ d: { club: 'Bradford', squad: [{ name: 'Andy Cook', goals: 9 }, { name: 'Calum Kavanagh', goals: 4 }, { name: 'Bobby Pointon', goals: 2 }], recent: [{ res: 'W' }, { res: 'D' }, { res: 'W' }, { res: 'W' }, { res: 'D' }, { res: 'L' }] },
  m: { date: 'today', home: 'Bradford', away: 'Leyton Orient', hMen: men }, mh: true, min: 75, sc: { us: 1, th: 0 }, old: { us: { ShotsOnTarget: 3 }, th: { ShotsOnTarget: 5 }, c: {} }, onPitch: { 'Andy Cook': 1, 'Calum Kavanagh': 1 }, gone: {}, oppName: 'Leyton Orient', U: { s: 'BRA', col: '#800', n: 'Bradford' }, T: { s: 'LEY', col: '#c00' } }, o);
let r = K.gtime.make(C({})); ok('T1', r && /76분 이후/.test(txt(r)) && /골 1[0-9]개 중 [0-9]+개/.test(txt(r)), '우리 골 나오는 시간: ' + txt(r));
H.mcThisSeason = () => R.slice(0, 3); r = K.gtime.make(C({})); ok('T2', !r, '골 8개 안 되면 안 나옴'); H.mcThisSeason = () => R;
r = K.first.make(C({ sc: { us: 1, th: 0 } })); ok('T3', r && /선제골 넣은 경기/.test(txt(r)) && /승 .무 .패/.test(txt(r)), txt(r));
r = K.first.make(C({ sc: { us: 0, th: 1 } })); ok('T4', r && /먼저 실점한 경기/.test(txt(r)), txt(r));
r = K.first.make(C({ sc: { us: 2, th: 0 } })); ok('T5', !r, '첫 골일 때만');
r = K.mile.make(C({})); ok('T6', r && /시즌 10호/.test(txt(r)) && /Cook/.test(txt(r)) && /두 자릿수/.test(txt(r)), txt(r));
r = K.mile.make(C({ m: { date: 'today', hMen: [{ name: 'Andy Cook', goals: 1 }, { name: 'Calum Kavanagh', goals: 0 }] } })); ok('T7', r && /Kavanagh/.test(txt(r)) && /5호/.test(txt(r)), '오늘 넣은 골 포함해서 셈: ' + txt(r));
r = K.stake.make(C({ sc: { us: 1, th: 0 } })); ok('T8', r && /5경기 무패/.test(txt(r)), txt(r));
r = K.stake.make(C({ sc: { us: 0, th: 1 } })); ok('T9', !r, '지고 있으면 무패 카드 없음');
r = K.gk.make(C({ min: 60 })); ok('T10', r && /Walker/.test(txt(r)) && /선방 4개/.test(txt(r)) && /유효 슈팅 5개/.test(txt(r)), txt(r));
r = K.gk.make(C({ min: 60, m: { date: 'today', hMen: [{ name: 'Sam Walker', saves: 2 }] } })); ok('T11', !r, '선방 3개 미만이면 없음');
r = K.lateconc.make(C({ min: 82, sc: { us: 2, th: 1 } })); ok('T12', r && /80분 이후 실점 3골/.test(txt(r)), txt(r));
r = K.lateconc.make(C({ min: 82, sc: { us: 1, th: 1 } })); ok('T13', !r, '이기고 있을 때만');
R.push({ id: 'r-part', date: '2027-09-30', home: 'Bradford', away: 'Px', mineHome: true, hs: 3, as: 0, ev: [G(0, 2)] });   // watched from 80': 1 of 3 goals in ev
r = K.first.make(C({ sc: { us: 0, th: 1 } })); ok('T14', r && /1승 1무 2패/.test(txt(r)), '중간부터 본 경기(골 일부만)는 빼고 셈: ' + txt(r));
R.push({ id: 'today|Bradford|Leyton Orient', date: 'today', home: 'Bradford', away: 'Leyton Orient', mineHome: true, hs: 0, as: 1, ev: [G(0, 3)] });
r = K.first.make(C({ sc: { us: 0, th: 1 }, m: { date: 'today', home: 'Bradford', away: 'Leyton Orient', hMen: men } })); ok('T16', r && /1승 1무 2패/.test(txt(r)), '오늘 경기 기록은 빼고 셈: ' + txt(r));
r = K.first.make(C({ sc: { us: 1, th: 0 } })); ok('T17', r && /0패/.test(txt(r)) && /진 적 없어요/.test(txt(r)), txt(r));
const all = ['gtime', 'first', 'mile', 'stake', 'gk', 'lateconc'].every(id => K[id] && K[id].cat); ok('T15', all, '카드 6장 모두 분류 있음 (설정에서 끌 수 있음)');
rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' ' + r[2])); const bad = rows.filter(r => !r[1]).length; console.log(bad ? 'FAIL ' + bad : 'OK ' + rows.length); process.exit(bad ? 1 : 0);
