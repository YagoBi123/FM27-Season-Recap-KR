'use strict';
// R5: the delayed image error should not update a gallery that has already closed.
const {withCase}=require('./r2_mock.cjs'), F=require('./r5_fixture.cjs');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]),out=process.env.YG_RUN||os.tmpdir(),compare=process.argv[3]==='compare';
withCase(live,async({ctl,context,url})=>{
  ctl(F.control('mid'));
  for(const before of compare?[true,false]:[false]){
    const ctx=await context({viewport:{width:780,height:820},reducedMotion:'reduce'});
    let release;
    try {
      const page=await ctx.newPage();
      await F.setup(page,F.skins[0]);
      if(before){
        const file='mod-goalhall.js',body=fs.readFileSync(path.join(live,file),'utf8');
        const old=body.replace('pic.onerror = () => { if (S === me && me.id === id)','pic.onerror = () => { if (me.id === id)');
        assert.notEqual(old,body);
        await page.route(u=>u.origin===url&&u.pathname==='/'+file,r=>r.fulfill({body:old,contentType:'application/javascript'}));
      }
      const wait=new Promise(r=>{release=r});
      await page.route(u=>u.origin===url&&u.pathname==='/img/goal/fixture.png',async r=>{await wait;await r.abort().catch(()=>{})});
      await page.goto(url);
      await F.ready(page,F.skins[0]);
      const result=await page.evaluate(async()=>{
        const d=YG.state.data;
        for(const k of ['goalbook','goalclip','goalhall'])await new Promise((ok,no)=>YG.loadMod(k,ok,no));
        const shot={n:'fixture.png',d:'2027-06-01',h:d.club,a:d.table[2].team,m:50,w:d.squad[3].name,side:'h',hs:1,as:0};
        const U=window.YG_COH();U.saveJson(U.careerKey(d,'gshot'),[shot]);
        const errors={open:0,closed:0};
        for(const state of Object.keys(errors))for(let i=0;i<10;i++){
          YG.mods.goalhall.open(d);
          await new Promise(r=>setTimeout(r,10));
          const img=document.querySelector('.gh-st>img'),x=document.querySelector('[data-ghx]');
          if(!img||!x||typeof img.onerror!=='function')throw Error('missing picture event');
          const delayed=img.onerror;
          if(state==='closed')x.click();
          if((state==='closed')===!!document.querySelector('.gb-ov.gh'))throw Error('unexpected open state');
          try{delayed()}catch(e){if(!/reading .has./.test(e.message))throw e;errors[state]++}
          if(state==='open')x.click();
        }
        return errors;
      });
      release();
      console.log(before?'before':'after',result);
      assert.deepEqual(result,{open:0,closed:before?10:0});
      if(compare){
        await page.evaluate(({before,result})=>{
          const panel=document.createElement('article');
          panel.style.cssText='position:fixed;z-index:2147483646;inset:0;background:#17191d;padding:52px 60px;color:#f2f3f5;font:20px/1.7 "Malgun Gothic",sans-serif;';
          panel.innerHTML='<p style="color:#a6c6ff">야고비 · 가상 구단 팝업 회귀 시험</p><h1 style="font-size:36px">골 극장 · 창을 닫은 뒤 도착한 오류</h1><p>골 사진 응답이 늦은 동안 창을 닫아 봤습니다.<br>사진 오류 처리 함수를 직접 호출했습니다.</p><hr><h2 style="font-size:27px">'+(before?'수정 전':'수정 후')+' · 화면 스크립트 오류</h2><p>열린 상태에서 '+result.open+' / 10회</p><p style="font-size:33px;color:'+(result.closed?'#ffbdad':'#91e6b7')+'">닫은 뒤 '+result.closed+' / 10회</p><hr><p style="color:#bac5d2">오류 횟수를 나타낸 시험 결과입니다.<br>가상 구단만 사용했습니다.</p>';
          document.body.appendChild(panel);
        },{before,result});
        await page.screenshot({path:path.join(out,(before?'before':'after')+'.png')});
      }
    } finally {release?.();await ctx.close()}
  }
},{data:F.data('mid'),timeout:80000}).catch(e=>{console.error(e);process.exitCode=1});
