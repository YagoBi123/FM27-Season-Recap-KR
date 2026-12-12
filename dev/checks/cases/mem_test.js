// cohist-v1 (jacob 12-11 '위에 정보랑 비서 말도 더 늘려' · '몇시즌해도 새롭게'): career memory over many seasons, no browser.
// A seeded 5-season career (46 league + cups a season); for every match of the last 2 seasons the strip asks 2 cards and the 비서 2 lines.
// Checks: the same fact never comes back within 38 matches; the strip/비서 text overlap with the previous 10 matches stays low;
// enough different kinds show up; escape-safe text; no throw. usage: node mem_test.js <live dir>
const fs = require('fs'), path = require('path'), vm = require('vm');
const LIVE = process.argv[2]; const src = fs.readFileSync(path.join(LIVE, 'mod-cohist.js'), 'utf8');
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const OPP = ['사우스햄튼', '레딩', '블랙풀', '위건', '레스터', '허더즈필드', '레이턴 오리엔트', '맨스필드', '플리머스', '버턴 앨비언', '셰필드 웬즈데이', '노츠 카운티', 'MK 돈스', '스톡포트', '반즐리', '찰턴', '피터버러', '링컨', '엑시터', '위컴', '버밍엄', '볼턴', '포트 베일'];
const SEAS = ['2023/24', '2024/25', '2025/26', '2026/27', '2027/28'], CLUB = '브래드포드 시티';
const LOG = []; let day0 = Date.parse('2023-08-05');
SEAS.forEach((s, si) => { for (let i = 0; i < 52; i++) { const t = new Date(day0 + (si * 365 + i * 5) * 864e5).toISOString().slice(0, 10); const gf = Math.floor(rnd() * 4), ga = Math.floor(rnd() * 3); LOG.push({ date: t, opp: OPP[(i * 7 + si * 3) % OPP.length], gf, ga, res: gf > ga ? 'W' : gf === ga ? 'D' : 'L', home: i % 2 === 0, comp: i >= 46 ? 'FA컵' : (si >= 4 ? 'EFL 챔피언십' : 'EFL 리그 원'), club: CLUB, season: s, lg: i < 46 }); } });
const NAMES = ['Will Swan', 'Andy Cook', 'Tyreik Wright', 'Bobby Pointon', 'Alex Pattison', 'Ciaran Kelly', 'Kurtis Hendrie', 'Callum Devlin', 'Jamie Walker', 'Sam Baldwin', 'Joe Neufville'];
const LG = NAMES.map((n, i) => { const rows = {}; const seasons = SEAS.slice(i % 3, 4); seasons.forEach(s => rows[s] = [30 + Math.floor(rnd() * 16), i < 4 ? 6 + Math.floor(rnd() * 10) : Math.floor(rnd() * 3), Math.floor(rnd() * 6), 6.8]); return { n, k: 'n' + n, seasons, rows }; });
const store = {}; let errs = [];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let NOW = 0; // index of the match being played
const ctx = { window: {}, console };
ctx.window.YG = {};
ctx.window.YG_COH = () => ({
  recordMatches: () => LOG.slice(0, NOW + 1), lgAll: () => LG, perfAll: () => ({ games: LOG.slice(0, NOW).map(g => ({ opp: g.opp, ps: g.gf ? [{ n: NAMES[(g.date.charCodeAt(9)) % 4], g: 1 }] : [] })) }),
  careerKey: (d, w) => 'yagobi.' + w + '.bfd', loadJson: (k, f) => (k in store ? JSON.parse(store[k]) : f), saveJson: (k, v) => { store[k] = JSON.stringify(v); },
  esc, cleanName: s => String(s || '').trim(), lastName: s => String(s || '').split(' ').pop(), mcId: m => m.home + '|' + m.away + '|' + m.date, isFriendlyComp: c => /친선/.test(c || ''), diag: (k, e) => errs.push(k + ' ' + e)
});
vm.createContext(ctx); vm.runInContext(src, ctx);
const CH = ctx.window.YG.coHist; const rows = []; const ok = (id, c, msg) => rows.push([id, !!c, msg]);
const lastUse = {}; let gapBad = [], kinds = {}, perMatch = [], sayPer = [], nCards = 0, nSay = 0, escBad = 0, thrown = 0;
const start = LOG.length - 104;
for (NOW = start; NOW < LOG.length; NOW++) {
  const g = LOG[NOW], mh = g.home, m = { home: mh ? CLUB : g.opp, away: mh ? g.opp : CLUB, date: g.date, hMen: [], aMen: [] };
  const men = NAMES.map(n => ({ name: n })); if (mh) m.hMen = men; else m.aMen = men;
  const sea = g.season, cur = LOG.filter(x => x.season === sea && x.date < g.date);
  const d = { club: CLUB, season: sea, gameDate: g.date, careerSeasons: [{ club: CLUB, season: '2026/27', tone: 'up', pos: 2 }], squad: NAMES.map((n, i) => ({ name: n, goals: i < 4 ? Math.floor(cur.length / (5 + i)) : 0, apps: cur.length, keeper: n === 'Sam Baldwin' })) };
  const texts = [], says = [];
  try {
    for (let i = 0; i < 2; i++) { const c = CH.strip(d, m, mh, t => t); if (c) { nCards++; texts.push(c.t + '|' + c.l1); (lastUse[c._mem] != null && NOW - lastUse[c._mem] < 38) && gapBad.push(c._mem); lastUse[c._mem] = NOW; kinds[c._mem.split(':')[0]] = 1; if (/&amp;amp;|undefined|NaN|null/.test(c.t + c.l1 + c.l2)) escBad++; } }
    for (let i = 0; i < 2; i++) { const s = CH.say(d, m, mh); if (s) { nSay++; texts.push(s.text.replace(/\d+/g, '#')); says.push(s.text.replace(/\d+/g, '#')); (lastUse[s.key] != null && NOW - lastUse[s.key] < 38) && gapBad.push(s.key); lastUse[s.key] = NOW; kinds[s.kind] = 1; if (/undefined|NaN|null|\(는\)|\(가\)/.test(s.text)) escBad++; } }
  } catch (e) { thrown++; errs.push(String(e && e.stack || e)); }
  perMatch.push(texts); sayPer.push(says);
}
// overlap: share of a match's texts (numbers as #) already seen in the previous 10 matches
let worst = 0; for (let i = 10; i < perMatch.length; i++) { const P = new Set([].concat(...perMatch.slice(i - 10, i)).map(t => t.replace(/\d+/g, '#'))); const T = perMatch[i].map(t => t.replace(/\d+/g, '#')); if (T.length >= 2) { const o = T.filter(t => P.has(t)).length / T.length; worst = Math.max(worst, o); } }
let worstC = 0; for (let i = 10; i < sayPer.length; i++) { const P = new Set([].concat(...sayPer.slice(i - 10, i))); const T = sayPer[i]; if (T.length) worstC = Math.max(worstC, T.filter(t => P.has(t)).length / T.length); }
const avg = (nCards + nSay) / perMatch.length;
ok('M1', !thrown && !errs.length, '오류 없음 ' + errs.slice(0, 2).join(' | '));
ok('M2', !gapBad.length, '같은 기억 거리가 38경기 안에 다시 안 나옴 (' + gapBad.slice(0, 4).join(', ') + ')');
ok('M3', Object.keys(kinds).length >= 8, '기억 종류 ' + Object.keys(kinds).length + '가지: ' + Object.keys(kinds).join(' '));
ok('M4', avg >= 1.5, '경기당 기억 카드+비서 말 ' + avg.toFixed(2) + '개 (카드 ' + nCards + ' · 비서 ' + nSay + ' / ' + perMatch.length + '경기)');
ok('M5', worst < 0.5, '10경기 기준 겹침 최악 ' + Math.round(worst * 100) + '%');
ok('M7', worstC < 0.5, '비서 기억 말만: 10경기 기준 겹침 최악 ' + Math.round(worstC * 100) + '%');
ok('M6', !escBad, '깨진 글자 없음 (' + escBad + ')');
rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' ' + r[2])); console.log(rows.every(r => r[1]) ? 'OK ' + rows.length : 'FAIL');
if (process.argv[3] === '--dump') perMatch.slice(-6).forEach((t, i) => console.log('#' + i, t.join(' ¦ ')));
if (process.argv[3] === '--why') { for (let i = 10; i < perMatch.length; i++) { const P = new Set([].concat(...perMatch.slice(i - 10, i)).map(t => t.replace(/\d+/g, '#'))); const T = perMatch[i].map(t => t.replace(/\d+/g, '#')); const o = T.filter(t => P.has(t)); if (T.length >= 2 && o.length / T.length >= 0.5) console.log(i, o.join(' ¦ '), '/', T.length); } }
