// Isolated browser fixtures. The production transfer feed has dates only.
async function seed(page,id) {
  await page.evaluate(id=>{
    const d=YG.state.data;
    if (!id || id==='youth') {
      const person=(id,name,pos,foot)=>({id,name,pos,foot,cohort:d.season,cohortGuess:false,
        track:{id,name,cohort:d.season,joined:'2029-03-15'}});
      d.youth={...d.youth,players:[
        person(401,'M. Park','LB','왼발'),person(402,'J. Reed','D (C)','Left'),
        person(403,'T. Cole','D (L)','Right'),person(404,'R. Ellis','CB','오른발')
      ]};
    }
    if (!id || id==='fax') {
      const date='2029-01-31', fax=(id,player,club,time)=>({id,player,club,date,time,confirmed:true});
      d.market={...d.market,deadlineDay:date,announcements:[
        fax(721,'J. Hart','위건','14:18'),fax(722,'L. Gray',d.club,'16:03'),
        fax(723,'A. Mills',d.club,'09:41'),fax(724,'S. Wood',d.club,'22:27')
      ]};
    }
  },id);
}
module.exports=async function puzzle(page,assert) {
  const open=id=>page.evaluate(id=>YG.mods.round2.open(id),id);
  const wallet=()=>page.evaluate(()=>YG.shop.wallet());
  const main=page.locator('#r2-content'), slots=main.locator('[data-pz-slot]');
  const swap=async(i,j)=>{await slots.nth(i).click(); await slots.nth(j).click();};
  const check=()=>main.locator('[data-pz-action=check]').click();
  const initial=await wallet();
  assert.equal(await page.evaluate(()=>YG.mods.r2puzzle.items({d:YG.state.data}).length),0);
  await seed(page);
  const audit=await page.evaluate(()=>{
    const d=YG.state.data, mod=YG.mods.r2puzzle, [b,a,c,f]=d.youth.players, [other,x,y,z]=d.market.announcements;
    const yes=(id,fields)=>mod.items({d:{...d,...fields}}).some(it=>it.id===id);
    const youth=players=>yes('youth',{youth:{players}}), fax=(announcements,props={})=>yes('fax',{market:{...d.market,announcements,...props}});
    return {
      youth:youth([b,a,c]),
      invalidYouth:[
        {cohortGuess:true},{cohortGuess:undefined},{foot:null},{pos:null},{foot:'미상'},{id:0},{cohort:'2027/28'},
        {track:{...c.track,joined:'~2028/29'}},{track:{...c.track,joined:'2029-05-01'}},{track:{...c.track,id:401}}
      ].filter(p=>youth([b,a,{...c,...p}])).length,
      duplicate:youth([b,a,a,c]),disconnected:youth([b,a,{...c,pos:'ST'}]),
      extraOnly:fax([other,x,y]),dateOnly:fax([x,y,z],{deadlineDay:undefined}),
      wrong:[{time:null},{time:y.time},{time:'23:70'},{date:'2029-01-30'},{id:x.id},{confirmed:false},
        {confirmed:undefined},{club:null},{player:y.player}].filter(p=>fax([x,y,{...z,...p}])).length,
      future:fax([x,y,z],{deadlineDay:'2030-01-31'}),foreign:fax([x,other,{...y,club:'더비'}])
    };
  });
  assert.deepEqual(audit,{youth:true,invalidYouth:0,duplicate:false,disconnected:false,extraOnly:true,
    dateOnly:false,wrong:0,future:false,foreign:false});
  await open('youth');
  assert.equal(await slots.count(),3);
  await swap(1,2);
  assert.match(await main.innerText(),/모두 이었어요/);
  assert.deepEqual(await main.locator('.pz-join b').allTextContents(),['왼발','LB']);
  assert.equal(await wallet(),initial);
  const ring=main.locator('[data-r2buy=youth]');
  await page.evaluate(()=>YG.state.data.youth.players.pop());
  await ring.click();
  await ring.waitFor({state:'detached'});
  assert.equal(await wallet(),initial);
  await seed(page,'youth');
  await open('youth');
  await ring.click();
  await slots.nth(3).waitFor();
  assert.equal(await wallet(),initial-800);
  await swap(1,2);
  assert.match(await main.innerText(),/고리를 닫았어요/);
  assert.equal(await main.locator('.pz-join').count(),4);
  await main.locator('[data-pz-action=restart]').click();
  assert.ok(await slots.first().isEnabled());
  await open('fax');
  await check();
  assert.equal(await main.locator('time').count(),0);
  await swap(0,1);
  await swap(1,2);
  await check();
  assert.deepEqual(await main.locator('time').allTextContents(),['09:41','16:03','22:27']);
  assert.equal(await wallet(),initial-800);
  await main.locator('[data-pz-mode=extra]').click();
  assert.ok(await slots.first().isDisabled());
  await main.locator('[data-r2buy=fax]').click();
  await main.locator('[data-pz-action=check]').waitFor();
  assert.equal(await wallet(),initial-1100);
  await swap(0,1);
  await swap(1,2);
  await check();
  assert.deepEqual(await main.locator('time').allTextContents(),['09:41','14:18','16:03']);
  await open('fax');
  assert.equal(await main.locator('[data-r2buy]').count(),0);
  assert.equal(await wallet(),initial-1100);
};
module.exports.seed=seed;
