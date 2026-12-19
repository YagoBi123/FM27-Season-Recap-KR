module.exports=async(p,a)=>{
  const go=async k=>{
    await p.evaluate(k=>YG.mods.yg5.go(k),k);
    await p.waitForSelector('body[data-y5key="'+k+'"]');
  };
  for(const k of ['matches','comps']){
    await go(k);
    await go('story');
    const shortcut='#y5Rail [data-y5tab=game]';
    a.equal(await p.innerText(shortcut),'⚽ 경기 준비 ↗');
    await p.click('[data-y5room=match]');
    await p.waitForSelector('body[data-y5key="'+k+'"]');
    await go('story');
    await p.click(shortcut);
    await p.waitForSelector('body[data-y5key=game]');
  }
  a.equal(await p.evaluate(()=>YG.mods.yg5.title('game',true)),'라이브');
};
