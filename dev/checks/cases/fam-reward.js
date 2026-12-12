// Y코인·카드·업적·팝업 (matrix: idle-qa/case-matrix/rewards-popups.md)
const { CAREER, sleep } = require('./lib');
const L = require('../../livetest/live_v52.json');
module.exports = [
  { fam: '코인·카드·업적', name: '야고비 창 두 개 (본창 + 경기 중 창) 동시에 → 정산 한 번', async run(h) {
    await h.open();
    const p2 = await h.ctx.newPage(); p2.on('pageerror', e => h.errs.push('pageerror(2): ' + String(e.message || e).slice(0, 200)));
    await p2.goto(h.R.url('/?mini=1')); await sleep(2500);
    await h.playMatch({ res: [3, 0] }); await sleep(8000);
    await h.until(async () => (await h.pays()).list.length >= 1, 12000); await sleep(4000);
    const sh = await h.shop(), P = await h.pays();
    h.ok('Y01', '창 두 개여도 Y코인 정산 1번', P.list.length === 1, P.list.length + '번');
    await h.potIs('Y01p', '창 두 개여도 시즌 적립 한 번 몫', [P.lastAmt]);
    const sum = P.list.reduce((a, x) => a + (x.total || 0), 0);
    if (!P.quiet) h.ok('Y01b', '번 돈 (earned) ≥ 기본 지급 + 기록장 합계 (업적 보상은 따로)', sh.earned >= (sh.gift || 0) + sum && sh.earned - (sh.gift || 0) - sum < sum, 'earned ' + sh.earned + ' · gift ' + sh.gift + ' · 기록장 합 ' + sum);
    h.ok('Y01c', '경기 기록도 1개', (await h.reports()).length === 1);
    await p2.close(); h.noErr('Y01d', '오류 없음');
  } },
  { fam: '코인·카드·업적', name: '정산 카드 보고 있는 동안 재시작·결과 다시 옴', async run(h) {
    await h.open(); await h.playMatch({ res: [1, 0], after: 500 }); await h.until(async () => (await h.pays()).list.length >= 1, 12000); const a2 = (await h.pays()).lastAmt;
    await h.restart(1500); h.ctl(Object.assign({}, h.R.cur)); await sleep(9000);
    const P2 = await h.pays(); h.ok('Y02', '정산 직후 재시작 + 같은 결과 다시 → 정산 1번 (apply42 이중 정산 막기)', P2.list.length === 1, P2.list.length + '번');
    await h.potIs('Y02p', '정산 직후 재시작 + 같은 결과 → 시즌 적립 그대로', [a2]);
    h.noErr('Y02b', '오류 없음');
  } },
  { fam: '코인·카드·업적', name: '카드 팩·앨범', async run(h) {
    await h.open(); await h.playMatch({ res: [2, 0] });
    const c1 = await h.cards(); const keys = c1.map(c => c.k); const dup = keys.filter((k, i) => keys.indexOf(k) !== i);
    h.ok('D01', '카드 앨범에 같은 카드 두 장 없음', dup.length === 0, dup.slice(0, 3).join(','));
    await h.playMatch({ res: [0, 0], opp: '리즈', date: '2027-10-24' });
    const c2 = await h.cards(); const k2 = c2.map(c => c.k); const d2 = k2.filter((k, i) => k2.indexOf(k) !== i);
    h.ok('D02', '두 번째 경기 뒤에도 중복 카드 없음', d2.length === 0, d2.slice(0, 3).join(','));
    // a player who left (no longer in the squad) gets no new card at the next match
    const gone = L.squad[4].name; const s2 = L.squad.filter(p => p.name !== gone);
    const n0 = c2.filter(c => c.n === gone).length;
    await h.playMatch({ res: [1, 0], opp: '노리치', date: '2027-10-28', patch: { squad: s2 } });
    const c3 = await h.cards(); h.ok('D03', '떠난 선수 (' + gone + ') 새 카드 없음', c3.filter(c => c.n === gone).length === n0, n0 + ' → ' + c3.filter(c => c.n === gone).length);
    h.noErr('D03b', '오류 없음');
  } },
  { fam: '코인·카드·업적', name: '업적: 새 업적 한 번만·세이브 바꿨다 와도 다시 안 뜸', async run(h) {
    await h.open({ boot: 6000 });
    const ach = JSON.parse(JSON.stringify(L.achievements)); ach.earned.unshift({ name: '테스트 업적', detail: '케이스 점검', tier: 'gold', category: '리그', first: true });
    h.ctl({ mode: 'idle', gdate: '2027-10-22', patch: { achievements: ach } }); await sleep(7000);
    const seen = await h.lsj('yagobi.achshown.' + CAREER + '|레이턴 오리엔트|2028/29', {});
    h.ok('A01', '새 업적 기록됨', seen && seen['테스트 업적|gold'], JSON.stringify(seen).slice(0, 200));
    const alb = await h.lsj('yagobi.album.' + CAREER, []); h.ok('A01b', '앨범에 1번만', alb.filter(a => a.title === '테스트 업적').length === 1, alb.filter(a => a.title === '테스트 업적').length);
    await h.restart(6000); h.ok('A02', '재시작 → 업적 팝업 다시 안 뜸', !(await h.overlays()).some(x => /celebrate/.test(x)), (await h.overlays()).join(','));
    h.ctl({ mode: 'idle', career: 'Other|2026-07-01', club: '브라이턴', gdate: '2026-09-01', season: '2026/27' }); await sleep(7000);
    const ovO = await h.overlays();
    h.known('A04', '처음 보는 두 번째 세이브를 열 때 이미 있던 업적이 "새 업적"으로 안 뜸 (처음 설치 때처럼 조용히)', !ovO.some(x => /새 업적/.test(x)), ovO.join(','), '12-05 찾음 → 고치기 쓰레드 (checkYagobiAch quiet)');
    await h.pg.evaluate(() => { const b = [...document.querySelectorAll('button,a')].find(e => /모두 닫기/.test(e.textContent)); if (b) b.click(); }); await sleep(1500);
    h.ctl({ mode: 'idle', gdate: '2027-10-23', patch: { achievements: ach } }); await sleep(8000);
    const alb2 = await h.lsj('yagobi.album.' + CAREER, []);
    h.ok('A03', '다른 세이브 갔다 와도 "테스트 업적" 앨범 1번·다시 안 뜸', alb2.filter(a => a.title === '테스트 업적').length === 1 && !(await h.overlays()).some(x => /테스트 업적/.test(x)), alb2.filter(a => a.title === '테스트 업적').length + ' ' + (await h.overlays()).join(','));
    h.noErr('A03b', '오류 없음');
  } },
  { fam: '팝업', name: '경기 끝 팝업 겹침 (정산 + 업적 + 유스 동시에)', async run(h) {
    await h.open();
    const ach = JSON.parse(JSON.stringify(L.achievements)); ach.earned.unshift({ name: '겹침 업적', detail: 'x', tier: 'silver', category: '리그', first: true });
    const kids = ['A Kid', 'B Kid', 'C Kid'].map((n, i) => Object.assign({}, L.youth.players[0], { name: n, id: 9100 + i, age: 15, firstTeam: false, onLoan: false, track: { joined: '2027-10-19' } }));
    const n0 = (await h.reports()).length; let worst = [];
    const play = h.playMatch({ res: [2, 1], patch: { achievements: ach, youth: { players: L.youth.players.concat(kids) } }, after: 1000 });
    const t0 = Date.now(); while (Date.now() - t0 < 30000) { const o = await h.overlays(); if (o.length > worst.length) worst = o; await sleep(400); }
    await play;
    h.ok('P01', '경기 끝나고 전체 화면 팝업이 동시에 2개 이상 안 겹침', worst.length <= 1, '가장 많을 때 ' + worst.length + '개: ' + worst.join(', '));
    h.noErr('P01b', '오류 없음');
  } },
  { fam: '팝업', name: '경기 중에는 큰 팝업 안 뜸', async run(h) {
    await h.open({ boot: 4000 });
    const ach = JSON.parse(JSON.stringify(L.achievements)); ach.earned.unshift({ name: '경기 중 업적', detail: 'x', tier: 'gold', category: '리그', first: true });
    const kids = ['D Kid', 'E Kid', 'F Kid'].map((n, i) => Object.assign({}, L.youth.players[0], { name: n, id: 9200 + i, age: 15, firstTeam: false, onLoan: false, track: { joined: '2027-10-19' } }));
    h.ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.3, start: 10, gdate: '2027-11-02', patch: { achievements: ach, youth: { players: L.youth.players.concat(kids) } } });
    let worst = []; const t0 = Date.now(); while (Date.now() - t0 < 15000) { const o = await h.overlays(); if (o.length > worst.length) worst = o; await sleep(400); }
    h.ok('P02', '경기 중 (월 바뀜·업적·유스 인테이크 생겨도) 전체 화면 팝업 0개', worst.length === 0, worst.join(', ') + ' (유스 화면 미루기 = 12-06 intake-wait-v1)');
    h.noErr('P02b', '오류 없음');
  } },
];
