// 감독·커리어·세이브 (matrix: idle-qa/case-matrix/career.md)
const { CAREER } = require('./lib');
module.exports = [
  { fam: '커리어', name: '다른 세이브로 갔다가 돌아옴 (세이브 창고)', async run(h) {
    await h.open();
    await h.playMatch({ res: [2, 1], opp: '밀월' }); await h.playMatch({ res: [1, 0], opp: '리즈', date: '2027-10-24' });
    const B = 'Brighton|2026-07-01';
    h.ctl({ mode: 'idle', career: B, club: '브라이턴', gdate: '2026-08-10', season: '2026/27' }); await h.wait(8000);
    h.ok('C01', '다른 세이브 열면 그 세이브 기록은 0개 (섞임 없음)', (await h.reports(B)).length === 0, (await h.reports(B)).length);
    await h.playMatch({ res: [4, 4], opp: '첼시', career: B, club: '브라이턴', season: '2026/27', gdate: '2026-08-16', date: '2026-08-16' });
    h.ok('C01b', '다른 세이브 경기는 그 세이브에만 기록', (await h.reports(B)).length === 1, (await h.reports(B)).length);
    h.ctl({ mode: 'idle', gdate: '2027-10-26' }); await h.wait(9000);
    const r = await h.reports();
    h.ok('C02', '원래 세이브로 돌아오면 기록 2개 그대로 (창고에서 돌아옴)', r.length === 2, r.length + ' · ' + r.map(x => x.away).join(','));
    h.ok('C02b', '원래 세이브에 첼시전 안 섞임', !r.some(x => x.away === '첼시'));
    const sh = await h.shop(); h.ok('C02c', 'Y코인 기록장에 두 세이브 경기 모두 (지갑은 하나)', null, (await h.pays()).list.map(x => x.opp).join(','));
    h.noErr('C02d', '오류 없음');
  } },
  { fam: '커리어', name: '다른 이름으로 저장 (save-as)', async run(h) {
    await h.open(); await h.playMatch({ res: [2, 1] });
    const AS = 'Test (v03)|2026-07-01';
    h.ctl({ mode: 'idle', career: AS, gdate: '2027-10-22' }); await h.wait(8000);
    const r = await h.reports(AS), r0 = await h.reports();
    h.known('C03', '"Test (v03)"로 저장 → 같은 커리어로 보고 경기 기록 이어짐', r.length + r0.length >= 1 && (r.length === 1 || (await h.data()).career === CAREER), 'v03 키 ' + r.length + '개 · 원래 키 ' + r0.length + '개 · 지금 career=' + ((await h.data()) || {}).career + ' ', '6.0.1 cons-cid-v1');
    const AS2 = 'Test 시즌2|2026-07-01';
    h.ctl({ mode: 'idle', career: AS2, gdate: '2027-10-23' }); await h.wait(8000);
    h.ok('C03b', '완전히 다른 이름 ("Test 시즌2")으로 저장 → 기록 이어지는지 (기록만)', null, '새 키 ' + (await h.reports(AS2)).length + '개 · career=' + ((await h.data()) || {}).career);
    h.noErr('C03c', '오류 없음');
  } },
  { fam: '커리어', name: '시즌 중 경질 → 무직 → 새 팀', async run(h) {
    await h.open(); await h.playMatch({ res: [0, 4] });
    h.ctl({ mode: 'idle', gdate: '2027-11-02', patch: { club: '', division: '', table: [], squad: [], recent: [], next: [], status: {}, lineup: [], formation: '', youth: null, market: null } });
    await h.wait(7000); h.noErr('C04', '경질돼서 팀 없음 (빈 데이터) → 오류 없음');
    const sw = await h.sweep(); h.ok('C04b', '팀 없을 때 모든 메뉴 열림', sw.bad.length === 0, sw.bad.join(',') + ' ' + sw.errs.slice(0, 2).join(' | '));
    h.ok('C04c', '팀 없을 때도 지난 경기 기록 그대로', (await h.reports()).length === 1);
    h.ctl({ mode: 'idle', club: '노리치', gdate: '2027-12-01', patch: { division: '챔피언십' } }); await h.wait(8000);
    h.noErr('C05', '시즌 중 새 팀 부임 → 오류 없음');
    const d = await h.data(); h.ok('C05b', '새 팀 부임 → 같은 커리어 (시작 60일 넘음)', d && d.career === CAREER, d && d.career);
    h.ok('C05c', '새 팀에서도 예전 팀 경기 기록 남음', (await h.reports()).length >= 1, (await h.reports()).length);
    const ls = await h.ls('yagobi.legend.'); h.ok('C05d', '예전 팀 레전드 기록 (클럽별) 남음', Object.keys(ls).some(k => k.includes('레이턴 오리엔트')), Object.keys(ls).join(','));
    await h.playMatch({ res: [2, 2], club: '노리치', opp: '헐 시티', date: '2027-12-05', gdate: '2027-12-05', patch: { division: '챔피언십' } });
    const r = await h.reports(); h.ok('C05e', '새 팀 첫 경기 기록 (홈 팀 이름 = 노리치)', r.some(x => x.away === '헐 시티'), r.map(x => x.home + '-' + x.away).join(','));
    h.noErr('C05f', '오류 없음');
  } },
  { fam: '커리어', name: '같은 이름 감독으로 다른 클럽 새 커리어 (시작 직후)', async run(h) {
    await h.open(); await h.playMatch({ res: [1, 0] });
    // a brand-new career with the same save name, another club, at the season's start (cid-club-v1 splits it)
    h.ctl({ mode: 'idle', club: '선덜랜드', season: '2026/27', gdate: '2026-07-05', patch: { careerSeasons: [] } }); await h.wait(9000);
    const d = await h.data();
    h.ok('C06', '새 커리어는 다른 기록 칸 (career#클럽)', d && d.career !== CAREER, d && d.career);
    h.ok('C06b', '새 커리어에 예전 경기 안 보임', d && (await h.reports(d.career)).length === 0, d && (await h.reports(d.career)).length);
    h.noErr('C06c', '오류 없음');
  } },
  { fam: '커리어', name: '처음 설치 (기록 0) + 데이터 없는 FM 첫 화면', async run(h) {
    h.ctl({ mode: 'idle', patch: { career: '', club: '', squad: [], table: [], recent: [], next: [], status: null } });
    await h.open({ boot: 6000 }); h.noErr('C07', 'FM 메인 메뉴 (세이브 안 열림) → 오류 없음');
    const sw = await h.sweep(); h.ok('C07b', '세이브 안 열림 상태에서 모든 메뉴', sw.bad.length === 0, sw.bad.join(',') + ' ' + sw.errs.slice(0, 2).join(' | '));
  } },
];
