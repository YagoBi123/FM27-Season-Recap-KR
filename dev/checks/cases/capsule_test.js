// node dev/checks/cases/capsule_test.js <live dir> [port] · CAPSULE_SHOT=<output directory>
// Uses the real app, local mock API and synthetic data. No FM or unbundled fixture required.
'use strict';
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), assert = require('node:assert/strict');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live'), port = Number(process.argv[3] || 28101);
const shots = process.env.CAPSULE_SHOT, origin = 'http://127.0.0.1:' + port;
const club = '브래드포드 시티', division = 'EFL 챔피언십', career = 'capsule-demo|2028-07-01', season = '2028/29';
const teams = [club, '셰필드 유나이티드', '왓퍼드', '미들즈브러', '레스터 시티', '찰턴', '밀월', '브리스톨 시티', '포츠머스', '스완지', '헐 시티', '프레스턴', '블랙번', '스토크 시티', '퀸즈 파크 레인저스', '더비 카운티', '플리머스', '루턴 타운', '버밍엄 시티', '카디프 시티', '코번트리', '웨스트 브롬', '렉섬', '옥스퍼드'];
const names = ['샘 워커', '조쉬 뇌프빌', '치아런 켈리', '잭 셰퍼드', '루이스 리차즈', '리치 스몰우드', '바비 포인턴', '알렉스 패티슨', '앤디 쿡', '제이미 워커', '칼럼 카바나', '타이릭 라이트', '조나단 톰킨슨', '벤 리처즈에버튼', '오두어', '헤일스'];
const positions = ['GK', 'D (R)', 'D (C)', 'D (C)', 'D (L)', 'DM', 'AM (C)', 'M (C)', 'ST (C)', 'AM (L)', 'ST (C)'];
const fixture = () => ({
  career, season, club, division, manager:'김감독', media:15, phase:'pre', gameDate:'2028-07-25', color:'#77203a',
  status:{played:0, size:24, remaining:46, position:0, points:0, goalsFor:0, goalsAgainst:0},
  squad:names.map((name,i)=>({ name, id:i+100, num:i+1, age:20+i%10, pos:positions[i%11], apps:0, goals:0, assists:0, cond:97, rating:7 })),
  table:teams.map((team,i)=>({team, pos:i+1, mine:!i, played:0, points:0, gf:0, ga:0})),
  recent:[{opp:'York City',date:'2028-07-22',comp:'Pre-season friendly',res:'W',gf:5,ga:1,league:false}],
  fixtures:[{o:'Leeds',d:'2028-07-17',c:'친선',r:'D',gf:1,ga:1,l:false}],
  friendlies:[{opp:'리즈 유나이티드',date:'2028-07-17',res:'D',gf:1,ga:1},{opp:'요크 시티',date:'2028-07-22',res:'W',gf:5,ga:1},{opp:'맨체스터 시티',date:'2028-07-30'}],
  next:[{opp:'밀월',date:'2028-08-12',league:true,comp:division,home:true},{opp:'찰턴',date:'2028-08-17',league:true,comp:division,home:false}],
  chart:{rounds:[]}, stats:{players:[],league:[]}, achievements:{earned:[]}, market:{arrivals:[],departures:[]}
});
const data=fixture(), books=[], errors=[];
let version=1, cases=0, page, browser;
const server=http.createServer((req,res)=>{
  const p=new URL(req.url,origin).pathname;
  const json=x=>{res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(x));};
  if(p==='/api/version')return json({version});
  if(p==='/api/live')return json({...data,version});
  if(p==='/api/preview/book'){let s='';req.on('data',x=>s+=x);req.on('end',()=>{books.push(JSON.parse(s));json({ok:true});});return;}
  if(p.startsWith('/api/'))return json({});
  const file=p==='/'?'index.html':p.slice(1);
  if(!/^[a-z0-9_.-]+$/i.test(file)||file.startsWith('.')||!fs.existsSync(path.join(live,file))){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml'})[file.split('.').pop()]||'application/octet-stream');
  res.end(fs.readFileSync(path.join(live,file)));
});
const ok=(n,v)=>{assert.ok(v,n); console.log('PASS',++cases,n);};
const pick=(k,id)=>page.locator('#view-now [data-cpick="'+k+'"]').selectOption(String(id));
const save=()=>page.locator('#view-now [data-csave]').click();
const read=()=>page.evaluate(()=>YG.loadJson(YG.careerKey(YG.state.data,'capsule'),null));
const show=async(view)=>{await page.evaluate(v=>YG.go(v),view);};
const fit=async sel=>page.locator(sel).evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth+1 && e.scrollWidth<=e.clientWidth+1 && [...e.querySelectorAll('input,select,button')].every(n=>n.getBoundingClientRect().right<=r.right+1);});
const shot=async(name)=>{
  if(!shots)return;
  await page.mouse.move(1,1);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300); // allow built-in hover and transition effects to finish
  await page.screenshot({path:path.join(shots,name+'.png')});
};
const wait=async(fn)=>page.waitForFunction(fn,null,{timeout:16000});
const tick=async()=>{version++; await page.waitForFunction(v=>window.YG&&YG.state.data&&YG.state.seenVersion===v,version);};
(async()=>{
  await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve));
  browser=await chromium.launch(); page=await browser.newPage({viewport:{width:1280,height:720},locale:'ko-KR'});
  page.setDefaultTimeout(14000);
  page.on('pageerror',e=>errors.push(String(e)));
  await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await page.addInitScript(()=>{
    for(const [k,v] of Object.entries({coach:JSON.stringify({monthly:false}),whatsnew:'9.9.9',v6:'1','v6.tour':'1','pop.prs':'off','pop.review':'off','pop.rewind':'off','pop.ach':'off','pop.month':'off','pop.hello':'off','pop.welcome':'off'}))localStorage.setItem('yagobi.'+k,v);
  });
  await page.goto(origin);
  await wait(()=>window.YG&&YG.state.data&&YG.state.data.club);
  await show('now');
  await page.locator('#view-now .cap-box').waitFor({state:'visible'});
  ok('친선 두 경기만 치른 홈 · 1280×720',await fit('#view-now .cap-box'));
  await pick('rank',5);await pick('scorer',6);await save();
  ok('두 항목은 저장하지 않음',!(await read()) && /3개/.test(await page.locator('#view-now .cap-msg').textContent()));
  await pick('goals',4);await pick('cup',2);await page.fill('#view-now [data-cpick=note]','홈에서 리즈를 꺾는다');
  await save();
  const before=await read();
  ok('5개 저장 · 개막 전 잠금 없음',before&&!before.lockedAt&&before.picks.rank===6&&before.picks.scorer.name===names[6]&&before.picks.goals===4);
  await show('predict');await page.locator('#view-predict .cap-box').waitFor({state:'visible'});
  ok('프리뷰에 같은 예상 표시',await page.inputValue('#view-predict [data-cpick=scorer]')==='6');
  await show('now');
  await page.locator('#view-now .cap-box').scrollIntoViewIfNeeded();
  await shot('preview');
  await page.setViewportSize({width:1920,height:1080});
  ok('1920×1080 홈',await fit('#view-now .cap-box'));
  await page.setViewportSize({width:1280,height:720});
  data.gameDate='2028-08-09';data.fixtures.push({d:'2028-08-09',o:'Burnley',r:'W',c:'EFL Cup',gf:1,ga:0,l:false});
  await tick();
  await wait(()=>YG.loadJson(YG.careerKey(YG.state.data,'capsule'),{}).lockedAt);
  ok('리그 개막 전 컵 경기 즉시 잠금',(await read()).lockedAt==='2028-08-09' && !(await page.locator('#view-now [data-cpick]').count()));
  await page.reload();
  await wait(()=>window.YG&&YG.state.data&&YG.state.data.club);
  await show('predict');
  await page.locator('#view-predict .cap-box').waitFor({state:'visible'});
  ok('다시 열어도 잠금 도장',/8\/9 잠금/.test(await page.locator('#view-predict .cap-box').textContent()) && !(await page.locator('#view-predict [data-cpick]').count()));
  ok('미참여 커리어에는 빈 카드 없음',await page.evaluate(()=>!YG.mods.capsule.render({...YG.state.data,career:'another'},'preview')));
  data.phase='review'; data.seasonComplete=true; data.next=[]; data.gameDate='2029-05-20';
  Object.assign(data.status,{position:5,played:46,remaining:0,points:77,won:22,drawn:11,lost:13,goalsFor:73,goalsAgainst:52});
  data.stats.league=[{type:'goals',title:'득점',rows:[{name:'켄트',team:'밀월',value:26},{name:names[6],mine:true,value:26,id:106}]}];
  data.cups=[{name:'FA컵',outcome:'준준결승 탈락'},{name:'리그컵',outcome:'16강 탈락'}];
  data.squad.forEach((p,i)=>{p.apps=40-i;p.goals=i===6?26:1;});
  await tick();
  await wait(()=>YG.loadJson(YG.careerKey(YG.state.data,'capsule'),{}).result);
  const result=(await read()).result;
  ok('최종 순위 ±1 · 공동 득점왕 · 팀 득점 · 컵 최고 성적',result.hit===3 && result.rows.rank.mark==='near' && result.rows.scorer.mark==='hit' && result.rows.cup.mark==='hit');
  ok('업적 기록',await page.evaluate(()=>!!YG.loadJson('yagobi.yachc.'+YG.state.data.career,{}).capsule3));
  await page.evaluate(()=>document.querySelector('[data-mode=live]').click());
  await show('recap');await page.locator('#view-recap .cap-box').waitFor({state:'visible'});
  await page.locator('#view-recap [data-cjudge=miss]').click();
  ok('자유 한 줄은 본인이 한 번만 판정 · 예상 불변',(await read()).result.rows.note.mark==='miss' && !await page.locator('#view-recap [data-cjudge]').count());
  assert.deepEqual((await read()).picks,before.picks);
  await page.locator('#view-recap .cap-box').scrollIntoViewIfNeeded();
  ok('리캡 1280×720 · 도장 5개',await fit('#view-recap .cap-box') && (await page.locator('#view-recap [data-grade]').count())===5);
  await shot('preview-result');
  await page.setViewportSize({width:1920,height:1080});
  ok('리캡 1920×1080',await fit('#view-recap .cap-box'));
  await page.evaluate(()=>document.querySelector('[data-mode=report]').click());
  await wait(()=>document.querySelector('#view-review .cap-line'));
  ok('결산 첫 화면 요약',/시즌 전 내 예상: 5개 중 3개 적중/.test(await page.locator('#view-review .cap-line').textContent()));
  ok('기존 프리뷰 저장 경로로 숫자만 전달',books.some(x=>x.CapsuleHit===3&&x.CapsuleTotal===5)&&!JSON.stringify(books).includes(before.picks.note));
  const archive = await page.evaluate(()=>{
    const d=YG.state.data, a=YG.loadJson(YG.careerKey(d,'rvsnaps'),[])[0], b=YG.loadJson(YG.careerKey(d,'reviews'),[])[0];
    return [a?.d?._capsuleLine,b?.html?.match(/<p class="sr-foot cap-archive">([^<]+)<\/p>/)?.[1]];
  });
  ok('직접 판정 후 보관본 수정',archive.every(x=>x==='시즌 전 내 예상: 5개 중 3개 적중'));
  const late=await page.evaluate(async()=>{
    const Y=YG,d=Y.state.data;
    await new Promise(r=>Y.loadMod('fanchat',r));
    return Y.shop.achPage().includes('시즌 예언가');
  });
  ok('업적 화면을 나중에 열어도 한 항목 표시',late);
  const boundary=await page.evaluate(()=>{
    const y=YG, m=y.mods.capsule, d={...y.state.data,career:'bounds',stats:{league:[]},status:{position:3,played:46,goalsFor:80}};
    const k=y.careerKey(d,'capsule');
    y.saveJson(k,{y:d.season,picks:{club:d.club,rank:3,goals:4,scorer:{name:'선수 A'},cup:0},lockedAt:'2028-08-09',result:null});
    const a=m.tick(d).result;
    d.stats.league=[{title:'득점',rows:[{name:'선수 A',value:24}]}];
    const b=m.tick(d).result;
    d.status.goalsFor=58;d.status.position=12;d.stats.league[0].rows[0].name='선수 B';
    return {a,b,stable:JSON.stringify(b)===JSON.stringify(m.tick(d).result),
      swapped:!m.render({...d,club:'다른 팀'},'recap'),next:!m.render({...d,season:'2029/30'},'recap')};
  });
  ok('득점 옆 구간 근접 · 컵 빗나감 · 득점왕 기록 대기',boundary.a.rows.goals.mark==='near'&&boundary.a.rows.cup.mark==='miss'&&boundary.a.rows.scorer.mark==='wait');
  ok('늦게 도착한 기록만 판정 · 재실행 · 시즌/클럽 분리',boundary.b.hit===2 && boundary.stable && boundary.swapped && boundary.next);
  // A different career before the league schedule is known; no preview book or saved predictions.
  Object.assign(data,fixture(),{career:'no-calendar',phase:'preseason',seasonComplete:false,next:[]});
  version++;
  await page.reload();await wait(()=>window.YG&&YG.state.data?.career==='no-calendar');
  await show('now');
  await page.locator('#view-now [data-csave]').waitFor({state:'visible'});
  await pick('rank',0);await pick('goals',0);await pick('cup',0);await save();
  ok('일정 미정 프리시즌 · 3개 중 최저 구간도 저장',!!(await read()) && (await read()).picks.goals===0 && (await read()).picks.cup===0);
  await show('predict');
  await page.locator('#view-predict [data-csave]').waitFor({state:'visible'});
  ok('리그 일정 전 프리뷰 접근',await page.inputValue('#view-predict [data-cpick=rank]')==='0');
  ok('스크립트 예외 없음',!errors.length);
  console.log(cases+' passed');
})().catch(async e=>{
  console.error(String(e).slice(0,350),errors);
  if(page)console.error(await page.evaluate(()=>({state:window.YG&&[YG.state.view,YG.state.mode,YG.state.data?.gameDate],text:document.body.innerText.slice(0,300),cap:[...document.querySelectorAll('.cap-box')].map(x=>x.parentElement.className)})).catch(()=>null));
  process.exitCode=1;
}).finally(async()=>{if(browser)await browser.close();server.close();});
