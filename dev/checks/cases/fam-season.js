// 시즌 달력·시즌 넘어감 (matrix: idle-qa/case-matrix/season.md)
const { CAREER } = require('./lib');
const zeroTable = t => t.map((r, i) => Object.assign({}, r, { pos: i + 1, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0, form: '' }));
module.exports = [
  { fam: '시즌', name: '시즌 끝 → 결산 → 새 시즌 첫 경기', async run(h) {
    await h.open();
    await h.playMatch({ res: [2, 0], date: '2029-05-19', gdate: '2029-05-19' });
    h.ctl({ mode: 'idle', gdate: '2029-05-25', patch: { phase: 'review', seasonComplete: true, status: { played: 38, remaining: 0, position: 4 } } }); await h.wait(6000);
    h.noErr('S01', '시즌 끝 (결산 화면 단계) 오류 없음');
    const sw1 = await h.sweep(); h.ok('S01b', '시즌 끝 상태에서 모든 메뉴 열림', sw1.bad.length === 0, sw1.bad.join(',') + ' ' + sw1.errs.slice(0, 2).join(' | '));
    const ls1 = await h.ls('yagobi.'); const old = Object.keys(ls1).filter(k => k.endsWith('|2028/29'));
    // new season: FM resets the table, the results and the status
    const L = require(process.env.MOCK_LIVE || '../../livetest/live_v52.json');
    h.ctl({ mode: 'idle', season: '2029/30', gdate: '2029-07-03', patch: { phase: 'preseason', seasonComplete: false, status: { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, remaining: 38, form: '', winRun: 0, unbeatenRun: 0, position: 1 }, table: zeroTable(L.table), recent: [], records: { comps: [] }, months: [] } });
    await h.wait(7000);
    h.noErr('S02', '새 시즌 (프리시즌) 넘어갈 때 오류 없음');
    const ls2 = await h.ls('yagobi.'); const kept = old.filter(k => ls2[k] != null);
    h.ok('S02b', '지난 시즌 기록 (시즌별 저장) 그대로 남음', kept.length === old.length, kept.length + '/' + old.length + ' ' + old.filter(k => ls2[k] == null).join(','));
    h.ok('S02c', '경기 기록실에 지난 시즌 경기 그대로', (await h.reports()).length === 1, (await h.reports()).length);
    const sw2 = await h.sweep(); h.ok('S02d', '새 시즌 0경기 상태에서 모든 메뉴 열림', sw2.bad.length === 0, sw2.bad.join(',') + ' ' + sw2.errs.slice(0, 2).join(' | '));
    await h.playMatch({ res: [1, 0], season: '2029/30', date: '2029-08-10', gdate: '2029-08-10', opp: '리즈', patch: { phase: 'season' } });
    await h.until(async () => { const x = await h.shop(); return (x.pot || x.sea || {})['2029/30'] > 0; }, 12000);
    const sh = await h.shop(), by = sh.pot || sh.sea || {};
    h.ok('S03', '새 시즌 첫 경기 정산이 새 시즌 칸으로', by['2029/30'] > 0, JSON.stringify(by));
    h.ok('S03b', '새 시즌 첫 경기 기록 (총 2개)', (await h.reports()).length === 2, (await h.reports()).length);
    h.noErr('S03c', '오류 없음');
  } },
  { fam: '시즌', name: '달력 연도 리그 (시즌 이름 "2029")', async run(h) {
    h.ctl({ mode: 'idle', season: '2029', gdate: '2029-04-10', patch: { division: '엘리테세리엔', phase: 'season' } });
    await h.open({ boot: 6000 }); h.noErr('S04', '시즌 이름이 연도 하나 → 오류 없음');
    await h.playMatch({ res: [3, 2], season: '2029', date: '2029-04-14', gdate: '2029-04-14', patch: { division: '엘리테세리엔' } });
    h.ok('S04b', '달력 연도 리그 경기 기록·정산', (await h.reports()).length === 1 && (await h.pays()).list.length === 1);
    const sw = await h.sweep(); h.ok('S04c', '달력 연도 리그 모든 메뉴', sw.bad.length === 0, sw.bad.join(',') + ' ' + sw.errs.slice(0, 2).join(' | '));
  } },
  { fam: '시즌', name: '강등권·우승·승격 결산', async run(h) {
    for (const [id, st, out] of [['S05', { position: 19, size: 20 }, '강등'], ['S06', { position: 1, size: 20 }, '우승'], ['S07', { position: 3, size: 24 }, '플레이오프']]) {
      h.ctl({ mode: 'idle', gdate: '2029-05-25', patch: { phase: 'review', seasonComplete: true, status: Object.assign({ played: 38, remaining: 0 }, st), leagueObjective: out } });
      if (!h.pg) await h.open({ boot: 6000 }); else await h.wait(5000);
      const sw = await h.sweep(); h.ok(id, '시즌 끝 ' + out + ' (' + st.position + '위) — 모든 메뉴 오류 없음', sw.bad.length === 0, sw.bad.join(',') + ' ' + sw.errs.slice(0, 2).join(' | '));
    }
  } },
  { fam: '시즌', name: '월 바뀜 팝업 한 번', async run(h) {
    await h.open({ boot: 5000 });
    h.ctl({ mode: 'idle', gdate: '2027-11-02' }); await h.wait(6000);
    const mp = await h.lsj('yagobi.monthpop.' + CAREER, {});
    h.ok('S08', '월 바뀜 기록 (11월)', mp && mp.m === '2027-11', JSON.stringify(mp));
    const ov = await h.overlays(); h.ok('S08b', '월초에 전체 화면 팝업 1개 이하', ov.length <= 1, ov.join(','));
    await h.restart(5000); const ov2 = await h.overlays();
    h.ok('S08c', '재시작해도 월간 팝업 다시 안 뜸', !ov2.some(x => /month|mon/i.test(x)), ov2.join(','));
    h.ctl({ mode: 'idle', gdate: '2028-01-03' }); await h.wait(6000);   // FM skipped a whole month (holiday)
    const ov3 = await h.overlays(); h.ok('S08d', '두 달 건너뜀 → 팝업 몰림 없음 (1개 이하)', ov3.length <= 1, ov3.join(','));
    h.noErr('S08e', '오류 없음');
  } },
  { fam: '시즌', name: '옛 세이브 불러오기 (날짜 거꾸로)', async run(h) {
    await h.open();
    await h.playMatch({ res: [2, 0], date: '2027-10-13', gdate: '2027-10-13', opp: '노리치' });
    await h.playMatch({ res: [2, 0], date: '2027-10-20', gdate: '2027-10-20', opp: '밀월' });
    await h.playMatch({ res: [0, 1], date: '2027-10-24', gdate: '2027-10-24', opp: '리즈' });
    h.ctl({ mode: 'idle', gdate: '2027-10-22' }); await h.wait(7000);   // FM loads a save from before the Leeds match
    const r = await h.reports();
    h.ok('S09', '날짜가 거꾸로 가도 그 전 경기 (밀월) 기록은 남음', r.some(x => x.away === '밀월'), r.map(x => x.away).join(','));
    h.ok('S09b', '되돌아간 뒤 리즈전 (아직 안 한 경기) 처리 — 기록만', null, r.map(x => x.away + ' ' + x.hs + '-' + x.as).join(', '));
    await h.playMatch({ res: [3, 3], date: '2027-10-24', gdate: '2027-10-24', opp: '리즈' });
    const r2 = await h.reports(), leeds = r2.filter(x => x.away === '리즈');
    h.ok('S09c', '리즈전 다시 함 → 같은 커리어에 리즈 기록 1개, 새 점수 3-3', leeds.length === 1 && leeds[0].hs === '3' && leeds[0].as === '3', leeds.map(x => x.hs + '-' + x.as).join(', ') + ' · career=' + ((await h.data()) || {}).career);
    const log = (await h.pays()).list.filter(x => x.opp === '리즈');
    h.ok('S09d', '리즈전 다시 해도 정산 (기록 줄) 겹치지 않음', log.length === 1, log.map(x => x.sc).join(', ') + ' (되돌리기 전 정산이 남는지)');
    h.noErr('S09e', '오류 없음');
  } },
];
