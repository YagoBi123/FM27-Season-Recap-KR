// node mytone_test.js <live dir> [port] · MYTONE_SHOT=<directory> to save 1280px PNGs.
// Completely local. No dev/perf/mock dependency for this feature test.
const { chromium } = require('playwright');
const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(process.argv[2]), shots = process.env.MYTONE_SHOT;
const fixture = { version: 1, career: 'local', manager: 'Demo', club: '브래드포드', logo: 103, color: '#7a1f2b',
  gameDate: '2028-10-25', season: '2028/29', phase: 'mid', division: 'EFL 리그 원', squad: [], stats: {}, matches: [], table: [], next: [] };
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(url === '/api/version' ? { version: 1 } : url === '/api/live' ? fixture : {})); return;
  }
  const name = url === '/' ? 'index.html' : url.slice(1), f = path.join(root, name);
  const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[path.extname(name)];
  if (!mime || !/^[\w.-]+$/.test(name) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type', mime + '; charset=utf-8'); res.end(fs.readFileSync(f));
});
let browser, passed = 0;
function ok(value, label) { assert.ok(value, label); console.log('PASS', ++passed, label); }
(async () => {
  await new Promise(r => server.listen(Number(process.argv[3]) || 0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch();
  for (const [width, height] of [[1280, 720], [1920, 1080]]) {
    const p = await browser.newPage({ viewport: { width, height } }), errs = [], loads = [];
    p.setDefaultTimeout(15000);
    p.on('pageerror', e => errs.push(String(e)));
    await p.route('**/*', route => {
      const req = new URL(route.request().url());
      if (req.origin !== origin) return route.abort();
      loads.push(req.pathname); return route.continue();
    });
    await p.addInitScript(() => {
      if (!localStorage.getItem('yagobi.coach')) localStorage.setItem('yagobi.coach', JSON.stringify({
        tone: 'fire', name: '윤 코치', lv: { sub: 'full', chat: 'off' }, where: { post: false }, size: 'l', future: 73
      }));
      localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1');
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async s => { window.__localCopy = s; } } });
    });
    const open = async () => { await p.evaluate(() => window.__coachSettings()); await p.waitForSelector('.mt [data-mt-open]'); };
    const cfg = () => p.evaluate(() => JSON.parse(localStorage.getItem('yagobi.coach')));
    const capture = async name => {
      await p.locator('.mt textarea:not([readonly])').evaluate(el => { el.scrollTop = 0; });
      const box = await p.locator('.co-ov .mt').evaluate(el => {
        el.scrollIntoView({ block: 'center' });
        const a = el.getBoundingClientRect(), b = el.closest('.tw-box').getBoundingClientRect();
        return [a.top, a.bottom, b.top, b.bottom, el.scrollWidth - el.clientWidth];
      });
      ok(box[0] >= box[2] - 1 && box[1] <= box[3] + 1 && box[4] <= 2, width + 'px 맞춤 ' + name + ' ' + JSON.stringify(box));
      if (shots && width === 1280) {
        fs.mkdirSync(shots, { recursive: true });
        await p.screenshot({ path: path.join(shots, name + '.png') });
      }
    };
    await p.goto(origin);
    await p.waitForFunction(() => window.YG && YG.state && YG.state.data);
    ok(!loads.includes('/mod-mytone.js'), '기본 설정 시작 시 모듈을 읽지 않음');
    await open();
    await p.click('[data-mt-open]');
    await p.fill('.mt input', '짧고 단정한 수석코치처럼');
    await p.click('[data-mt-copy]');
    const prompt = await p.evaluate(() => window.__localCopy);
    const rows = prompt.split('\n').slice(-20);
    ok(/사실은 바꾸지 말고 말투만/.test(prompt) && /짧고 단정/.test(prompt) && !/윤 코치|브래드포드/.test(prompt) &&
      rows.every((r, i) => r.startsWith(String(i + 1).padStart(2, '0') + '. ')), '명확한 안내문과 번호 20개, 실제 데이터 없음');
    const probes = await p.evaluate(r => {
      const api = YG.mods.mytone;
      const test = a => api.check(a.join('\r\n')).ok;
      const alter = msg => test(r.map((x, i) => i === 4 ? '05. ' + msg : x));
      const n = Math.floor(Array.from(r[4].slice(4)).length * 1.6) - Array.from('{내용}').length;
      return [test(r), !test(r.slice(1)), !test(r.concat(r[0])), test(r.slice().reverse()),
        alter('가'.repeat(n) + '{내용}'), !alter('가'.repeat(n + 1) + '{내용}'),
        ...['{내용}{내용}', '{내용}{}', '{선수}', '{내용}{분}', '시 발{내용}', '바보{내용}', '7골 {내용}', '<i>{내용}', '\u202e{내용}'].map(x => !alter(x))];
    }, rows);
    ok(probes.every(Boolean), '검사기 ' + probes.length + '건 · 1.6배 경계값, 순서, 중복, 태그, 금지어');
    const draft = rows.slice();
    draft[0] = '01. {분}분 경과, {내용}';
    draft[1] = '02. 현재 {점수}, {내용}';
    draft[2] = '03. 감독님께 보고, {선수}{내용}';
    draft[3] = '04. 교체 여력 {남은교체}명, {내용}';
    draft[4] = '05. 참고하세요, {내용}';
    const invalid = draft.slice();
    invalid[1] = '02. 현재 점수, {내용}';
    invalid[4] = '05. 잠시 시간을 내서 들어보시면 좋겠습니다, {내용}';
    const area = p.locator('.mt textarea:not([readonly])');
    await area.fill(invalid.join('\n'));
    ok(await p.locator('.mt-errors button').count() === 2 && await p.locator('.mt-go').isDisabled() && (await cfg()).tone === 'fire', '실패 줄과 이유 표시 · 저장 차단');
    await capture('preview-check');
    await p.locator('.mt-errors button').first().click();
    ok(await area.evaluate(t => t.value.slice(t.selectionStart, t.selectionEnd).startsWith('02.')), '문제 줄 직접 선택');
    await area.fill(draft.join('\n'));
    const preview = await p.locator('.mt-list li').allTextContents();
    ok(preview.length === 5 && ['62분 경과', '현재 2-1', '보고, 포인턴이', '교체 여력 5명', '참고하세요'].every((s, i) => preview[i].includes(s)), 'coachWrap 5개 상황 ' + JSON.stringify(preview));
    await p.click('.mt-go');
    const stored = await cfg();
    ok(stored.tone === 'custom' && stored.toneCustom === draft.join('\n') && stored.future === 73 &&
      stored.size === 'l' && stored.where.post === false && stored.lv.chat === 'off' && stored.name === '윤 코치', '기존 값 보존 · 한 키로 저장');
    ok((await p.locator('.co-try').innerText()).includes('62분 경과'), '기존 비서 설정 예시에도 반영');
    await capture('preview');
    await area.fill(invalid.join('\n'));
    ok((await cfg()).toneCustom === stored.toneCustom, '잘못된 수정으로 저장본을 덮어쓰지 않음');
    await p.click('[data-coval="calm"]'); await p.click('[data-coval="custom"]');
    ok((await cfg()).tone === 'custom', '기존 말투에서 내 말투로 복귀');
    await p.reload();
    await p.waitForFunction(() => window.YG && YG.mods.mytone && YG.state.data);
    const live = await p.evaluate(() => {
      function line(brief) {
        const c = JSON.parse(localStorage.getItem('yagobi.coach'));
        c.lv.sub = brief ? 'brief' : 'full'; localStorage.setItem('yagobi.coach', JSON.stringify(c));
        localStorage.setItem('yagobi.spoil','0'); localStorage.removeItem('yagobi.cofeed');
        YG.state.coPrev = null;
        const d = JSON.parse(JSON.stringify(YG.state.data));
        const m = { date: brief ? '2028-11-03' : '2028-11-01', home:d.club, away:'Leeds', comp:'EFL 리그 원',
          live:true, done:false, mineHome:true, time:'46:00', period:'SecondHalf', playing:'True', replay:'False',
          hs:'0', as:'0', qsSubs:'5', hInc:[], aInc:[], hStats:{TotalShots:3,ExpectedGoals:.3}, aStats:{TotalShots:2,ExpectedGoals:.2},
          hMen:Array.from({length:11},(_,i)=>({name:i===7?'James West':'Home Guy'+i,pos:'M (C)',rating:6.8,cond:i===7?52:95})),
          aMen:[], hBench:[{name:'Joe Stone',pos:'M (C)',cond:97}] };
        d.liveMatch = {match:m};
        return YG._coTick(d);
      }
      return [line(false), line(true)];
    });
    ok(live[0]?.text.includes('보고, West') && live[0].tone === 'y' && live[0].nx === 'West → Stone 교체 (남은 교체 5)' &&
      live[1]?.text === 'West 체력 52%.' && live[1].nx === live[0].nx, '실제 선택 경로 · 판단, 다음 행동, 색, 짧은 설정 유지 ' + JSON.stringify(live));
    await p.evaluate(() => {
      const c = JSON.parse(localStorage.getItem('yagobi.coach')); c.toneCustom = '<script>';
      localStorage.setItem('yagobi.coach', JSON.stringify(c));
    });
    await open();
    ok((await cfg()).tone === 'calm' && (await cfg()).future === 73 && /기본 말투/.test(await p.locator('.mt-note').innerText()), '손상 시 조용한 기본 복귀');
    await p.click('[data-mt-open]');
    await p.evaluate(() => { navigator.clipboard.writeText = async () => { throw Error('blocked'); }; });
    await p.click('[data-mt-copy]');
    ok(await p.locator('.mt [readonly]').isVisible(), '클립보드 거부 시 수동 복사');
    ok(!errs.length, '페이지 오류 없음 ' + errs.join('; '));
    await p.close();
  }
  console.log('OK', passed);
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  server.close();
});
