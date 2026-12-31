// node dev/checks/cases/merit_test.js <live directory> [port]
// Playwright intercepts the entire origin. Synthetic display values only, no disk server or FM.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(process.argv[2]);
const origin = 'http://127.0.0.1:' + Number(process.argv[3] || 30941);
const d = require('./r12_fixtures.cjs').data('keep');
Object.assign(d, {version:1, fv:1, liveMatch:{match:{live:false}}});
const players = d.squad.map(({id,name}, i) => ({
  id:String(id), name, score:i===2 ? 96 : 80-i, grade:i===2 ? 'S+' : i===0 ? 'A' : i<=10 ? 'B' : 'C',
  parts:['평점','순위','개인','출전','팀','수상'].map(label => ({label, value:10, max:15})),
  metrics:[{label:'태클', actual:'18', benchmark:'우리 팀 상위 10% 20', value:4.5, max:5}],
  reasons:['태클 18회','도움 4회']
}));
const shapes = ['4-4-2','4-3-3','4-2-3-1','3-5-2','5-3-2','4-1-4-1'].map((name,n) => {
  let i=0;
  const slots = [1,...name.split('-').map(Number)].flatMap((size,row) =>
    Array.from({length:size}, (_,col) => ({row,col,role:row?'DC':'GK',id:players[i++].id,candidates:['1002','1000','1001']})));
  if(n===4) slots[1].id=null;
  return {name,total:850-n,filled:n===4?10:11,slots};
});
players.push({id:'m',loan:true,name:'기록 미수신'}, {id:'z',loan:true,name:'미출전',apps:0,goals:0,assists:0});
const {career,club,season,gameDate} = d;
const wire = {career,club,season,gameDate,played:d.status.played,pending:true,players,shapes};

