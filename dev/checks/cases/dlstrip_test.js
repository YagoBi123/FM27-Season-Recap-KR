// node dev/checks/cases/dlstrip_test.js <live dir> [port]    DLSTRIP_SHOT=<directory>
'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const path = require('node:path'), fs = require('node:fs'), http = require('node:http');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 28105);
const SHOT = process.env.DLSTRIP_SHOT;
const team = '브래드포드 시티', division = 'EFL 챔피언십';
const teams = ['리즈 유나이티드', '번리', team, '레스터 시티', '스토크 시티', '버밍엄 시티', '밀월', '찰턴', '왓퍼드', '옥스퍼드', '셰필드 웬즈데이', 'QPR'];
const table = teams.map((name, i) => ({team: name, mine: name === team, pos: i + 1, points: 12 - i, played: 4,
  won: Math.floor((12 - i) / 3), drawn: (12 - i) % 3, lost: Math.max(0, 4 - Math.floor((12 - i) / 3) - (12 - i) % 3), gf: 13 - i, ga: 4}));
const names = ['S. Walker', 'J. Neufville', 'A. Baldwin', 'C. Crichlow', 'T. Wright', 'A. Pattison', 'A. Gilliead', 'J. Walker', 'B. Pointon', 'A. Cook', 'C. Kavanagh'];
const squad = names.map((name, i) => ({id:i + 101, name, num:i + 1, pos:['GK','D (R)','D (C)','D (C)','D (L)','DM','M (C)','AM (C)','AM (L)','ST (C)','ST (C)'][i],
  cond:95, apps:4, rating:6.9 + (i % 4) * 0.1, goals:i > 7 ? 2 : 0, assists:i % 2, age:22 + i}));
const fixture = {version:1, career:'strip-A', club: team, manager:'테스트 감독', season:'2027/28', gameDate:'2027-08-30', division, nation:'잉글랜드',
  phase:'mid', status:{played:4}, color:'#7E253E', table, squad, stats:{}, training:{registration:'등록 22/25'}, market:{arrivals:[],departures:[]},
  recent: ['2027-08-27','2027-08-21','2027-08-14','2027-08-07'].map((date,i) => ({date, comp:division, league:true, opp:teams[i+5], home:!!(i%2), res:['W','W','D','W'][i], gf: [2,1,1,3][i], ga:[0,0,1,0][i]})),
  next: [{date:'2027-09-04', home:true, league:true, comp:division, opp:'버밍엄 시티'}]};
