// node dev/checks/cases/r14_home2.cjs <live>. Loopback with fictional clubs.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase}=require('./r2_mock.cjs'), fx=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]), skin='claude-classic', d=fx.data('mid');
withCase(live,async({context,ctl,url})=>{
  const errors=[];
  async function inspect(width,patch={},look=skin){
    ctl({...fx.control('mid'),patch:{nextFriendly:null,friendlies:[],fixtures:[],...patch}});
    const ctx=await context({viewport:{width,height:1050}});
    try{
      const p=await ctx.newPage();
      p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
      await fx.setup(p,look);await p.goto(url+'/');await fx.ready(p,look);
      // Review can start in the report. Inspect the home room explicitly.
      await p.evaluate(()=>YG.navGo('now'));
      // Only classic replaces this panel with its own season-end summary.
      if(look===skin && patch.seasonComplete){
        await p.waitForSelector('body.yd-end #yg-day .yd');
        assert(await p.locator('#view-now .ha-top').isHidden());
        return;
      }
      await p.waitForSelector('#view-now .ha-hero');
      return await p.evaluate(()=>{
        const q=s=>document.querySelector('#view-now '+s),text=s=>q(s)?.innerText||'';
        const r=q('.ha-top').getBoundingClientRect(),h=q('.ha-hero').getBoundingClientRect();
        return {
          rows:Array.from(document.querySelectorAll('#view-now .ha-fx .ha-body > div:not(.td-wxf)'),x=>x.innerText),
          card:!!q('.ha-fx'),headline:text('.ha-fx header'),opp:text('.ha-vs .ha-tm.a h2'),
          dd:text('.ha-dd'),meter:q('.ha-dd .ha-dot')?.querySelectorAll('i.on').length||0,
          total:text('.ha-fx .ha-note'),noteVisible:!!q('.ha-fx .ha-note')?.offsetHeight,
          fills:h.width>=r.width-6,
          official:YG.data().next[0]?.opp
        };
      });
    }finally{await ctx.close();}
  }
  const five=await inspect(1456);
  assert.equal(five.opp,d.next[0].opp);assert.equal(five.meter,2);
  assert.match(five.dd,/D-7/);assert.match(five.dd,/직전 경기 뒤 9일 쉼/);
  assert.equal(five.rows.length,4);assert.match(five.headline,/이어서 치를 4경기/);
  for(const [i,row]of five.rows.entries()){
    assert(row.includes(d.next[i+1].opp)&&row.includes('9일 쉼'),row);
    assert(!row.includes(five.opp));
  }
  assert.match(five.total,/5경기 전체\s+홈 3 · 원정 2/);assert(five.noteVisible);
  const friendly={date:'2027-11-30',opp:'밤솔 마을',home:false};
  const two=await inspect(2203,{next:[d.next[0]],nextFriendly:friendly,friendlies:[friendly]});
  assert.equal(two.opp,friendly.opp);assert.equal(two.official,d.next[0].opp);
  assert.match(two.dd,/친선/);assert.match(two.dd,/직전 경기 뒤 4일 쉼/);
  assert.match(two.dd,/상대 세기 아직 없음/);assert.equal(two.meter,0);
  assert.equal(two.rows.length,1);assert(two.rows[0].includes('4일 쉼'));
  assert.match(two.total,/2경기 전체\s+홈 1 · 원정 1/);assert(two.noteVisible);
  for (const w of [1280,2203,2560]){
    const one=await inspect(w,{next:[{...d.next[0],date:d.gameDate}]});
    assert.match(one.dd,/오늘 경기/);assert.match(one.dd,/직전 경기 뒤 2일 쉼/);
    assert(!one.card&&one.fills,JSON.stringify(one));
  }
  const none=await inspect(1456,{next:[]});
  assert(!none.card&&none.fills);assert(!none.dd.includes('일 쉼'));
  const review={next:[],seasonComplete:true,phase:'review'};
  await inspect(1456,review);
  const end=await inspect(1456,review,'gpt-scarf');
  assert.match(end.headline,/마지막 경기들/);assert.equal(end.rows.length,5);
  assert.deepEqual(errors,[]);
  console.log('PASS first match, complete totals, friendly, unknown strength, today, no tail, season over');
},{data:d}).catch(e=>{console.error(e);process.exitCode=1;});
