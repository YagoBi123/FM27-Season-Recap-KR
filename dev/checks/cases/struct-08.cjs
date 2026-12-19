module.exports = async function(p, assert) {
  await p.click('[data-y5room=match]');
  const button='#y5Match .ym-hero header [data-ym-ov]', board='.sv2[data-sv-page=board] .ovk-desk';
  await p.waitForSelector(button);
  assert.match(await p.getAttribute(button,'title'), /빠른 표시 6개.*전체 22개/);
  await p.evaluate(() => {
    localStorage.setItem('yagobi.ovmode','minimal');
    localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,pp:true,cap:true,gstrip:true}));
    window.YG.mods.ovmode?.sync();
  });
  await p.click(button);
  await p.waitForSelector(board+' .ovk-reason');
  assert.equal(await p.$$eval(board+' [data-ovkk]',els=>els.length),22);
  assert.match(await p.textContent(board+' .ovk-h'),/전체 22개/);
  const reason=k=>p.$eval(board+' [data-ovkk='+k+']',e=>e.parentElement.querySelector('.ovk-reason')?.textContent||'');
  assert.match(await reason('on'),/최소 모드/);
  assert.equal(await reason('goal'),'');
  await p.evaluate(()=>window.YG.mods.ovmode.choose('basic'));
  assert.equal(await reason('on'),'');
  assert.match(await reason('gstrip'),/기본 모드/);
  await p.evaluate(()=>window.YG.mods.ovmode.choose('broadcast'));
  assert.equal(await p.$$eval(board+' .ovk-reason',els=>els.length),0);
};
