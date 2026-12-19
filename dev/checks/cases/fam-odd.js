// 이상한·빈 데이터, 포메이션, 신문, 라이벌 (matrix: idle-qa/case-matrix/odd-data.md, newsroom-rivalry.md)
const L = require('../../livetest/live_v52.json');
async function sweepOk(h, id, title) { const sw = await h.sweep(); h.ok(id, title, sw.bad.length === 0, sw.bad.length ? sw.bad.join(',') + ' — ' + sw.errs.slice(0, 2).join(' | ') : sw.views + '개 메뉴'); }
// every top-level field FM can send, missing / null / empty / wrong type
const KEYS = Object.keys(L).filter(k => !['version', 'source', 'updated', 'liveMatch', 'career', 'club', 'season', 'gameDate'].includes(k));
const empty = v => Array.isArray(v) ? [] : v && typeof v === 'object' ? {} : typeof v === 'string' ? '' : typeof v === 'number' ? 0 : null;
const groups = []; for (let i = 0; i < KEYS.length; i += 6) groups.push(KEYS.slice(i, i + 6));
const odd = groups.map((g, gi) => ({ fam: '이상한 데이터', name: '빈 값·없음·잘못된 형식: ' + g.join(', '), async run(h) {
  for (const [tag, f] of [['없음', () => '__del__'], ['null', () => null], ['빈 값', k => empty(L[k])]]) {
    const p = {}; g.forEach(k => p[k] = f(k));
    h.ctl({ mode: 'idle', patch: p });
    if (!h.pg) await h.open({ boot: 5000 }); else await h.wait(4000);
    await sweepOk(h, 'O' + (gi + 1) + '-' + tag, g.join(', ') + ' = ' + tag + ' → 모든 메뉴 오류 없음');
  }
} }));
const FORMS = [['F01', '3-4-3'], ['F02', '5-3-2'], ['F03', '4-4-2 다이아몬드'], ['F04', '4-1-2-1-2 좁게'], ['F05', ''], ['F06', null]];
module.exports = odd.concat([
  { fam: '포메이션', name: '이상한 포메이션·선발 모자람', async run(h) {
    for (const [id, f] of FORMS) {
      h.ctl({ mode: 'idle', patch: { formation: f } }); if (!h.pg) await h.open({ boot: 5000 }); else await h.wait(4000);
      await sweepOk(h, id, '포메이션 "' + f + '" → 모든 메뉴');
    }
    h.ctl({ mode: 'idle', patch: { lineup: L.lineup.slice(0, 9) } }); await h.wait(4000); await sweepOk(h, 'F07', '선발 9명 (퇴장·명단 모자람) → 모든 메뉴');
    h.ctl({ mode: 'idle', patch: { lineup: [] } }); await h.wait(4000); await sweepOk(h, 'F08', '선발 0명 → 모든 메뉴');
    await h.playMatch({ res: [1, 0], patch: { formation: '3-4-3' }, mpatch: { hMen: L.squad.slice(0, 10).map(p => ({ name: p.name, rating: 6.9 })) } });
    h.ok('F09', '3백·10명으로 끝난 경기 기록', (await h.reports()).length === 1);
    h.noErr('F09b', '오류 없음');
  } },
  { fam: '신문·라이벌', name: '신문: 비었음·아주 김·특수문자', async run(h) {
    for (const [id, paper, news] of [['W01', null, []], ['W02', { headline: '', body: [] }, [{}]], ['W03', Object.assign({}, L.paper, { headline: '헤드라인 '.repeat(40), body: ['<script>x</script> & "따옴표"'.repeat(20)] }), L.news.concat([{ kicker: '', title: 'x'.repeat(300), text: null }])]]) {
      h.ctl({ mode: 'idle', patch: { paper, news } }); if (!h.pg) await h.open({ boot: 5000 }); else await h.wait(4000);
      await sweepOk(h, id, '신문 = ' + (paper === null ? '없음' : JSON.stringify(paper).slice(0, 30)) + ' → 모든 메뉴');
    }
    const inj = await h.pg.evaluate(() => [...document.querySelectorAll('script')].some(s => s.textContent === 'x'));
    h.ok('W04', '신문 글 속 <script>가 실행 코드로 안 들어감', !inj);
  } },
  { fam: '신문·라이벌', name: '라이벌·더비', async run(h) {
    await h.open();
    await h.playMatch({ res: [2, 2], opp: '웨스트햄' });
    const log = h.R.applog(); const m = log.match(/\[derby\][^\n]*웨스트햄[^\n]*/);
    h.ok('V01', '라이벌 (웨스트햄) 경기 → 더비로 알아봄 (기록만)', null, m ? m[0].slice(0, 120) : '로그 없음');
    h.noErr('V01b', '라이벌 경기 오류 없음');
    h.ctl({ mode: 'idle', patch: { extras: Object.assign({}, L.extras, { rival: null }) } }); await h.wait(4000); await sweepOk(h, 'V02', '라이벌 정보 없음 → 모든 메뉴');
    h.ctl({ mode: 'idle', patch: { extras: Object.assign({}, L.extras, { rival: { team: '', played: 0, games: [] } }) } }); await h.wait(4000); await sweepOk(h, 'V03', '라이벌 0경기 → 모든 메뉴');
  } },
  { fam: '이상한 데이터', name: 'API 꺼짐·느림 (FM 끔)', async run(h) {
    await h.open({ boot: 5000 });
    await h.pg.route('**/api/**', r => r.abort()); await h.wait(8000);
    h.noErr('O-api1', 'API 끊김 8초 → 오류 없음 (조용히 기다림)');
    await h.pg.unroute('**/api/**'); await h.pg.route('**/api/live*', async r => { await new Promise(x => setTimeout(x, 6000)); r.continue(); }); h.ctl({ mode: 'idle' }); await h.wait(9000);
    h.noErr('O-api2', 'API 6초 느림 → 오류 없음');
    await h.pg.unroute('**/api/live*'); await h.pg.route('**/api/live*', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{"version":' }));
    h.ctl({ mode: 'idle' }); await h.wait(6000); h.noErr('O-api3', 'API가 깨진 JSON → 오류 없음');
    await h.pg.unroute('**/api/live*'); h.ctl({ mode: 'idle' }); await h.wait(5000);
    const sw = await h.sweep(); h.ok('O-api4', 'API 다시 살아나면 모든 메뉴 정상', sw.bad.length === 0, sw.bad.join(','));
  } },
  { fam: '이상한 데이터', name: '메뉴 빠르게 계속 바꾸기', async run(h) {
    await h.open({ boot: 5000 });
    const views = await h.pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-view]')].map(e => e.dataset.view))]);
    for (let i = 0; i < 120; i++) { const v = views[(i * 7) % views.length]; await h.pg.evaluate(v => { const e = document.querySelector('[data-view="' + v + '"]'); if (e) e.click(); }, v); await h.wait(40); }
    await h.wait(2000); h.noErr('O-fast', '메뉴 120번 빠르게 바꿔도 오류 없음');
    const r = await h.pg.evaluate(() => document.body.innerText.length); h.ok('O-fast2', '그 뒤 화면 비지 않음', r > 200, r);
  } },
]);
