// comp-day-v1: which competition a match day belongs to, when its look goes on and off, and that the user's own choice always comes back.
// usage: node comp_day_test.js [live dir]
const fs = require('fs'), path = require('path'), L = process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live');
let n = 0, bad = 0; const is = (c, t, x) => { n++; if (!c) { bad++; console.log('FAIL', t, x === undefined ? '' : JSON.stringify(x)); } };
const LS = {}; global.localStorage = { getItem: k => k in LS ? LS[k] : null, setItem: (k, v) => { LS[k] = String(v); }, removeItem: k => { delete LS[k]; } };
const el = () => ({ setAttribute() { }, addEventListener() { }, remove() { }, querySelector: () => ({}), style: {} });
global.document = { getElementById: () => null, createElement: el, head: { appendChild() { } }, body: { appendChild() { shown++; } } }; let shown = 0;
const themes = []; global.window = { YG: { mods: {}, compTheme: (t, c) => themes.push(t + '/' + c) } }; const real = setTimeout; global.setTimeout = (f, t) => { const h = real(f, t); if (h.unref) h.unref(); return h; };
new Function('window', fs.readFileSync(L + '/mod-compday.js', 'utf8'))(window);
const C = window.YG.mods.compday, T = C._t;
const id = (comp, d) => T.idOf(comp, d || {}), E = { next: [{ comp: 'EFL 컵' }] }, S = { division: '라리가' }, G = { cupRuns: [{ name: 'DFB 포칼' }] }, I = { cupRuns: [{ name: '코파 이탈리아' }] };
for (const [c, d, w] of [['프리미어 리그', E, 'epl'], ['Premier League', {}, 'epl'], ['프리미어 리그', { nation: '러시아' }, ''], ['러시아 프리미어 리그', {}, ''], ['EFL 챔피언십', E, ''], ['프리미어 리그 2', E, ''], ['EFL 컵', E, 'lc'], ['Carabao Cup', {}, 'lc'], ['EFL 트로피', E, ''], ['FA 컵', E, 'fa'],
  ['FA 컵', { nation: '대한민국' }, ''], ['FA Trophy', E, ''], ['커뮤니티 실드', E, 'shield'], ['라리가', S, 'liga'], ['LALIGA EA SPORTS', {}, 'liga'], ['LaLiga 2', S, ''], ['라리가 하이퍼모션', S, ''], ['코파 델 레이', S, 'cdr'], ['분데스리가', G, 'bund'], ['2. 분데스리가', G, ''], ['오스트리아 분데스리가', {}, ''],
  ['분데스리가', { nation: '오스트리아' }, ''], ['DFB 포칼', {}, 'dfb'], ['세리에 A', I, 'seri'], ['세리에 A', { nation: '브라질' }, ''], ['세리에 B', I, ''], ['Serie A Enilive', I, 'seri'], ['코파 이탈리아', I, 'cit'], ['코파 이탈리아 세리에 C', I, ''], ['Coppa Italia', {}, 'cit'], ['UEFA 챔피언스리그', E, 'ucl'], ['챔피언스 리그', {}, 'ucl'],
  ['UEFA 유로파 리그', {}, 'uel'], ['UEFA Europa League', {}, 'uel'], ['UEFA 유로파 컨퍼런스리그', {}, 'ecl'], ['UEFA Conference League', {}, 'ecl'], ['UEFA 슈퍼컵', S, ''], ['AFC 챔피언스리그 엘리트', {}, ''], ['CAF 챔피언스리그', {}, ''], ['UEFA 여자 챔피언스리그', {}, ''], ['UEFA 유스리그', {}, ''], ['슈퍼컵', S, 'sce'], ['슈퍼컵', G, 'dsc'], ['슈퍼컵', I, 'sci'],
  ['슈퍼컵', {}, ''], ['Supercoppa Italiana', {}, 'sci'], ['프란츠 베켄바워 슈퍼컵', {}, 'dsc'], ['', {}, ''], ['친선 경기', E, '']]) is(id(c, d) === w, c + ' → ' + (w || 'none'), id(c, d));
