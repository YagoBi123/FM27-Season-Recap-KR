'use strict';
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs'), os=require('node:os');
const {withCase,fixture,club,opp,other,comp}=require('./r2_mock.cjs');
const live=process.argv[2];
const base=fixture(), out=process.argv[3]==='shots' && fs.mkdtempSync(path.join(os.tmpdir(),'press-'));
if(out)console.log('shots',out);
base.next[0].date='2027-10-23';

base.recent=[{date:'2027-10-19',comp,opp:other,home:true,league:true,res:'W',gf:2,ga:1},...base.recent.slice(0,1).map(x=>({...x,opp}))];
base.squad[8].rating=7.9;
base.market.arrivals=[{player:base.squad[8].name,id:base.squad[8].id,amount:7000000,club:other,date:'2027-08-01'}];
withCase(live,async({context,url})=>{
  const ctx=await context({viewport:{width:1920,height:1080}}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>{errors.push(String(e));console.log('error',String(e));});
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({'yagobi.v6':'1','yagobi.v6.tour':'1','yagobi.whatsnew':'9.9.9'}))localStorage.setItem(k,v);});
  await p.goto(url+'/');
  await p.waitForFunction(()=>window.YG?.state?.data?.recent?.length);
  const snap=async name=>out && p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  await p.evaluate(()=>new Promise(resolve=>YG.loadMod('winreport',resolve)));
  for(const [width,height] of [[1920,1080],[1280,800],[420,900]]){
    await p.setViewportSize({width,height});
    for(const kind of ['one','loan','unknown','two']){
      const initial=await p.evaluate(kind=>{
        const d=YG.state.data,p=d.squad[8];
        const move={id:p.id,name:p.name,age:23,pos:p.pos,club:d.recent[0].opp,fee:'£7M',mid:10000000,lo:9000000,hi:11000000,ratio:0.7,date:'2027-08-01',key:'fair'};
        const other={id:310,name:d.squad[9].name,age:28,pos:'DM',club:d.next[0].opp,fee:'',date:'2027-08-21',key:kind==='unknown'?'unknown':'loan'};
        const r={id:'window-'+kind,club:d.club,name:'여름',closedAt:'2027-09-01',grade:['A','좋은 거래'],board:'정해진 예산 안에서 필요한 자리를 채웠어요.',buys:['one','two'].includes(kind)?[move]:[],sells:kind==='one'?[]:[other],votes:{}};
        YG.wr.save(d,{[r.id]:r});
        YG.mods.winreport.open(d,r);return document.querySelector('.twx').innerText;
      },kind);
      const dialog=p.locator('.tw-box.twx');
      await p.waitForTimeout(160);
      const rect=await dialog.boundingBox();
      console.log(width,kind,rect.width,rect.height);
      assert(rect.x>=0 && rect.x+rect.width<=width);
      assert.equal(await p.locator('.twx-d').count(),kind==='two'?2:1);
      assert.equal(await p.locator('.twx-v button').count(),kind==='two'?4:2);
      if(kind==='two'){
        if(width>1180)assert.equal(rect.width,1180);
        assert(!await dialog.evaluate(e=>e.classList.contains('single')));
      } else {
        if(width>1180)assert(rect.width<=(kind==='one'?852:702));
        assert(await dialog.evaluate(e=>e.classList.contains('single')&&e.scrollWidth<=e.clientWidth+1));
        if(kind==='one')assert.match(initial,/활약 대성공/);
        if(kind==='unknown')assert.match(initial,/몸값 모름/);
        if(kind==='loan')assert.match(initial,/임대 보냄/);
        if(width>1060 && kind==='one')assert(await p.locator('.twx-r').isVisible());
        await snap('05-'+kind+'-'+width);
        const up=p.locator('.twx-v button[data-v=up]');
        await up.click();
        assert.equal(await up.getAttribute('aria-pressed'),'true');
        assert.equal(await p.evaluate(kind=>Object.values(YG.wr.saved(YG.state.data)['window-'+kind].votes)[0],kind),'up');
        await up.click();assert.equal(await up.getAttribute('aria-pressed'),'false');
      }
      await p.locator('.twx .tw-x').click();
    }
  }
  console.log('PASS one arrival, loan, unknown, own vote, performance and both directions');
  assert.deepEqual(errors,[]);
},{data:base}).catch(e=>{console.error(e);process.exitCode=1;});
