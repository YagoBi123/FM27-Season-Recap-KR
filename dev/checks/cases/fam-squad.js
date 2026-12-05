// 선수단: 부상·출장 정지·계약·약속·유스 인테이크·이름 (matrix: idle-qa/case-matrix/squad.md). 이적은 welcome-farewell.md.
const { CAREER } = require('./lib');
const L = require('../../livetest/live_v52.json');
const sq = L.squad.map(p => Object.assign({}, p));
async function sweepOk(h, id, title) { const sw = await h.sweep(); h.ok(id, title, sw.bad.length === 0, sw.bad.join(',') + ' ' + sw.errs.slice(0, 2).join(' | ')); }
module.exports = [
  { fam: '선수단', name: '부상: 시작·긴 부상·끝남·모르는 선수', async run(h) {
    await h.open({ boot: 5000 });
    const inj = [{ player: sq[3].name, what: '전방 십자인대 파열', duration: '8~9개월', days: 260 }, { player: 'Unknown Youth', what: '감기', duration: '며칠', days: 2 }, { player: sq[5].name, what: '', duration: '', days: null }];
    h.ctl({ mode: 'idle', gdate: '2027-10-21', patch: { injuries: inj } }); await h.wait(6000);
    const il = await h.lsj('yagobi.injlog.' + CAREER, {});
    h.ok('I01', '시즌 아웃 부상 기록 시작', il.open && il.open[sq[3].name], JSON.stringify(il.open && il.open[sq[3].name]));
    h.noErr('I01b', '선수단에 없는 선수 부상·빈 부상 이름 → 오류 없음');
    await sweepOk(h, 'I01c', '부상 3명 상태에서 모든 메뉴');
    h.ctl({ mode: 'idle', gdate: '2028-07-10', patch: { injuries: [] } }); await h.wait(6000);
    const il2 = await h.lsj('yagobi.injlog.' + CAREER, {});
    h.ok('I02', '부상 다 나으면 열린 부상 0개 (끝남으로)', !il2.open || !il2.open[sq[3].name], JSON.stringify(Object.keys(il2.open || {})) + ' closed ' + JSON.stringify(il2.done || il2.closed || il2.hist || '').slice(0, 120));
    h.noErr('I02b', '오류 없음');
  } },
  { fam: '선수단', name: '경기 중 부상 → 경기 뒤 부상 목록', async run(h) {
    await h.open();
    await h.playMatch({ res: [1, 1], mpatch: { hMen: [{ name: sq[2].name, rating: 6.2, injured: true, off: 30 }] }, patch: { injuries: [{ player: sq[2].name, what: '햄스트링', duration: '3주', days: 21 }] } });
    const a0 = (await h.lsj('yagobi.injlog.' + CAREER, {})).open || {}, a = a0[sq[2].name] || a0[sq[2].name.replace(/[´`]+$/, '')];
    h.ctl({ mode: 'idle', gdate: '2027-10-21', patch: { injuries: [{ player: sq[2].name, what: '햄스트링', duration: '3주', days: 20 }] } }); 
    const clean = n => n.replace(/[´`]+$/, '').trim();   // FM names can end in a stray ´ ("Theo Archibald´"); 야고비 keeps the clean name
    const b = await h.until(async () => { const o = (await h.lsj('yagobi.injlog.' + CAREER, {})).open || {}; return o[sq[2].name] || o[clean(sq[2].name)]; }, 15000);
    h.ok('I03', '경기 중 다친 선수 → 다음 날까지 부상 기록', a || b, '경기 날 ' + !!a + ' · 다음 날 ' + !!b);
    h.noErr('I03b', '오류 없음');
  } },
  { fam: '선수단', name: '출장 정지', async run(h) {
    await h.open();
    h.ok('I04', '출장 정지 (경고 누적·퇴장) — FM이 야고비에 정보를 안 줌 (DLL에 데이터 없음)', null, 'PC에서 출장 정지 선수가 경기 전 점검·라인업 도우미에 어떻게 보이는지 확인 필요');
    h.noErr('I04b', '오류 없음');
  } },
  { fam: '선수단', name: '계약: 만료 임박·지남·없음·이상한 값', async run(h) {
    const s2 = sq.map((p, i) => Object.assign({}, p, { contract: ['2027-11-15', '2027-06-30', '', null, '9999-12-31', 'bad-date', '2028-06-30'][i % 7] }));
    h.ctl({ mode: 'idle', patch: { squad: s2 } }); await h.open({ boot: 6000 });
    h.noErr('K01', '계약 날짜 빈칸·지난 날짜·이상한 값 → 오류 없음');
    await sweepOk(h, 'K01b', '이상한 계약 날짜로 모든 메뉴');
    const t = await h.text('body'); h.ok('K01c', '화면에 "Invalid Date"/NaN 없음', !/Invalid Date|NaN/.test(t), (t.match(/.{0,20}(Invalid Date|NaN).{0,20}/) || [''])[0]);
  } },
  { fam: '선수단', name: '약속·불만: 비었음·많음·이상한 상태', async run(h) {
    h.ctl({ mode: 'idle', patch: { promises: [{ title: '', text: null, status: '깨짐', target: 'Nobody', end: null, daysLeft: -5, pct: 140, ongoing: true }, { title: '출전 시간 보장', status: '진행 중', target: sq[0].name, daysLeft: 0, pct: 0, ongoing: true }], issues: [{ text: '', player: '', severity: '', level: 9 }], issuePlayers: 7 } });
    await h.open({ boot: 6000 }); h.noErr('K02', '이상한 약속·불만 값 → 오류 없음'); await sweepOk(h, 'K02b', '이상한 약속 값으로 모든 메뉴');
    h.ctl({ mode: 'idle', patch: { promises: [], issues: [], issuePlayers: 0 } }); await h.wait(5000); await sweepOk(h, 'K02c', '약속·불만 0개로 모든 메뉴');
  } },
  { fam: '선수단', name: '유스 인테이크 날', async run(h) {
    await h.open({ boot: 5000 });
    const base = L.youth.players[0];
    const kids = ['Alfie Intake', 'Bobby Intake', 'Charlie Intake', 'Danny Intake'].map((n, i) => Object.assign({}, base, { name: n, id: 9000 + i, age: 15 + (i % 2), firstTeam: false, onLoan: false, grade: 'ABCB'[i], score: i, track: { joined: '2028-03-14' }, apps: 0, goals: 0 }));
    h.ctl({ mode: 'idle', gdate: '2028-03-15', patch: { youth: { players: L.youth.players.concat(kids), intakeDays: 0 } } }); await h.wait(8000);
    const shown = await h.pg.evaluate(() => { const o = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.indexOf('yagobi.intakeShown.') === 0) o.push(k); } return o; });
    const ov = await h.pg.evaluate(() => document.querySelectorAll('.intake-ov').length);
    h.ok('Y01', '유스 4명 들어온 날 → 인테이크 화면 1번', shown.length === 1 && ov <= 1, shown.join(',') + ' 화면 ' + ov);
    await h.restart(6000);
    h.ok('Y01b', '재시작해도 인테이크 화면 다시 안 뜸', (await h.pg.evaluate(() => document.querySelectorAll('.intake-ov').length)) === 0);
    h.noErr('Y01c', '오류 없음');
  } },
  { fam: '선수단', name: '유스 데이터 없음·비었음', async run(h) {
    for (const [id, y] of [['Y02', null], ['Y03', { players: [], cohorts: [] }], ['Y04', { players: [{ name: 'Odd Kid' }] }]]) {
      h.ctl({ mode: 'idle', patch: { youth: y } }); if (!h.pg) await h.open({ boot: 6000 }); else await h.wait(5000);
      await sweepOk(h, id, '유스 = ' + JSON.stringify(y) + ' → 모든 메뉴 오류 없음');
    }
  } },
  { fam: '선수단', name: '이름: 특수문자·같은 이름·아주 긴 이름', async run(h) {
    const s2 = sq.map(p => Object.assign({}, p)); s2[1].name = 'Ferdi Kadıoğlu'; s2[2].name = 'Ángel Rupérez'; s2[3].name = 'Ángel Rupérez'; s2[2].apps = Math.max(1, s2[2].apps || 0); s2[3].apps = Math.max(1, s2[3].apps || 0); s2[4].name = 'Maximilian Alexander Wolfgang von Hohenzollern-Sigmaringen'; s2[5].name = "N'Golo O'Neil \"Jr\" <b>"; s2[6].name = '손흥민';
    h.ctl({ mode: 'idle', patch: { squad: s2, lineup: [] } }); await h.open({ boot: 6000 });
    await h.playMatch({ res: [2, 2], patch: { squad: s2 }, mpatch: { hMen: s2.slice(0, 11).map(p => ({ name: p.name, rating: 7.0, goals: 0 })) } });
    h.noErr('N01', '특수문자·같은 이름·긴 이름·따옴표 이름 → 오류 없음');
    const t = await h.pg.evaluate(() => document.body.innerHTML.includes('<b>"'));
    h.ok('N01b', '이름 속 <b> 같은 글자가 HTML로 안 바뀜 (그대로 글자로)', !(await h.pg.evaluate(() => [...document.querySelectorAll('b')].some(b => b.textContent === '' && b.parentElement && /O'Neil/.test(b.parentElement.textContent)))));
    await sweepOk(h, 'N01c', '특수 이름으로 모든 메뉴');
    const cards = await h.cards(); const dup = cards.filter(c => c.n === 'Ángel Rupérez' && c.t === 'base');
    h.known('N01d', '같은 이름 두 선수 (id 다름) → 기본 카드 따로 2장', new Set(dup.map(c => c.id)).size === 2, '기본 카드 ' + dup.length + '장 ids ' + dup.map(c => c.id).join(','), '12-06 묶음 card-dup-v1');
  } },
];
