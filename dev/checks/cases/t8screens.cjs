// Optional screen checks on the local Bradford mock. Pass "before" for the YagoBet baseline.
'use strict';
const run = require('./yb_cup.cjs');
const fs = require('node:fs'), path = require('node:path');
const before = process.argv[4] === 'before';
const edition = path.basename(path.dirname(process.argv[2])) === 'SeasonRecapAI' ? 'ai' : 'basic';
const size = Number(process.argv[5]) || 1280;
const out = process.env.TOP8_SHOTS, mode = before ? 'before' : 'after';
// Render a second pass with transparent text. Compare each visible text run
// with its actual background, including the fabric and ticket gradients.
async function contrast(page) {
  const png = await page.screenshot({style:'#t8-stage *{-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke-color:transparent!important}'});
  return page.evaluate(async src => {
    const img = new Image();
    img.src = 'data:image/png;base64,'+src; await img.decode();
    const node = document.createElement('canvas');
    node.width=img.width; node.height=img.height;
    const g = node.getContext('2d',{willReadFrequently:true});
    g.drawImage(img,0,0);
    const lum = rgb => rgb.slice(0,3).reduce((v,c,i)=>{
      const s=c/255;
      return v+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4);
    },0);
    const px = (x,y) => Array.from(g.getImageData(Math.round(x),Math.round(y),1,1).data);
    let min = 22, example = '', count = 0;
    const walk = document.createTreeWalker(document.getElementById('t8-stage'), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const t = walk.currentNode, p = t.parentElement;
      if (!t.data.trim() || p.closest('svg,option')) continue;
      const range = document.createRange(); range.selectNodeContents(t);
      const c = getComputedStyle(p);
      g.fillStyle = c.color; g.fillRect(0,0,1,1);
      const fg = lum(px(0,0));
      for (const r of range.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        for (const f of [.15,.5,.85]) {
          const x = r.left + r.width*f, y = r.top + r.height*.48;
          if (document.elementFromPoint(x,y) !== p) continue;
          const bg = lum(px(x,y)), ratio = (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05);
          ++count;
          if (ratio < min) { min = ratio; example = t.data.trim().slice(0,22); }
        }
      }
    }
    return {contrast:+min.toFixed(3),example,count};
  },png.toString('base64'));
}


run(async function screens(p, assert) {
  await p.setViewportSize({width:size, height:size*9/16});
  await require('./t8shop.cjs').seed(p);
  await require('./t8goals.cjs').seed(p);
  await p.evaluate(() => {
    const H = YG.ybx_, s = H.shop(), line = goalSeed.line;
    s.ybBook.log = s.ybBook.log.filter(q => q.key !== line.key);
    H.record(s,{...line,id:line.fixture,at:100,amt:10000,win:0});
    H.save();
  });
  const go = view => p.evaluate(view => YG.showView(view),view);
  const shot = async (id, detail = false) => {
    await p.mouse.move(5,15);
    await p.locator('#toasts .toast button[aria-label="닫기"]').evaluateAll(nodes => nodes.forEach(n=>n.click()));
    await p.waitForTimeout(330);
    await p.evaluate(() => document.fonts.ready.then(() => {}));
    if (detail) {
      const info = await p.evaluate(() => {
        const main = document.querySelector('#t8-stage'), body = main.querySelector('#t8-body');
        const nodes = [...main.querySelectorAll('*')].filter(n => n.getClientRects().length);
        const text = nodes.filter(n => [...n.childNodes].some(t=>t.nodeType===3 && t.textContent.trim()));
        const clipped = text.filter(n=>n.clientWidth && n.scrollWidth>n.clientWidth+2 && !['OPTION','SELECT'].includes(n.tagName)).map(n=>[n.className,n.textContent.slice(0,18)]);
        const components = [...main.querySelectorAll('.t8-panel,.t8d-card,.tc-ticket,.t8g-board,.tc-cloth,.t8g-card,.tc-thread,.t8d-picks>button,.t8d-list li,.t8g-step,.t8-tabs button,.t8-main,.tc-names>div')];
        const ratios = components.map(n=>n.getBoundingClientRect()).filter(r=>r.height && r.width).map(r=>r.width/r.height);
        return {font:Math.min(...text.map(n=>parseFloat(getComputedStyle(n).fontSize))), clipped,
          width:body.scrollWidth-body.clientWidth, height:body.scrollHeight-body.clientHeight,
          min:Math.min(...ratios), max:Math.max(...ratios), count:ratios.length};
      });
      const colors = await contrast(p);
      console.log(id,JSON.stringify(info),JSON.stringify(colors));
      assert.ok(colors.count>0 && colors.contrast >= 4.5);
      assert.equal(info.height,0);
      assert.deepEqual(info.clipped,[]);
      assert.ok(info.font >= 11 && info.width <= 1 && info.count > 0);
      assert.ok(info.min >= .5 && info.max <= 4);
    }
    if (out) {
      const dir = path.join(out,edition,String(size));
      fs.mkdirSync(dir,{recursive:true});
      await p.screenshot({path:path.join(dir, mode+'-'+id+'.png'),animations:'disabled'});
    }
  };
  await go('cards');
  if (!before) await p.waitForSelector('[data-t8-door=cards] [data-t8-open=duo]');
  await p.waitForTimeout(3800);
  await shot('01-album');
  await go('deck');
  if (!before) await p.waitForSelector('[data-t8-door=deck] [data-t8-open=swap]');
  await shot('02-deck');
  await go('ach');
  if (!before) await p.waitForSelector('[data-t8-ten] .t8-link');
  await shot('03-achievements');
  await p.evaluate(() => YG.shop.open());
  await p.waitForSelector(before ? '#ys2' : '[data-t8-shop] [data-t8-open=pair]');
  await shot('04-shop');
  await p.click('#ys2 [data-do=close]');
  await p.evaluate(() => YG.ybRecords());
  await p.waitForSelector(before ? '#ybrSlips tbody tr' : '[data-t8-pick] .t8-link');
  await shot('05-journal');
  await p.click('[data-ybr-close]');
  if (before) return;
  const initial = await require('./t8deck.cjs').seed(p);
  const open = async (id,v={}) => {
    assert.ok(await p.evaluate(([id,v]) => YG.mods.top8.open(id,v),[id,v]));
    await p.locator('#t8-stage[data-page="'+id+'"]').waitFor();
  };
  await go('cards');
  await open('swap',initial);
  await shot('06-P01-swap',true);
  await open('pair');
  await shot('07-C01-pair',true);
  await open('duo');
  await shot('08-P02-duo',true);
  await p.locator('button.t8-btn[data-g-scene="1"]').click();
  await p.locator('[data-g-order]').click();
  await p.locator('[data-t8buy=scarf]').click();
  await p.waitForFunction(()=>YG.mods.t8shop.list('scarf').length===1);
  await shot('09-C02-scarf',true);
  await open('ten',{value:'Bobby Pointon'});
  await shot('10-P05-ten',true);
  await open('quiz');
  await shot('11-P03-quiz',true);
  await open('stitch');
  await p.locator('[data-tcpick=s1]').selectOption({index:2});
  await p.locator('[data-tcpick=s2]').selectOption({index:2});
  await shot('12-C03-stitch',true);
  await open('pick');
  await shot('13-P20-pick',true);
}, {bradford:true}).catch(e=>{console.error(e);process.exitCode=1;});
