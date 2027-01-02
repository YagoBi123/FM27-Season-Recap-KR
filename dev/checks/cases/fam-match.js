// 경기 결과 경우의 수 (matrix: idle-qa/case-matrix/match.md)
const { CAREER } = require('./lib');
const BAD = /\bNaN\b|\bundefined\b|\[object Object\]|Infinity/;
async function junk(h) { const t = await h.text('body'); const m = t.match(new RegExp('.{0,30}(' + BAD.source + ').{0,20}')); return m ? m[0].replace(/\n/g, ' ') : ''; }
async function oneMatch(h, id, title, o, expect) {
  await h.playMatch(o);
  await h.until(async () => (await h.pays()).list.some(x => x.opp === (o.opp || '밀월')), 12000); await h.wait(3000);   // 정산 lands ~5 s after full time; then make sure no 2nd one follows
  const reps = await h.reports(), sh = await h.shop(), last = reps[0] || {}, P = await h.pays();
  const log = P.list.filter(x => x.opp === (o.opp || '밀월'));
  h.ok(id + 'a', title + ' — 경기 기록 1개', reps.length === 1, '기록 ' + reps.length + '개 · ' + (last.hs + '-' + last.as));
  h.ok(id + 'b', title + ' — Y코인 정산 1번', log.length === 1, '정산 ' + log.length + '번 ' + JSON.stringify(log.map(x => x.sc + ' ' + x.settle)));
  await h.potIs(id + 'p', title + ' — 시즌 적립(pot) = 이 경기 한 번 몫', [P.lastAmt]); h.amt1 = P.lastAmt;
  if (expect) expect(reps, sh, log);
  const j = await junk(h); h.ok(id + 'c', title + ' — 화면에 NaN/undefined 없음', !j, j);
  h.noErr(id + 'd', title + ' — 오류 없음');
}
module.exports = [
  { fam: '경기', name: '보통 승리 2-1 + 재시작·같은 결과 다시 옴', async run(h) {
    await h.open(); await oneMatch(h, 'M01', '홈 2-1 승', { res: [2, 1] });
    const packs = (await h.shop()).packAt; await h.restart(5000);
    h.ok('M02', '경기 끝나고 야고비 재시작 → 기록·정산 그대로 1개', (await h.reports()).length === 1 && (await h.pays()).list.length === 1, (await h.reports()).length + '/' + (await h.pays()).list.length);
    h.ok('M02b', '재시작해도 정산 카드·업적 팝업이 다시 안 뜸', (await h.overlays()).length === 0, (await h.overlays()).join(','));
    h.ctl(Object.assign({}, h.R.cur, { mode: 'idle' })); await h.wait(5000);   // FM sends the same day again (new version, same result)
    h.ok('M03', '같은 결과가 다시 와도 중복 기록·정산 없음', (await h.reports()).length === 1 && (await h.pays()).list.length === 1);
    await h.potIs('M03p', '재시작·같은 결과 다시 와도 시즌 적립 그대로 (두 번 안 쌓임)', [h.amt1]);
    h.ok('M03b', '카드 팩 한 번만', (await h.shop()).packAt === packs, packs);
    h.noErr('M03c', '오류 없음');
  } },
  { fam: '경기', name: '0-0 무승부', async run(h) { await h.open(); await oneMatch(h, 'M04', '0-0 무', { res: [0, 0], }, (r) => h.ok('M04e', '0-0 기록 점수 0-0', r[0] && r[0].hs === '0' && r[0].as === '0', r[0] && r[0].hs + '-' + r[0].as)); } },
  { fam: '경기', name: '0-3 패배', async run(h) { await h.open(); await oneMatch(h, 'M05', '0-3 패', { res: [0, 3] }, (r, sh, log) => h.ok('M05e', '패배 정산 = 0-3 패', sh.last && sh.last.sc === '0-3' && sh.last.res === 'l', sh.last && sh.last.sc + ' ' + sh.last.res)); } },
  { fam: '경기', name: '7-0 대승', async run(h) { await h.open(); await oneMatch(h, 'M06', '7-0 대승', { res: [7, 0] }); } },
  { fam: '경기', name: '원정 1-3 패', async run(h) {
    await h.open();
    await oneMatch(h, 'M07', '원정 1-3 패', { res: [1, 3], away: true }, (r, sh, log) => {
      h.ok('M07e', '원정 경기 = 우리 1골 상대 3골로 기록', r[0] && r[0].mineHome === false && r[0].hs === '3' && r[0].as === '1', r[0] && (r[0].home + ' ' + r[0].hs + '-' + r[0].as + ' ' + r[0].away));
      h.ok('M07f', '원정 패배 정산 = 패배', sh.last && sh.last.res === 'l', JSON.stringify(sh.last && { sc: sh.last.sc, res: sh.last.res, home: sh.last.home }));
    });
  } },
  { fam: '경기', name: '컵 승부차기 승', async run(h) {
    await h.open();
    await oneMatch(h, 'M08', 'FA컵 1-1 승부차기 승', { res: [1, 1], comp: 'FA 컵', mpatch: { period: '승부차기' }, rpatch: { res: 'D', penWin: true, stage: '3라운드' } }, (r, sh) => {
      h.ok('M08e', '승부차기 승 = 정산이 "무"가 아니라 진출로', sh.last && sh.last.res !== 'd', JSON.stringify(sh.last && { sc: sh.last.sc, res: sh.last.res, base: sh.last.base }));
    });
  } },
  { fam: '경기', name: '컵 승부차기 패', async run(h) {
    await h.open();
    await oneMatch(h, 'M09', 'EFL컵 2-2 승부차기 패', { res: [2, 2], comp: 'EFL 컵', mpatch: { period: '승부차기' }, rpatch: { res: 'D', penLoss: true, stage: '2라운드' } }, (r, sh) => {
      h.ok('M09e', '승부차기 패 = 정산이 탈락(패)로', sh.last && sh.last.res !== 'd' && sh.last.res !== 'w', JSON.stringify(sh.last && { sc: sh.last.sc, res: sh.last.res }));
    });
  } },
  { fam: '경기', name: '경기 중단(취소) 뒤 재경기', async run(h) {
    await h.open();
    h.ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.04, start: 0 }); await h.wait(3000);   // to ~50'
    h.ctl({ mode: 'idle' }); await h.wait(6000);   // match vanished: no result in recent
    const r10 = await h.reports();
    h.ok('M10', '중단된 경기 (결과 없음) = 정산 없음', (await h.pays()).list.length === 0, (await h.pays()).list.length);
    h.ok('M10a', '중단된 경기 = 끝난 경기처럼 기록되지 않음', r10.length === 0 || r10.every(x => x.partial || x.unfinished || x.abandoned), JSON.stringify(r10.map(x => ({ sc: x.hs + '-' + x.as, min: x.min || x.minute || (x.pts && x.pts.length), keys: Object.keys(x).slice(0, 30).join(',') }))));
    const ov = await h.overlays(); h.ok('M10b', '중단 뒤 화면이 경기 중 상태로 안 멈춤', !(await h.pg.evaluate(() => !!document.querySelector('.live-on, body.live, body.inmatch'))), ov.join(','));
    h.noErr('M10c', '오류 없음');
    await h.playMatch({ res: [1, 0] });   // FM save reloaded, the same match played again to the end
    const r10d = await h.reports();
    h.ok('M10d', '같은 경기를 처음부터 다시 함 → 기록 1개, 최종 1-0', r10d.length === 1 && r10d[0].hs === '1' && r10d[0].as === '0', r10d.map(x => x.hs + '-' + x.as).join(', '));
    h.ok('M10f', '다시 한 경기 정산 1번', (await h.pays()).list.length === 1, (await h.pays()).list.length);
    h.noErr('M10e', '오류 없음');
  } },
  { fam: '경기', name: '야고비 꺼진 채로 경기 → 끝난 뒤 켬', async run(h) {
    h.ctl({ mode: 'idle', res: [3, 1] }); await h.open({ boot: 9000 });
    const r = await h.reports(), sh = await h.shop(), P11 = await h.pays();
    h.ok('M11', '꺼져 있던 동안의 경기 → 켜면 기록 1개', r.length === 1, r.length);
    h.ok('M11b', '꺼져 있던 동안의 경기 → 정산 1번 (두 번 아님)', P11.list.length <= 1, P11.list.length + ' ' + JSON.stringify(P11.list));
    if (P11.list.length) await h.potIs('M11p', '꺼져 있던 경기 시즌 적립 한 번 몫', [P11.lastAmt]); const a11 = P11.lastAmt;
    await h.restart(6000); h.ok('M11c', '한 번 더 켜도 그대로', (await h.reports()).length === 1 && (await h.pays()).list.length <= 1);
    if (a11) await h.potIs('M11e', '한 번 더 켜도 시즌 적립 그대로', [a11]);
    h.noErr('M11d', '오류 없음');
  } },
  { fam: '경기', name: '하프타임에 야고비 재시작', async run(h) {
    await h.open();
    h.ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.08, start: 0 }); await h.wait(4500);   // ~half-time
    await h.restart(2500);
    await h.wait(5500); h.ctl({ mode: 'idle', res: [2, 1] }); await h.wait(8000);
    h.ok('M12', '경기 중 재시작해도 기록 1개', (await h.reports()).length === 1, (await h.reports()).length);
    h.ok('M12b', '경기 중 재시작해도 정산 1번', (await h.pays()).list.length === 1, (await h.pays()).list.length);
    h.noErr('M12c', '오류 없음');
  } },
  { fam: '경기', name: '연달아 두 경기', async run(h) {
    await h.open();
    await h.playMatch({ res: [2, 0], opp: '밀월', date: '2027-10-20' }); await h.until(async () => (await h.pays()).list.length >= 1, 12000); const a1 = (await h.pays()).lastAmt;
    await h.playMatch({ res: [1, 1], opp: '리즈', date: '2027-10-24' });
    await h.until(async () => { const x = await h.shop(); return x.last && x.last.opp === '리즈' && (await h.pays()).list.length === 2; }, 15000);   // the 2nd 정산 can land a few seconds late on a busy machine
    const r = await h.reports(), sh = await h.shop(), P13 = await h.pays();
    await h.potIs('M13p', '두 경기 시즌 적립 = 두 경기 몫 합', [a1, P13.lastAmt]);
    h.ok('M13', '두 경기 = 기록 2개', r.length === 2, r.map(x => x.away + ' ' + x.hs + '-' + x.as).join(', '));
    h.ok('M13b', '두 경기 = 정산 2번', P13.list.length === 2, P13.list.map(x => x.opp + ' ' + x.sc).join(', '));
    h.ok('M13c', '두 번째 정산이 리즈 1-1', sh.last && sh.last.opp === '리즈' && sh.last.sc === '1-1', sh.last && sh.last.opp + ' ' + sh.last.sc);
    h.noErr('M13d', '오류 없음');
  } },
  { fam: '경기', name: '친선 경기', async run(h) {
    await h.open();
    await h.playMatch({ res: [4, 0], opp: '로컬 FC', comp: '친선 경기' });
    const r = await h.reports(), sh = await h.shop(), P14 = await h.pays();
    h.ok('M14', '친선 경기 기록 남음 (경기 기록실)', r.length === 1, r.length);
    h.ok('M14b', '친선 경기 정산 규칙 (기록만: 지금 공개판 동작)', null, JSON.stringify(P14.quiet ? { 적립: P14.lastAmt, last: sh.last && sh.last.opp } : P14.list.map(x => x.comp + ' ' + x.settle)));
    h.noErr('M14c', '오류 없음');
  } },
  { fam: '경기', name: '통계가 0이거나 비어 있음', async run(h) {
    await h.open();
    await h.playMatch({ res: [0, 0], mpatch: { hStats: { ExpectedGoals: 0, TotalShots: 0, TotalPossession: 0 }, aStats: {} }, lpatch: { hStats: {}, aStats: {}, potm: null, potmRating: null, att: null, scorers: '' } });
    const j = await junk(h); h.ok('M15', '슈팅 0·xG 0·점유 0·관중 없음 → NaN 없음', !j, j);
    for (const v of ['matches', 'game', 'stats']) { await h.pg.evaluate(v => { const e = document.querySelector('[data-view="' + v + '"]'); if (e) e.click(); }, v); await h.wait(600); const j2 = await junk(h); h.ok('M15-' + v, v + ' 화면에 NaN/undefined 없음', !j2, j2); }
    h.noErr('M15z', '오류 없음');
  } },
  { fam: '경기', name: '퇴장 여러 명·교체 5명', async run(h) {
    await h.open();
    await h.playMatch({ res: [1, 2], mpatch: { hMen: [{ name: 'Dane Scarlett', rating: 6.1, red: true }, { name: 'Omar Beckles', rating: 5.9, red: true }, { name: 'Theo Archibald', rating: 6.4, yellow: true }] } });
    h.ok('M16', '우리 선수 2명 퇴장 경기 기록', (await h.reports()).length === 1);
    h.noErr('M16b', '오류 없음');
  } },
];
