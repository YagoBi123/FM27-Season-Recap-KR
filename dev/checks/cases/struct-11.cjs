module.exports=async(p,a)=>{
  for(const [key,name] of [['nsp','보강 계획'],['xfer','영입 센터']]){
    await p.evaluate(k=>YG.mods.yg5.go(k),key);
    const t='#y5Rail [data-y5tab="'+key+'"][aria-current]';
    await p.waitForSelector(t);
    a.equal(await p.innerText(t),name);
    a.equal(await p.evaluate(()=>YG.state.view),key);
    a.doesNotMatch(await p.innerText('body'),/여름 계획|이적 일기/);
  }
};