const server = http.createServer((req,res) => {
  const p = req.url.split('?')[0];
  if (p.startsWith('/api/')) {
    res.setHeader('Content-Type','application/json');
    return res.end(JSON.stringify(p === '/api/live' ? fixture : p === '/api/version' ? {version:fixture.version} : {}));
  }
  const file = p === '/' ? 'index.html' : p.slice(1);
  if (!/^[\w-]+\.(js|css|html|woff2?)$/.test(file) || !fs.existsSync(path.join(LIVE,file))) { res.writeHead(404); return res.end(); }
  const type = {css:'text/css', js:'text/javascript', html:'text/html', woff2:'font/woff2', woff:'font/woff'};
  res.setHeader('Content-Type', type[file.split('.').pop()]);
  fs.createReadStream(path.join(LIVE,file)).pipe(res);
});
let n = 0;
function ok(label, value) { assert.ok(value, label); console.log('PASS ' + (++n) + ' ' + label); }
async function run() {
  let b;
  try {
    await new Promise((resolve,reject) => { server.once('error', reject); server.listen(PORT,'127.0.0.1',resolve); });
    const base = 'http://127.0.0.1:' + server.address().port;
    b = await chromium.launch();
    const p = await b.newPage({viewport:{width:1280,height:720}});
    p.setDefaultTimeout(12000);
    const errs = []; let loads = 0;
    p.on('pageerror', err => errs.push(err.message));
    p.on('request', r => { if (r.url().includes('/mod-dlstrip.js')) loads++; });
    await p.route('**/*', r => r.request().url().startsWith(base + '/') ? r.continue() : r.abort());
    await p.addInitScript(() => {
      localStorage.setItem('yagobi.welcome','done');
      localStorage.setItem('yagobi.v6.tour','1');
      localStorage.setItem('yagobi.pop.whatsnew','off');
      localStorage.setItem('yagobi.coach', JSON.stringify({on:false}));
    });
    const sel = '#dlStrip', strip = p.locator(sel);
    const update = change => p.evaluate(patch => { Object.assign(YG.state.data, patch); YG.rerender(); }, change);
    const checkSize = async w => {
      const size = await strip.evaluate(el => {
        const rect = el.getBoundingClientRect(), hd = document.querySelector('header.top').getBoundingClientRect();
        return {top:rect.top,h:rect.height,end:rect.bottom,next:hd.top,fit:el.scrollWidth <= el.clientWidth,twice:document.querySelectorAll('#dlStrip').length};
      });
      ok(w + 'px 화면에서 한 줄, 맨 위, 높이 ≤ 30px, 헤더 겹침 없음 ' + JSON.stringify(size), size.top === 0 && size.h > 0 && size.h <= 30 && size.next >= size.end - .5 && size.fit && size.twice === 1);
    };
    await p.goto(base + '/');
    await p.waitForFunction(() => window.YG && YG.state.data && document.querySelector('#view-now.on'));
    ok('D-2에는 모듈도 로드하지 않음', loads === 0 && await strip.count() === 0);
    await p.evaluate(() => {
      const d = YG.state.data;
      YG.saveJson(YG.careerKey(d,'scout'), {board:{a:{st:'watch'},b:{st:'offer'},c:{st:'talk'},d:{st:'done'},e:{st:'drop'}}});
    });
    await p.evaluate(() => { const t = document.querySelector('#toasts'); if (t) t.innerHTML = ''; });   // the D-7..D-2 week toast may fire on D-2; only D-1 must stay quiet
    // Drive the first day change through the existing version/live read.
    fixture.gameDate = '2027-08-31'; fixture.version++;
    await p.waitForFunction(() => YG.state.data.gameDate === '2027-08-31');
    await strip.waitFor();
    await p.waitForFunction(() => document.body.classList.contains('v6'));
    const text = await strip.innerText();
    ok('D-1·등록·진행 중 영입 보드만 ' + text.replace(/\n/g,' '), /내일 23:00/.test(text) && /등록 22\/25/.test(text) && /장바구니 3명/.test(text));
    ok('이전 일주일 전·마감 직전 토스트 없음', !(await p.locator('#toasts').innerText()).match(/이적시장 마감/));
    await checkSize(1280);
    if (SHOT) {
      fs.mkdirSync(SHOT, {recursive:true});
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({path:path.join(SHOT,'preview.png')});
    }
    await p.setViewportSize({width:1920,height:1080});
    await checkSize(1920);
    // The real home selector is sufficient even if the player's season already started.
    const before = await p.evaluate(() => {
      const e = document.createElement('div'); e.className = 'prs-strip'; e.textContent = '프리시즌';
      document.querySelector('.content').prepend(e);
      return e.offsetHeight === 0 && !document.querySelector('.dlcard')?.offsetHeight;
    });
    ok('프리시즌·기존 마감 카드 겹침 제거', before);
    await p.evaluate(() => { const warn = document.createElement('div'); warn.id = 'compatBar'; document.body.appendChild(warn); });
    ok('호환 안내 우선', !(await strip.isVisible()));
    await p.evaluate(() => document.getElementById('compatBar').remove());
    await strip.getByRole('button',{name:'이적시장 열기'}).click();
    ok('이적시장으로 이동', await p.evaluate(() => YG.state.view === 'market' && !!document.querySelector('#view-market.on')));
    ok('이적시장 안에서는 위 띠 숨김 (xai 띠가 대신)', await strip.count() === 0 || !(await strip.isVisible()));
    await p.evaluate(() => YG.navGo('now'));
    await strip.waitFor();
    await strip.getByRole('button',{name:'게임에서 오늘 하루 닫기'}).click();
    await update({});
    ok('같은 날 닫기 유지 및 프리시즌 복원', await strip.count() === 0 && await p.locator('.content > .prs-strip').isVisible());
    const original = await p.evaluate(() => YG.state.data.career);
    await update({career:'strip-B',training:{registration:'충족'}});
    ok('다른 커리어로 바꾸면 인원 추정 없이 표시', await strip.isVisible() && !/등록|장바구니/.test(await strip.innerText()));
    await update({career:original});
    ok('기존 커리어 숨김값 보존', await strip.count() === 0);
    await update({gameDate:'2027-09-01'});
    ok('게임 날짜가 넘어가면 마감 당일 복귀', /오늘 23:00/.test(await strip.innerText()));
    if (SHOT) {
      await p.setViewportSize({width:1280,height:720});
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({path:path.join(SHOT,'preview-today.png')});
    }
    await update({liveMatch:{match:{live:true,done:false,mineHome:true,time:'41:00',home:team,away:'QPR'}}});
    ok('경기 중 숨김', await strip.count() === 0);
    await update({liveMatch:null, gameDate:'2027-09-01T22:59:00'});
    ok('경기 후 마감 전 복귀', await strip.isVisible());
    await update({gameDate:'2027-09-01T23:00:00'});
    ok('게임 시각이 있으면 정각에 제거', await strip.count() === 0);
    await update({gameDate:'2027-09-02'});
    ok('마감 다음 날 제거', await strip.count() === 0);
    await update({gameDate:'2028-01-30'});
    await p.evaluate(() => YG.xferLearn({date:'2028-01-30',items:[{title:'이적 마감 시한 - 오늘까지', body:'이적 시장은 오늘 21:30에 마감됩니다.'}]}));
    ok('FM 마감 편지가 D-2 달력보다 우선', /오늘 21:30/.test(await strip.innerText()));
    await update({gameTime:'21:31'});
    ok('FM이 알려준 마감 시각이 지나면 제거', await strip.count() === 0);
    await update({gameDate:'2028-01-31',gameTime:''});
    ok('마감 편지 다음 날 D-1로 되살아나지 않음', await strip.count() === 0);
    ok('모듈은 단 한 번만 읽음', loads === 1);
    await update({gameDate:'2028-08-31',archive:true});
    ok('지난 세이브에서는 표시하지 않음', await strip.count() === 0);
    await update({archive:false});
    await p.evaluate(() => YG.xferLearn({date:'2028-08-31',items:[{title:'이적 마감 시한 - 내일까지',body:'내일 22:00까지 가능합니다.'}]}));
    ok('내일 마감 안내 시각 반영', /내일 22:00/.test(await strip.innerText()));
    await update({gameDate:'2028-09-01'});
    ok('마감 당일에도 안내 시각 유지', /오늘 22:00/.test(await strip.innerText()));
    // Reload the original D-1 save with the same browser storage, as after an app restart.
    await p.reload();
    await p.waitForFunction(() => window.YG && YG.state.data && YG.mods.dlstrip);
    ok('다시 시작해도 같은 날 닫힘 유지', await strip.count() === 0);
    ok('페이지 오류 없음 ' + JSON.stringify(errs), !errs.length);
    console.log('dlstrip: ' + n + '/' + n);
  } finally { if (b) await b.close(); server.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