// a day
const day = (date, comp, o) => Object.assign({ club: '우리', career: 'A', gameDate: date, division: 'EFL 챔피언십', next: comp ? [{ date, comp, opp: '상대' }] : [], recent: [] }, o);
const own = { 'yagobi.ovset': 'crst', 'yagobi.ovparts': 'ovgoal-manga ovchat-glass', 'yagobi.moments': 'win-scarf mom-star one-late' }; const reset = o => { for (const k in LS) delete LS[k]; Object.assign(LS, own, o); };
const same = () => Object.keys(own).every(k => LS[k] === own[k]);
reset(); is(C.tick(day('2028-09-20', 'UEFA 챔피언스리그')) === 'ucl', 'first match day is free'); is(LS['yagobi.ovset'] === 'nova' && LS['yagobi.ovparts'] === 'ovchat-glass', 'set on, the fan chat keeps its look', LS);
is(LS['yagobi.moments'] === 'win-novaw cup-novac save-novas mom-novam one-late', 'scenes', LS['yagobi.moments']); is(themes.pop() === 'claude-nova/', 'theme'); is(shown === 1, 'one notice', shown);
C.tick(day('2028-09-20', 'UEFA 챔피언스리그')); is(shown === 1, 'told once');
C.tick(day('2028-09-20', null, { recent: [{ date: '2028-09-20', comp: 'UEFA 챔피언스리그' }] })); is(LS['yagobi.ovset'] === 'nova', 'stays on after the match, same day');
is(C.tick(day('2028-09-21')) === '' && same() && !LS['yagobi.comp.now'], 'next day the own look is back', LS); is(themes.pop() === '/', 'own theme back');
is(C.tick(day('2028-10-04', 'UEFA 챔피언스리그')) === '' && same(), 'the second match day is not free'); is(C.tick(day('2028-10-08', '프리미어 리그', { division: '프리미어 리그' })) === 'epl', 'another competition has its own first day');
is(C.tick(day('2028-10-08', null, { career: 'B' })) === '' && same(), 'another career: back at once');
// issue 373: '다시 안 바꾸기' on the notice of a free day
reset({ 'yagobi.comp.cfg': JSON.stringify({ off: {}, nofree: 1 }) }); is(C.tick(day('2028-09-20', 'UEFA 챔피언스리그')) === '' && same(), 'no free days any more'); is(C.tick(day('2028-10-08', '프리미어 리그')) === '' && same(), 'nor of another competition');
is(T.pick({ id: 'ucl', at: 'A|2028-09-20', cfg: { on: 1, off: {}, nofree: 1 }, owned: true, ready: C.READY, tried: {} }) !== null, 'a competition the user owns still goes on');
// live match
reset(); const lm = c => ({ liveMatch: { match: { live: true, comp: c, date: '2028-09-20' } } });
is(C.tick(day('2028-09-20', 'UEFA 챔피언스리그', lm('UEFA 챔피언스리그'))) === '' && same(), 'never on during a match'); C.tick(day('2028-09-20', 'UEFA 챔피언스리그')); C.tick(day('2028-09-21', null, lm('x'))); is(LS['yagobi.ovset'] === 'nova', 'never off during a match');
const OWN = '{"sh":0,"k":{"A":1}}';
// back button, bought, off
reset(); const d0 = day('2028-09-20', 'UEFA 챔피언스리그'); C.tick(d0); C.undo(d0); is(same() && C.tick(d0) === '', 'back button holds for the day');
reset({ 'yagobi.comp.own': OWN, 'yagobi.comp.cfg': '{"on":1}' }); is(C.tick(d0) === 'ucl', 'bought and on'); C.tick(day('2028-09-21')); is(C.tick(day('2028-10-04', 'UEFA 챔피언스리그')) === 'ucl', 'bought: every match day'); is(!LS['yagobi.comp.tried'], 'no free day used');
reset({ 'yagobi.comp.own': '{"sh":0,"k":{"B":1}}', 'yagobi.comp.cfg': '{"on":1}', 'yagobi.comp.tried': '{"ucl":"x"}' }); is(C.tick(d0) === '', 'bought in another career only'); reset({ 'yagobi.comp.own': OWN }); is(C.tick(d0) === '', 'bought, switch still off'); reset({ 'yagobi.comp.cfg': '{"on":0}' }); is(C.tick(d0) === '', 'switched off: no free day either');
reset({ 'yagobi.comp.own': OWN, 'yagobi.comp.cfg': '{"on":1,"off":{"ucl":1}}' }); is(C.tick(d0) === '', 'one competition off');
reset(); is(C.tick(day('2028-09-20', 'UEFA 유로파리그')) === (C.READY.roar ? 'uel' : ''), 'a look that is not in this build is never worn'); if (!C.READY.roar) is(!LS['yagobi.comp.tried'], 'and its free day is kept');
// comp-next-v1: the look follows the next match, for a man who has the set
const ON = { 'yagobi.comp.own': OWN, 'yagobi.comp.cfg': '{"on":1}' }, UCL = 'UEFA 챔피언스리그', PL = '프리미어 리그', PD = { division: PL };
const g = (date, comp, o) => Object.assign({ date, comp, opp: '상대' }, o), at = (date, next, o) => day(date, null, Object.assign({ next }, PD, o));
reset(ON); shown = 0; is(C.tick(at('2032-04-24', [g('2032-04-24', PL), g('2032-04-27', UCL)])) === 'epl', 'match day: its own competition');
is(C.tick(at('2032-04-24', [g('2032-04-27', UCL)], { recent: [g('2032-04-24', PL)] })) === 'epl', 'match over, same day: result and paper keep the look');
is(C.tick(at('2032-04-25', [g('2032-05-01', PL), g('2032-04-27', UCL)], { recent: [g('2032-04-24', PL)] })) === 'ucl' && LS['yagobi.ovset'] === 'nova' && themes.pop() === 'claude-nova/' && shown === 2, 'next day: theme and overlays of the next match', LS);
is(C.setOf(g('2032-04-24', PL), at('2032-04-25', [g('2032-04-27', UCL)])) === 'isle' && C.setOf(g('2032-04-24', 'EFL 챔피언십'), at('2032-04-25', [])) === '', 'a late result window wears its own competition');
is(C.tick(at('2032-04-26', [g('2032-04-27', UCL)])) === 'ucl' && C.tick(at('2032-04-27', [g('2032-04-27', UCL)])) === 'ucl' && shown === 2, 'told once', shown);
is(C.tick(at('2032-04-26', [])) === 'ucl', 'a read without fixtures changes nothing'); is(C.tick(at('2032-04-28', [g('2032-05-05', UCL)])) === 'ucl' && shown === 2 && /05-05/.test(LS['yagobi.comp.now']), 'the same competition next: no second notice');
is(C.tick(at('2032-04-29', [g('2032-05-05', UCL)], { nextFriendly: g('2032-05-01', '친선 경기', { friendly: true }) })) === '' && same(), 'a friendly comes first: the own look'); is(C.tick(at('2032-05-02', [g('2032-05-05', UCL)], { nextFriendly: g('2032-07-10', '친선 경기', { friendly: true }) })) === 'ucl', 'a friendly later does not matter');
{ const x = at('2032-05-02', [g('2032-05-05', UCL), g('2032-05-08', PL)]); C.undo(x); is(same() && C.tick(at('2032-05-04', [g('2032-05-05', UCL)])) === '' && C.tick(at('2032-05-05', [g('2032-05-05', UCL)])) === '', 'back button holds until that match'); is(C.tick(at('2032-05-06', [g('2032-05-08', PL)])) === 'epl', 'and the next one changes again'); }
is(C.tick(at('2032-05-09', [])) === '' && same(), 'season over: the own look'); C.tick(at('2032-05-10', [g('2032-05-12', UCL)])); is(C.tick(at('2032-05-10', [g('2032-05-12', UCL)], { career: 'B' })) === '' && same(), 'another career without the set');
reset(ON); is(C.tick(at('2032-04-25', [g('2032-04-27', 'EFL 트로피')])) === '' && same(), 'unknown competition'); is(C.tick(at('2032-04-25', [g('2032-04-27', UCL)], lm(PL))) === '', 'never on during a match'); LS['yagobi.comp.cfg'] = '{"on":0}'; is(C.tick(at('2032-04-25', [g('2032-04-27', UCL)])) === '', 'switched off');
reset(); is(C.tick(at('2032-04-25', [g('2032-04-27', UCL)])) === '' && same() && !LS['yagobi.comp.tried'], 'not bought: no early change, the free day is not spent'); is(C.tick(at('2032-04-27', [g('2032-04-27', UCL)])) === 'ucl', 'and is there on the match day'); is(C.tick(at('2032-04-28', [g('2032-05-05', UCL)])) === '' && same(), 'the day after it is over');
// occasion-v1: one competition alone, the rival, winter and the one free match
{ const OO = o => ({ 'yagobi.comp.own': JSON.stringify({ sh: 0, k: {}, o: { A: o } }), 'yagobi.comp.cfg': '{"on":1}', 'yagobi.comp.tried': '{"ucl":"x","epl":"x"}' }), RV = { rivals: ['앙숙'] }, m = (date, opp, comp) => g(date, comp || 'EFL 챔피언십', { opp });
  reset(OO('ucl')); is(C.tick(at('2032-04-25', [g('2032-04-27', UCL)])) === 'ucl', 'one competition bought: early like the big set'); is(C.tick(at('2032-04-28', [g('2032-05-01', PL)])) === '' && same(), 'and only that one'); is(C.now() === '', 'none on');
  reset(OO('duel')); is(C.tick(at('2032-04-25', [m('2032-04-27', '앙숙')], RV)) === '' && same(), 'rival: not before the day'); const rd = at('2032-04-27', [m('2032-04-27', '앙숙')], RV);
  is(C.tick(rd) === '@duel' && LS['yagobi.ovset'] === 'duel' && /win-duelw cup-duelc save-duels mom-duelm/.test(LS['yagobi.moments']) && themes.pop() === '/', 'rival day: overlays only', LS); is(C.now() === '' && C.wearing() === '@duel', 'no competition is named');
  is(C.tick(at('2032-04-27', [], Object.assign({ recent: [m('2032-04-27', '앙숙')] }, RV))) === '@duel', 'match over, same day'); is(C.setOf(m('2032-04-27', '앙숙'), rd) === 'duel', 'its result window'); is(C.tick(at('2032-04-28', [m('2032-05-01', '남')], RV)) === '' && same(), 'back the next day');
  reset(OO('duel')); is(C.tick(at('2032-04-27', [m('2032-04-27', '남')], RV)) === '' && same(), 'no rival, no look'); C.tick(rd); C.undo(rd); is(same() && C.tick(rd) === '', 'back button holds'); reset(OO('duel')); LS['yagobi.comp.cfg'] = '{"on":0,"occ":{"duel":0}}'; is(C.tick(rd) === '', 'switch off');
  reset(OO('duel')); LS['yagobi.comp.cfg'] = '{"on":0}'; is(C.tick(rd) === '@duel', 'the competition switch does not turn it off'); reset(); is(C.tick(rd) === '', 'not bought');
  // occasion-sets-v2: a cup final, and the season's first league match
  const st = (stage, comp) => at('2032-05-20', [m('2032-05-20', '남', comp || 'EFL 트로피')].map(x => Object.assign(x, { stage })));
  reset(OO('medal')); is(C.tick(st('결승')) === '@medal' && LS['yagobi.ovset'] === 'medal' && /win-medalw cup-medalc save-medals mom-medalm/.test(LS['yagobi.moments']) && LS['yagobi.ovparts'] === 'ovchat-glass', 'cup final: every single piece it draws gives way', LS);
  is(C.tick(at('2032-05-21', [m('2032-08-08', '남')])) === '' && same(), 'the mix is back exactly the next day', LS);
  for (const x of ['준결승', '준결승 2차전', '8강', 'Semi Final', '결승 토너먼트 1라운드', '']) { reset(OO('medal')); is(C.tick(st(x)) === '' && same(), 'no final: ' + x); } reset(OO('medal')); is(C.tick(st('Final')) === '@medal', 'English');
  reset(OO('medal ucl')); is(C.tick(st('결승', UCL)) === '@medal', 'the final goes before the competition');
  const op = (n, o) => at('2032-08-08', [Object.assign(m('2032-08-08', '앙숙', PL), { league: true })], Object.assign({ status: { played: n } }, RV, o));
  reset(OO('debut duel')); is(C.tick(op(0)) === '@debut' && LS['yagobi.ovset'] === 'debut', 'first league match, before the rival'); is(C.tick(at('2032-08-08', [], { status: { played: 1 }, recent: [Object.assign(m('2032-08-08', '앙숙', PL), { league: true })] })) === '@debut', 'also when it is over');
  is(C.tick(at('2032-08-09', [m('2032-08-15', '남', PL)], { status: { played: 1 } })) === '' && same(), 'next day'); is(C.tick(op(1)) === '@duel', 'the second one is not'); reset(OO('debut')); is(C.tick(op(1)) === '' && C.tick(op(undefined)) === '' && C.tick(at('2032-08-08', [m('2032-08-08', '남', 'EFL 트로피')], { status: { played: 0 } })) === '' && same(), 'later rounds, no count, a cup match before the league');
  reset(); is(C.tick(op(0)) !== '@debut' && C.tick(st('결승')) === '', 'not bought');
  // set-takes-all-v1: a set that dresses the fan chat takes the chat frame too, one that does not leaves it
  { const Y = window.YG; Y.state = { data: at('2032-04-20', [m('2032-04-22', '남')]) }; reset(); C.trialStart('manga', '만화'); is(LS['yagobi.ovparts'] === '' && LS['yagobi.moments'] === own['yagobi.moments'], 'chat frame gives way to a chat set', LS); C.undo(Y.state.data); is(same(), 'and is back'); C.trialStart('folio', '폴리오'); is(LS['yagobi.ovparts'] === 'ovchat-glass', 'a set without a chat look leaves it'); C.undo(Y.state.data); is(same(), 'back again'); delete Y.state; }
  reset(OO('frost')); is(C.tick(at('2032-12-26', [m('2032-12-26', '남')])) === '@frost' && LS['yagobi.ovset'] === 'frost', 'December match'); is(C.tick(at('2033-01-01', [m('2033-01-01', '남')])) === '@frost', 'January'); is(C.tick(at('2033-01-02', [m('2033-01-08', '남')])) === '' && same(), 'back');
  is(C.tick(at('2033-02-01', [m('2033-02-01', '남')])) === '', 'not in February'); reset(OO('frost ucl')); is(C.tick(at('2032-12-08', [m('2032-12-08', '남', UCL)])) === 'ucl', 'an owned competition comes before winter'); reset(OO('frost')); delete LS['yagobi.comp.tried']; is(C.tick(at('2032-12-08', [m('2032-12-08', '남', UCL)])) === '@frost' && !LS['yagobi.comp.tried'], 'a free first day does not, and is kept');
  const Y = window.YG, on = d => { Y.state = { data: d }; return d; };
  reset(); on(at('2032-04-24', [m('2032-04-27', '남'), m('2032-05-01', '남')], { recent: [m('2032-04-24', '남')] })); is(C.trialStart('manga', '만화 한 컷') && LS['yagobi.ovset'] === 'manga' && LS['yagobi.moments'] === own['yagobi.moments'] && C.trialNow() === 'manga', 'free match: on at once, a set without scenes keeps the worn ones', LS);
  is(C.tick(on(at('2032-04-27', [m('2032-04-27', '남')]))) === '@try' && C.tick(on(at('2032-04-27', [m('2032-05-01', '남')], { recent: [m('2032-04-27', '남')] }))) === '@try', 'match day, before and after'); is(C.tick(on(at('2032-04-28', [m('2032-05-01', '남')]))) === '' && same() && !LS['yagobi.comp.try'], 'over the next day'); is(!C.trialStart('manga', '만화 한 컷') && C.trialUsed('manga'), 'once per set');
  is(C.trialStart('crst', '엠블럼') && /win-crstw/.test(LS['yagobi.moments']), 'another set'); is(C.trialStart('duel', '라이벌전') && LS['yagobi.ovset'] === 'duel', 'a second one replaces the first'); C.undo(Y.state.data); is(same() && !LS['yagobi.comp.try'], 'back button ends it');
  reset(); on(Object.assign(at('2032-04-24', [m('2032-04-27', '남')]), lm(PL))); C.trialStart('manga', '만화 한 컷'); is(same() && C.tick(on(at('2032-04-25', [m('2032-04-27', '남')]))) === '@try', 'never during a match: it begins after it'); is(C.tick(on(at('2032-04-25', [m('2032-04-27', '남')], { career: 'B' }))) === '' && same(), 'another career ends it'); delete Y.state; }