(async () => {
  for(const file of ['index.html','app.js','mod-ovlean.js','mod-minilean.js'])
    assert.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'), /season-merit|meritLoad/,file);
  const browser = await chromium.launch({headless:true,executablePath:process.env.XAI_CHROME || undefined});
  try {
    const p = await browser.newPage({viewport:{width:2203,height:1390},serviceWorkers:'block'});
    const errors=[]; let gets=0, hold=false;
    p.on('pageerror',e => errors.push(e.message));
    p.setDefaultTimeout(10000);
    await p.route('**/*', route => {
      const u = new URL(route.request().url()), file = u.pathname.slice(1) || 'index.html';
      if (u.origin!==origin) return route.abort();
      if (file==='api/season-merit') { gets++; if(hold) return; return route.fulfill({json:wire}); }
      if (file==='api/version') return route.fulfill({json:{version:1,fv:1,report:true}});
      if (file==='api/live') return route.fulfill({json:d});
      if (file.startsWith('api/')) return route.fulfill({json:{}});
      if (/^[\w.-]+\.(html|js|css)$/.test(file) && fs.existsSync(path.join(root,file)))
        return route.fulfill({path:path.join(root,file)});
      return route.fulfill({status:404});
    });
    await p.addInitScript(() => {
      localStorage.setItem('yagobi.v6','1'); localStorage.setItem('yagobi.v6.tour','1');
      localStorage.setItem('yagobi.whatsnew','9.9.9'); localStorage.setItem('yagobi.rc.look','now');
    });
    const loc=s=>p.locator(s), chapter=key=>p.evaluate(k=>document.querySelector('#rsubs [data-rv="'+k+'"]').click(),key);
    await p.goto(origin+'/?ydev=1');
    await p.waitForFunction(()=>window.YG?.data?.()?.squad?.length && document.querySelector('#rsubs [data-rv="home"]'));
    assert.equal(gets,0,'startup');
    // merit-controls-r12. A completed season starts on 올해의 팀 / 티어표.
    // 선수 기록 opens the goals/assists picture; the tabular data is built on expansion.
    const playersBook=loc('#view-review[data-rvp="players"]');
    async function playerTable(id='live'){
      await playersBook.locator('[data-yb-season] option:checked[value="'+id+'"]').waitFor({state:'attached'});
      if(id==='live'){
        const rec=playersBook.locator('[data-fn-tab="rec"]');
        await rec.waitFor();
        if(await rec.getAttribute('aria-pressed')==='false')await rec.click();
        await playersBook.locator('[data-fn-tab="rec"][aria-pressed="true"]').waitFor();
      }
      const fold=playersBook.locator('.scn-fold');
      await fold.waitFor();
      if(await fold.getAttribute('aria-expanded')==='false')await fold.click();
      await playersBook.locator('.scn-fold[aria-expanded="true"]').waitFor();
      await playersBook.locator('.da-squad').waitFor();
    }
    const identity=await p.evaluate(()=>{const a=YG.data();return [a.careerRaw,a.career];});
    assert.deepEqual(identity,[career,career],'wire career and local identity');
    await p.evaluate(() => {
      const d=window.YG.data(), season='2027/28';
      const snap={id:'old',club:d.club,season,d:{...d,season}};
      localStorage.setItem('yagobi.rvsnaps.'+d.career,JSON.stringify([snap]));
    });
    await p.keyboard.press('Escape');
    await chapter('home');
    await loc('.merit-top').waitFor();
    assert.equal(await loc('.merit-top button').count(),3,'three graded leaders');
    await chapter('players');
    await playerTable();
    await loc('.merit-pitch').waitFor();
    const rows=loc('.da-squad tbody tr'), first=()=>rows.first().getAttribute('data-puid');
    assert.equal(await rows.count(),d.squad.length);
    assert.equal(await first(),'1002','Tori Proofí with trailing accent');
    await loc('[data-da-sort="score"]').click();
    assert.equal(await first(),String(d.squad.at(-1).id));
    await loc('[data-da-sort="grade"]').click();
    assert.equal(await first(),'1002');
    assert.match(await loc('.merit-loans tbody tr').first().textContent(),/기록 없음/);
    assert.equal(await loc('.merit-loans tbody tr').last().locator('td').nth(3).textContent(),'0');
    for(let i=0;i<shapes.length;i++){
      await loc('[data-merit-shape="'+i+'"]').click();
      assert.equal(await loc('[data-merit-slot]').count(),11);
      assert.equal(await loc('.merit-vacant').count(),i===4?1:0);
      assert.match(await loc('.merit-selected').innerText(),new RegExp(shapes[i].name));
    }
    await loc('[data-merit-slot="1"]').click();
    assert.equal(await loc('.merit-choices button').count(),3);
    await loc('[data-merit-mode="usual"]').click();
    assert.equal(await loc('[data-merit-slot]').count(),0);
    await rows.first().click();
    await loc('#drawerCard .merit-detail').waitFor();
    assert.equal(await loc('.merit-marks>div').count(),6);
    assert.match(await loc('.merit-facts').innerText(),/우리 팀 상위 10%/);
    await p.keyboard.press('Escape');
    await loc('[data-yb-season]').selectOption('old');
    await playerTable('old');
    assert.equal(await loc('.merit-active').count(),0,'archive');
    assert.equal(await loc('[data-da-sort="score"]').count(),0,'archive has no live grades');
    await loc('[data-yb-season]').selectOption('live');
    await playerTable();
    await loc('.merit-pitch').waitFor();
    assert.equal(gets,1,'reuse active snapshot');
    // merit-keep-v1: the squad is read again and the new grades have not come yet (here: never) -> the last ones stay
    d.updated=String(d.updated||'')+'x'; d.version=2; hold=true;
    await p.evaluate(()=>{window.YG.data().updated+='x';document.querySelector('#rsubs [data-rv="home"]').click();});
    await p.waitForTimeout(400); await chapter('players');
    await playerTable();
    await loc('.merit-pitch').waitFor();
    assert.ok(gets>1,'asked again');
    assert.equal(await first(),'1002','last score retained while pending');
    assert.equal(await rows.first().locator('.merit-score').textContent(),'96');
    assert.deepEqual(errors,[]);
    console.log('PASS merit · startup, cache, ranking, loans, 6 formations, drawer, archive');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
