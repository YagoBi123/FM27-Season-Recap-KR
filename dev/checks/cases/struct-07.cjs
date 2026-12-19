module.exports=async function(p,assert){
  await p.keyboard.press('Control+k');
  await p.waitForSelector('.yf-ov .yf-it');
  await p.waitForFunction(()=>window.YG?.mods?.findrooms!==undefined);
  const q=await p.evaluate(()=>{
    const hit=q=>window.YG.find._search(q).find(x=>x.g==='화면');
    const labels=['시즌 데이터','데이터 랩','데이터 카드','기록 홈','결산·커리어','영입 센터','이적 일기','여름 계획','보강 계획','라운지','업적 벽','팀','매치센터'];
    const ids=labels.map(q=>hit(q)?.id), room=hit('데이터 랩')?.s;
    const node=document.querySelector('#subs .sub[data-view="matches"] span'), before=node.textContent;
    try {
      node.textContent='내 일정 모아보기';
      return {ids,room,custom:hit('내 일정 모아보기')?.id,previous:hit('일정 · 리포트')?.id};
    }finally{ node.textContent=before; }
  });
  assert.deepEqual(q.ids,['lab','lab','lab','lobby','lobby','xfer','xfer','nsp','nsp','story','trophy@wall','squad@list','game']);
  assert.match(q.room,/기록|시즌 데이터/);
  assert.equal(q.custom,'matches');
  assert.equal(q.previous,'matches');
  // 7.1 TOP5 fxfind also lists each 위건 fixture; the club entry opens all matches with them.
  await p.keyboard.press('Escape');
  await p.evaluate(()=>window.YG.find._search('위건').find(x=>x.g==='경기 상대').go());
  await p.waitForSelector('#y7MatchLinks[open] .ml-row');
  assert.match(await p.locator('#y7MatchLinks').innerText(),/위건/);
  await p.keyboard.press('Escape');
  await p.evaluate(()=>window.YG.navGo('ach'));
  await p.locator('#view-ach [data-nav="trophy@wall"]').first().click();
  await p.waitForFunction(()=>window.YG.state.view==='trophy' && window.YG.state.trTab==='wall');
};
