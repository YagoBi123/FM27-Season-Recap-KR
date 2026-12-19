module.exports=async(p,a)=>{
  const btn='[data-y5news]';
  await p.waitForSelector('#y5Desk .yd-paper');
  a.match(await p.innerText('#y5Desk .yd-paper'),/구단 기사/);
  const n=await p.evaluate(()=>document.querySelectorAll('#v6alerts [data-nfi]').length+
    [...document.querySelectorAll('#v6alerts .nf-cnt span')].reduce((sum,e)=>sum+Number(e.textContent.match(/\d+/)?.[0]||0),0));
  a.equal(await p.innerText(btn),(await p.$('#v6alerts'))?'확인할 일 '+n+'건':'확인할 일 없음');
  if(await p.$('#v6alerts')){
    await p.click(btn);
    await p.waitForSelector('#v6alerts');
    a.equal(await p.getAttribute(btn,'aria-expanded'),'true');
  }else a.ok(await p.isDisabled(btn));
};