// jacob 12-26 14:55 KST: 2032-05-09, the last match was the second leg in Europe, the next one is a league match a week away. The look goes back to the league from the day after.
{ const fin = g('2032-05-29', UCL), lg = g('2032-05-16', PL), psg = g('2032-05-05', UCL), after = { recent: [psg] }; reset(ON); is(C.tick(at('2032-05-05', [psg, lg, fin])) === 'ucl' && C.tick(at('2032-05-05', [lg, fin], after)) === 'ucl' && LS['yagobi.ovset'] === 'nova', 'the evening in Europe keeps its look');
  for (const D of ['2032-05-06', '2032-05-09', '2032-05-15', '2032-05-16']) is(C.tick(at(D, [fin, lg], after)) === 'epl' && LS['yagobi.ovset'] === 'isle', 'back to the league, app and overlays: ' + D, LS); is(themes.pop() === 'claude-epl/', 'league theme');
  reset(ON); is(C.tick(at('2032-05-09', [lg, fin], after)) === 'epl', 'also when the app is opened only then'); is(C.tick(at('2032-05-17', [fin], { recent: [lg] })) === 'ucl', 'and on to the final after the league match'); }
for (const k in LS) delete LS[k]; C.tick(d0); C.tick(day('2028-09-21')); is(!Object.keys(own).some(k => k in LS), 'nothing worn before: nothing left behind', LS);
is(Object.values(C.COMP).every(c => /^[a-z]{2,10}$/.test(c[2])) && new Set(Object.values(C.COMP).map(c => c[2])).size === 16, 'sixteen looks, sixteen set ids');
console.log((n - bad) + '/' + n + ' ok'); process.exit(bad ? 1 : 0);
