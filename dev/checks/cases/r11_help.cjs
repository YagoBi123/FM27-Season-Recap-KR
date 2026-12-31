'use strict';
// node dev/checks/cases/r11_help.cjs [edition/live ...] — default: both, one at a time.
// r2_mock permits only its own loopback origin. No app hooks, user files or setting changes.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const live=process.argv.slice(2).map(s=>path.resolve(s));
const root=path.resolve(live[0]||__dirname,'../../..'), cases=path.join(root,'dev/checks/cases');
const {withCase}=require(path.join(cases,'r2_mock.cjs')), F=require(path.join(cases,'r5_fixture.cjs'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
const docs=JSON.parse(read('docs/faq/faq.json')).items, md=read('FAQ.md');
const topics=[
  ['season-reel','시즌 영상'],['chat-join','팬 채팅 이모티콘'],['chat-mission','후원 미션'],
  ['fan-awards','팬방 시상식'],['posfight','자리 싸움'],['space','공간 싸움','space'],
  ['decision-card','결정의 전과 후','decide'],['reporter','전담 기자 올해의 질문들','ask'],
  ['club-goal','구단 100호 골','board']
];
const plain=s=>s.replace(/\*\*|`/g,'');
async function settings(p,row,key){
  const basic=key==='space', dest=basic?'fm':'match';
  await row.locator('[data-hpact="set:'+dest+'"]').click();
  await p.locator('.hp-ov').waitFor({state:'detached'});
  const panel=p.locator('.st-ov [data-sv-page="'+(basic?'basic':'web')+'"]');
  if(basic){
    for(const k of ['gclip','space'])
      await panel.locator('label:has([data-nskey="'+k+'"])').click({trial:true});
    await panel.locator('.st-hd .tw-x').click();
  }else{
    await panel.locator('.sv-ovs [data-sv-ovs]').click();
    await p.locator('.ovs-gn[data-ovsopen="board"]').filter({hasText:'정보판과 비서'}).click();
    if(key!=='board')await p.locator('[data-ovsfilt="cards"]').click();
    const target=p.locator(key==='board'?'.ovs-in[data-ovkm="board"]':'.ovs-in[data-ovscard="'+key+'"]');
    await target.scrollIntoViewIfNeeded();
    assert.equal(await target.locator('b').innerText(),{board:'정보판',decide:'결정의 전과 후',ask:'오늘의 질문'}[key]);
    await p.locator('.ovs-x').click();
  }
  await p.locator('.st-ov,.ovs').waitFor({state:'detached'});
}
async function run(dir){
  const data=F.data('mid'), errors=[];
  data.ai={edition:dir.includes('SeasonRecapAI')};
  await withCase(dir,async({url,ctl,context})=>{
    ctl(F.control('mid'));
    const ctx=await context({viewport:{width:1280,height:800},reducedMotion:'reduce',acceptDownloads:false});
    try{
      const p=await ctx.newPage(),skin=F.skins[0];
      p.setDefaultTimeout(9000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('dialog',d=>{errors.push(d.type());return d.dismiss()});
      await F.setup(p,skin);
      await p.addInitScript(()=>{
        localStorage.setItem('yagobi.welcome','done');
        for(const x of ['whatsnew','bigmatch','opening','paper','program'])localStorage.setItem('yagobi.pop.'+x,'off');
        HTMLMediaElement.prototype.play=async()=>{};
        window.AudioContext=window.webkitAudioContext=undefined;
      });
      await p.goto(url);await F.ready(p,skin);
      for(let i=0;i<4&&await p.locator('body.ov-open,body.pm-open,.sy-sum').count();i++){
        await p.keyboard.press('Escape');await p.waitForTimeout(160);
      }
      const input=p.locator('.hp-q input'), help=p.locator('#helpBtn');
      const moduleURL=u=>u.origin===url&&u.pathname==='/mod-help.js';
      assert.equal(await p.evaluate(()=>!!YG.mods.help),false);
      await p.route(moduleURL,r=>r.abort(),{times:1});
      const failed=p.waitForEvent('requestfailed',r=>moduleURL(new URL(r.url())));
      await p.keyboard.press('F1');
      await failed;
      await p.waitForFunction(()=>![...document.scripts].some(s=>s.src.includes('/mod-help.js')));
      assert.equal(await p.locator('.hp-ov').count(),0);
      if(!await help.isVisible())await p.locator('#v6moreb').click();
      await help.waitFor();
      await p.waitForTimeout(4100); // loadMod backs off for four seconds after a failed script.
      await help.click();
      await input.fill('찾을수없는문항98765');
      await p.locator('.hp-none').waitFor();
      await input.press('Escape');
      assert.equal(await input.inputValue(),'');
      const segmenter=new Intl.Segmenter('ko',{granularity:'sentence'});
      for(const [id,q,key] of topics){
        const list=docs.filter(x=>x.id===id);
        assert.equal(list.length,1,id);
        const [{a,q:title}]=list;
        const sentences=[...segmenter.segment(plain(a.join(' ')))];
        assert(sentences.length>0&&sentences.length<=3&&sentences.every(x=>/요[.!?]$/.test(x.segment.trim())),id);
        const article=md.split('<a id="'+id+'"></a>')[1]?.split('<sub>')[0];
        assert(article?.includes('### '+title)&&a.every(s=>article.includes(s)),id);
        await input.fill(q);
        const row=p.locator('[data-hpid="'+id+'"]'),summary=row.locator('summary');
        assert((await summary.textContent()).includes(title),id);
        if(await row.getAttribute('open')===null)await summary.click();
        const lines=row.locator('.hp-a p');
        assert.deepEqual(await lines.allTextContents(),a.map(plain),id);
        for(let i=0;i<a.length;i++)await lines.nth(i).click({trial:true});
        if(key){
          await settings(p,row,key);
          await p.keyboard.press('F1');
          await input.waitFor();
        }
      }
      await p.locator('.hp-ov .tw-x').click();
      await p.locator('.hp-ov').waitFor({state:'detached'});
      await p.evaluate(()=>YG.navGo('desk@check'));
      await p.locator('#view-desk').getByText('자리 싸움 · 최근 공식전 20경기',{exact:false}).waitFor();
      await p.locator('#view-desk').getByText(/최근 20경기 중 선발을 확인한 경기 \d+/).first().waitFor();
      await p.evaluate(()=>YG.navGo('lab@decide'));
      await p.locator('#view-lab .dc p').filter({hasText:/정보판 카드.*5·10번째.*11번째/}).first().waitFor();
      assert.deepEqual(errors,[]);
    }finally{await ctx.close()}
  },{data});
  console.log(path.basename(path.dirname(dir)),'FAQ 9 searches, 4 settings links, failed load and retry OK');
}
(async()=>{
  if(!live.length)live.push(...['ai/SeasonRecapAI/live','basic/SeasonRecap/live'].map(f=>path.join(root,f)));
  for(const dir of live)await run(dir);
})().catch(e=>{console.error(e);process.exitCode=1});
