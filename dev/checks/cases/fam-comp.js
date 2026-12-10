// 대회 종류 (matrix: idle-qa/case-matrix/competitions.md)
const COMPS = [
  ['T01', 'UEFA 챔피언스 리그', { stage: '조별 리그' }, false],
  ['T02', 'UEFA 유로파 리그', { stage: '16강 2차전', agg: '3-2' }, true],
  ['T03', 'UEFA 컨퍼런스 리그 예선', { stage: '2차 예선' }, true],
  ['T04', '커뮤니티 실드', { stage: '결승', neutral: true }, false],
  ['T05', 'FA 컵', { stage: '결승', neutral: true }, false],
  ['T06', 'EFL 트로피', { stage: '조별' }, false],
  ['T07', '챔피언십 플레이오프', { stage: '준결승 1차전' }, true],
  ['T08', 'U21 프리미어 리그 2', {}, false],
  ['T09', '클럽 친선 경기', {}, false],
];
module.exports = COMPS.map(([id, comp, rp, away]) => ({ fam: '대회', name: comp + (away ? ' (원정)' : ''), async run(h) {
  await h.open();
  await h.playMatch({ res: [2, 1], comp, away, opp: '레알 마드리드', rpatch: rp });
  await h.until(async () => (await h.pays()).list.length >= 1, 12000);
  const r = await h.reports(), sh = await h.shop(), P = await h.pays();
  h.ok(id, comp + ' 경기 기록 1개', r.length === 1, r.map(x => x.comp + ' ' + x.home + ' ' + x.hs + '-' + x.as + ' ' + x.away).join(','));
  h.ok(id + 'b', comp + ' 정산 1번 이하', P.list.length <= 1, JSON.stringify(P.list.map(x => (x.comp || x.id) + ' ' + (x.settle || ''))));
  await h.potIs(id + 'p', comp + ' 시즌 적립 한 번 몫', [P.lastAmt]);
  h.ok(id + 'c', comp + ' 정산 금액 (기록만)', null, JSON.stringify(sh.last && { base: sh.last.base, 적립: P.lastAmt || undefined, sc: sh.last.sc, res: sh.last.res }));
  const t = await h.text('body'); h.ok(id + 'd', comp + ' 화면에 NaN/undefined 없음', !/\bNaN\b|\bundefined\b/.test(t), (t.match(/.{0,25}(NaN|undefined).{0,15}/) || [''])[0]);
  h.noErr(id + 'e', comp + ' 오류 없음');
} }));
