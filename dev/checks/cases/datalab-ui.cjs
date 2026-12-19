'use strict';
// Needs: a temp copy of ai/SeasonRecapAI/live with dev/livetest/server.py and live_desk8_bfd.json copied over live.json (gameDate 2029-04-21), then `python3 server.py 28627 season x` there (idle, not in-match).
// node dev/checks/cases/datalab-ui.cjs
const {chromium}=require('playwright');
const url='http://127.0.0.1:28627/';
async function labCases(p) {
 const assert=require('node:assert/strict'), $=s=>p.locator(s).first();
 const click=async s=>{await $(s).click();await p.waitForTimeout(110)};
 const tab=x=>click('[data-labtab="'+x+'"]');
 await $('.dl-list').waitFor();
 assert.equal(await p.locator('.dl-list [data-dl-q]').count(),24);
 assert.match(await $('.dl-answer').innerText(),/91점/);
 for(let i=1;i<=24;i++){
  const id=String(i).padStart(2,'0');
  await click('.dl-list [data-dl-q="'+id+'"]');
  const txt=await $('.dl-answer').innerText();
  assert(txt.includes(id)&&!(/NaN|undefined|Infinity|\[object /.test(txt)),txt);
  if(id==='03'){await click('.dl-keep summary');await click('[data-dl-keep="1019"]');assert.match(await $('.dl-keep').innerText(),/1명 선택/);assert.match(await $('.dl-proof').innerText(),/1030분/);await click('[data-dl-keep="1002"]');assert.match(await $('.dl-proof').innerText(),/500분/)}
 }
 console.log('24 answers + contract what-if OK');
 await click('[data-dl-group=player]');await click('.dl-list [data-dl-q="09"]');await $('[data-dl-role]').selectOption('ST');
 assert.match(await $('.dl-answer').innerText(),/Kavanagh/);
 await tab('team');assert.equal(await p.locator('.lab-cards .lcard').count(),12);
 await click('[data-labnav="1"]');await click('[data-labnav="-1"]');
 await click('[data-dl-filter=fresh]');const key=await $('[data-lcpin]').getAttribute('data-lcpin');
 assert(key.startsWith('dl71-'));await click('[data-lcpin]');await click('[data-dl-filter=pinned]');
 assert(await $('.lab-cards .pinned').count());await click('[data-dl-filter=all]');
 assert.equal(await $('.lab-cards .lcard').getAttribute('data-lcard'),key);
 await click('[data-lcmore]');assert.match(await $('[data-lcmore]').innerText(),/접기/);
 await click('.lab-cards .lcard h4');assert(await $('.lab-ov .big').count());await click('.lab-ov .tw-x');
 console.log('12 cards, more, pin, zoom and paging OK');
 await tab('player');await $('#labA').selectOption({index:1});assert.notEqual(await $('#labA').inputValue(),await $('#labB').inputValue());
 await tab('race');await click('[data-labbig]');await click('.lab-ov .tw-x');
 await tab('desk');await click('[data-ld71-mode=player]');await $('[data-ld71-field=mins]').selectOption('450');await click('[data-ld71-sort]');await click('[data-ld71-reset]');
 await p.reload();await $('.ld71').waitFor();console.log('player, race, desk + resume OK');
 await p.evaluate(()=>YG.navGo('rec@year'));await p.waitForTimeout(980);
 assert.equal(await p.evaluate(()=>document.body.dataset.y5key),'trophy@year');
 await p.evaluate(()=>YG.navGo('records'));await p.waitForTimeout(600);
 assert.equal(await p.evaluate(()=>document.body.dataset.y5section),'season'); console.log('past + current route OK');
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.YAGOBI_CHROME||undefined});
 try{
  const p=await browser.newPage({locale:'ko-KR',viewport:{width:1280,height:720}});
  p.setDefaultTimeout(6000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',rt=>rt.request().url().startsWith(url)?rt.continue():rt.abort());
  await p.goto(url+'api/live');
  const sample=await p.evaluate(()=>JSON.parse(document.body.innerText));
  if(sample.club!=='브래드포드 시티'||sample.liveMatch?.match?.live)throw Error('Expected idle Bradford mock');
  await p.evaluate(()=>{
   for(const [k,v] of Object.entries({v6:'1',yg5:'1','yg5.skin':'yagobi-seven','yg5.guide':'1','yg5.release':'7',welcome:'1','v6.how':'1',whatsnew:'9.9.9'}))localStorage.setItem('yagobi.'+k,v);
  });
  await p.goto(url+'#lab');
  await p.waitForTimeout(1800);
  await p.evaluate(()=>document.querySelectorAll('#toasts button[aria-label="닫기"]').forEach(b=>b.click()));
  await labCases(p);
  if(errors.length)throw Error(errors.join(' / '));
 }finally{await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1});
