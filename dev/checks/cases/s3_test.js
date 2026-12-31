// Shop2 kept the season set, displays, trims and the old one-match tickets.
// Run the unaltered 6.0.9 screen checks with YAGOBI_TEST_PART=legacy-shop3.
if (process.env.YAGOBI_TEST_PART !== 'legacy-shop3') {
  const assert = require('node:assert/strict');
  const { withCase } = require('./r2_mock.cjs'), F = require('./r5_fixture.cjs');
  const d = JSON.parse(JSON.stringify(F.data('mid')).replace(/202[678](?=-)/g, y=>String(+y+1)));
  d.season='2028/29';
  d.careerSeasons.forEach(r=>r.season=r.current?d.season:'2027/28');
  withCase(process.argv[2], async ({context,ctl,url})=>{
    ctl({mode:'idle',date:d.gameDate,season:d.season});
    const ctx=await context({viewport:{width:1366,height:768}});
    const p=await ctx.newPage(), errors=[];
    p.setDefaultTimeout(4500);
    p.on('pageerror',e=>errors.push(e.message));
    await F.setup(p,'claude-classic');
    await p.goto(url+'/'); await F.ready(p,'claude-classic');
    await p.waitForFunction(()=>window.YG?.shop?.__x?.ensure()&&YG.shop.__x3,{},{timeout:15000});
    const el=(op,k)=>p.locator('#ys2 [data-do="'+op+'"]'+(k==null?'':'[data-val="'+k+'"]')+':visible').first();
    const tap=(op,k)=>el(op,k).click();
    const details=async k=>{
      await p.evaluate(k=>YG.shop.open(k.replace('.',':')),k);
      await p.locator('#ys2 .ys2-detail .ys2-cta[data-val="'+k+'"]').waitFor();
    };
    const paid=()=>p.evaluate(()=>YG.shop.__x.shop().spent);
    const keys=()=>p.locator('#ys2 .ys2-grid [data-do=pick]').evaluateAll(a=>a.map(e=>e.dataset.val).sort());
    const mirror=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('yagobi.sh3')||'{}'));
    const accept=async (k,raw)=>{
      const was=await paid();
      await tap('buy',k);
      assert.equal(await paid(),was,k+' waits for confirmation');
      await tap('accept');
      assert.equal(await paid(),was+raw,k+' charge');
      if(!k.startsWith('use.')){
        const bill=await p.evaluate(k=>{const s=YG.shop.__x.shop();return [s.own[k],s.paid[k]?.[0]];},k);
        assert.deepEqual(bill,[1,raw],k+' ownership and receipt');
      }
    };
    await p.evaluate(()=>YG.shop.open());
    await p.waitForFunction(()=>document.querySelector('#ys2 .ys2-frame')&&!!document.querySelector('#ysShopStyle')?.sheet);
    const start=await p.evaluate(()=>{
      const X=YG.shop.__x;
      if(!X.shop2Tx(s=>{s.earned=(s.spent||0)+60000000;delete s.shop2Deal;}))throw Error('synthetic wallet');
      YG.shop.shop2.refresh();
      return [X.shop().spent,X.shop().earned];
    });
    const nav=await p.locator('#ys2 .ys2-nav button').evaluateAll(btn=>btn.map(b=>b.dataset.val));
    assert.deepEqual(nav,['room','sets','mine'],'current shop top');
    assert.match(await p.locator('#ys2 .ys2-wallet').innerText(),/60,000\s*Y/);
    await tap('go','sets');await tap('tab','season');
    const season=['ovchat','ovtop','ovpred','cback','nplate','ovgoal'].map(c=>c+'.s28');
    assert.deepEqual(await keys(),season.slice().sort(),'exactly the six season editions');
    const sale=await p.evaluate(()=>{
      const X=YG.shop.__x,Z=YG.shop.__x3;
      const chat=X.item('ovchat','s28');
      return [Z.yy(),chat[2],chat[4],!!X.item('ovchat','s27'),YG.shop.shop2.price('ovchat.s28')];
    });
    assert.deepEqual(sale,[28,900000,'sea:28',false,800],'season, catalogue and present tier');
    console.log('PASS S1-2 shop, wallet and season');
    for(const [i,key] of season.entries()){
      if(i)await details(key);else await tap('detail',key);
      if(!i)assert.match(await p.locator('#ys2 .ys2-detail-panel h3').first().innerText(),/28\/29/);
      await accept(key,800000);
      if(!i){
        await p.waitForFunction(()=>!!document.querySelector('#ovpCss')?.sheet);
        const worn=await p.evaluate(()=>[document.body.className,localStorage.getItem('yagobi.ovparts'),getComputedStyle(document.body).getPropertyValue('--ovchat-l')]);
        for(const id of ['ovchat-s28','ovchat-sea']){
          assert.ok(worn[0].split(/\s+/).includes('ysk-'+id),id+' applied');
          assert.ok((worn[1]||'').split(' ').includes(id),id+' exported');
        }
        assert.match(worn[2],/28\/29/,'season colour sheet carries the stamp');
      }
      assert.equal(!!(await mirror()).pl?.includes('28/29'),i===5,'season plaque only after all six');
    }
    const past=await p.evaluate(()=>{
      const X=YG.shop.__x, S=YG.shop.shop2;
      if(!X.shop2Tx(s=>{s.own['ovtop.s27']=1;}))throw Error('old season item');
      return [!!X.item('ovtop','s27'),X.own('ovtop','s27'),!!S.quote('ovchat.s27').blocked,!!S.quote('ovtop.s26').blocked,!!S.refundInfo('ovtop.s27')];
    });
    assert.deepEqual(past,[true,true,true,true,false],'old season retained, no new purchase or refund');
    console.log('PASS S3-5 season stamp, full set and old records');

    await tap('go','room');await tap('tab','ticket');
    assert.deepEqual(await keys(),['use.frame','use.gold','use.rem'],'record tickets only');
    for(const key of ['use.chant','use.evt','use.paper']){
      await details(key);
      assert.ok(await el('buy',key).isDisabled(),key+' cannot be sold by a deep link');
    }
    // These older reservations remain usable. They were paid in a prior version.
    const queue=await p.evaluate(()=>{
      const X=YG.shop.__x;
      if(!X.shop2Tx(s=>{
        const x=s.x3||(s.x3={});
        x.q={chant:{at:7},evt:{at:8,v:'side'},paper:{at:9}};
        s.ttLog=[{id:'2028-11-03|case',at:100,res:'w',legs:[{}],odds:2,win:500000}];
      }))throw Error('old reservations');
      // Check the persisted state independently of the helper used by the match-day poster.
      const readMirror=()=>JSON.parse(localStorage.getItem('yagobi.sh3')||'{}');
      const held=readMirror().paperQ;
      const before=X.wallet(), tests=['chant','evt','paper'].map(k=>[
        YG.fcHas(k,'m1'),YG.fcUse(k,'m1'),YG.fcUse(k,'m1'),YG.fcUse(k,'m2'),YG.fcHas(k,'m2')
      ]);
      const m=readMirror();
      return [tests,X.wallet()-before,Object.keys(X.shop().x3.q),held,m.paperQ||0,m.paperMk];
    });
    assert.deepEqual(queue,[[[true,true,true,false,false],['side','side','side','',''],[true,true,true,false,false]],0,[],1,0,'m1'],'once per match, no second debit');
    console.log('PASS S5b-7 old tickets blocked and used once');
    await details('use.frame');
    assert.ok(await el('buy','use.frame').isDisabled());
    await el('sp-choose','use.frame').selectOption('2028-11-03|case|100');
    await accept('use.frame',800000);
    assert.deepEqual((await mirror()).frame.map(f=>f.id),['2028-11-03|case|100']);
    assert.ok(await el('buy','use.frame').isDisabled(),'one use for the same record');
    assert.equal(await el('sp-choose','use.frame').count(),0);
    console.log('PASS S8 record ticket and one record');

    // shop2-gold-r12. The current fictional side earned summit (first
    // after twelve games), but not clean20. Exercise the actual picker.
    await details('use.gold');
    assert.ok(await el('buy','use.gold').isDisabled());
    const ids=await p.locator('#ys2 select[data-val="use.gold"] option').evaluateAll(L=>L.map(e=>e.value));
    assert.ok(ids.includes('summit')&&!ids.includes('clean20'),'gold lists only earned achievements');
    await el('sp-choose','use.gold').selectOption('summit');
    await accept('use.gold',800000);
    assert.deepEqual((await mirror()).gold,['summit']);
    assert.equal(await p.locator('#ys2 select[data-val="use.gold"] option[value="summit"]').count(),0);
    console.log('PASS S8b earned achievement marked once');
    const player=d.squad[0];
    await details('big.statue');
    assert.ok(await el('buy','big.statue').isDisabled());
    await el('sp-choose','big.statue').selectOption(player.id+'|'+player.name);
    await accept('big.statue',8100000);
    await details('big.stand');
    assert.ok(await el('buy','big.stand').isDisabled());
    await el('sp-name','big.stand').fill('한솔 스탠드');await tap('sp-accept','big.stand');
    await accept('big.stand',3600000);
    const m=await mirror();
    assert.deepEqual([m.statue.id,m.statue.n,m.stand],[player.id,player.name,'한솔 스탠드']);
    assert.equal(await p.evaluate(()=>YG.sh3().stand),m.stand,'stand exposed to match-day poster');
    console.log('PASS S9 statue and stand');
    await details('ovchat.s28');
    const cost=await paid();await tap('sp-level','ovchat.s28|trim|2');
    assert.equal(await paid(),cost,'trim now free');
    assert.deepEqual(await p.evaluate(()=>[YG.shop.__x.shop().shop2Trim['ovchat.s28'],document.body.classList.contains('ysk-lv2-ovchat'),localStorage.getItem('yagobi.ovparts').split(' ').includes('lv2-ovchat')]),[2,true,true]);
    console.log('PASS S10 trim');
    await tap('close');await p.evaluate(()=>YG.navGo('trophy@room'));
    await p.waitForFunction(()=>document.querySelector('#view-trophy .ysh-stat')&&!!document.querySelector('#sh3Css')?.sheet);
    assert.equal((await p.locator('#view-trophy .ysh-stat .ysh-st-pl b').innerText()).trim(),player.name.split(' ').at(-1));
    assert.match(await p.locator('#view-trophy .ysh-pl').first().innerText(),/28\/29/);
    assert.ok(await p.locator('#view-trophy .ysh-fr').first().isVisible());
    await p.evaluate(()=>YG.navGo('ach@car'));
    const play=p.locator('#view-ach .yach details[data-yasec="play"]');
    await play.waitFor();
    if(!await play.evaluate(e=>e.open))await play.locator('summary').click();
    const badge=play.locator('.badge.ysk-gild');
    await badge.waitFor();
    assert.equal((await badge.locator('b').innerText()).trim(),'정상에 서다');
    assert.equal((await badge.locator('.ysk-gl').innerText()).trim(),'금박');
    console.log('PASS S11 trophy cabinet and achievement');
    const h=await p.evaluate(()=>YG.shop.hist());
    const total=6*800000+2*800000+8100000+3600000;
    assert.equal(h.earned,start[1]);
    assert.equal(h.spent,start[0]+total);
    assert.equal(h.wallet,60000000-total);
    assert.equal(h.buys.filter(i=>/28\/29/.test(i.nm)).length,6,'season receipts');
    assert.ok(h.buys.some(i=>i.pr===800000&&/정상에 서다/.test(i.nm)));
    assert.ok(h.buys.some(i=>i.pr===8100000&&/동상/.test(i.nm)));
    assert.ok(h.buys.some(i=>i.pr===3600000&&/응원석/.test(i.nm)));
    assert.ok(h.buys.some(i=>i.pr===800000&&/2028-11-03/.test(i.nm)));
    assert.deepEqual(errors,[]);
    console.log('PASS S12-13 receipts, exact wallet, JS errors');
    await ctx.close();
  },{data:d}).catch(e=>{console.error(e);process.exitCode=1;});
} else {
// 코인샵 3차 (shop round 3, 6.0.9): 시즌 에디션 · 한 번 쓰기 · 큰 목표 · 부품 다듬기 · new shop top. usage: node s3_test.js <live dir> [port]
// Mock data only (bfd_idle sample, season 2028/29). exit 0 = all pass.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27331);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 's3-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, speed: 2, start: 20, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }); const errs = [];
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(500); if (await p.evaluate(() => !!(window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await sleep(1500);
  const E = f => p.evaluate(f);
  await E(() => { const X = YG.shop.__x; X.ensure(); const s = X.shop(); s.earned = (s.spent || 0) + 60000 * 1000; X.save(); YG.shop.open(); });
  await sleep(1500);
  // S1 top: money row, goal bar, chips row, six tabs, 이번 시즌 first, shop3 loaded
  const top = await E(() => ({ m: document.querySelectorAll('#ysk-shop .sh-money .sh-m').length, g: !!document.querySelector('#ysk-shop .sh-goal3'), t: [...document.querySelectorAll('#ysk-shop .sh-tabs3 button:not(.sh-wt)')].map(b => b.textContent.trim()), w: !!document.querySelector('#ysk-shop .sh-worn3'), grid: !!document.querySelector('#ysk-shop .sh-slots'), s3: document.querySelectorAll('#ysk-shop .s3-it').length }));
  ok('S1 top', top.m === 3 && top.g && top.w && !top.grid && top.t.length === 6 && /이번 시즌/.test(top.t[0]) && top.s3 === 6, JSON.stringify(top).slice(0, 160));
  // S2 season items: current only, req sea:28, past season can't be bought
  const sea = await E(() => { const X = YG.shop.__x, Z = YG.shop.__x3, yy = Z.yy(); const it = X.item('ovchat', 's' + yy), past = X.item('ovchat', 's' + (yy - 1)); const s = X.shop(); s.own['ovtop.s' + (yy - 1)] = 1; X.apply(); const pastOwned = X.item('ovtop', 's' + (yy - 1)); return { yy, it: it && [it[1], it[2], it[4]], past: !!past, pastOwned: !!pastOwned, buyPast: Z.buy('ovtop', 's' + (yy - 2)) }; });
  ok('S2 season items', sea.yy === 28 && sea.it && sea.it[1] === 900000 && sea.it[2] === 'sea:28' && !sea.past && sea.pastOwned && !sea.buyPast, JSON.stringify(sea));
  // S3 buy + wear → classes + overlay key
  await E(() => { document.querySelector('#ysk-shop [data-shbuy="ovchat.s28"]').click(); });
  await sleep(600);
  const w1 = await E(() => ({ cls: document.body.className, key: localStorage.getItem('yagobi.ovparts'), css: !!document.getElementById('ovpCss') }));
  ok('S3 wear season', /ysk-ovchat-s28/.test(w1.cls) && /ysk-ovchat-sea/.test(w1.cls) && /ovchat-s28/.test(w1.key) && /ovchat-sea/.test(w1.key) && w1.css, w1.key);
  // S4 season colours reach the preview (var set)
  const v = await E(() => { const e = document.querySelector('#ysk-shop .ovpv .ysk-ovchat-s28'); return e ? getComputedStyle(e).getPropertyValue('--ovchat-l').trim() : ''; });
  ok('S4 season stamp', /28\/29/.test(v), v);
  // S5 complete the set → 시즌 패 in mirror
  await E(() => { const X = YG.shop.__x, Z = YG.shop.__x3; Z.SEA.forEach(e => { if (!X.own(e[0], 's28')) Z.buy(e[0], 's28'); }); X.save(); X.apply(); });
  const m1 = await E(() => JSON.parse(localStorage.getItem('yagobi.sh3') || '{}'));
  ok('S5 set plaque', (m1.pl || []).indexOf('28/29') >= 0, JSON.stringify(m1.pl));
  // S5b 응원가 (fcp-v1) and 팬 이벤트 (fcevt kick, 6.0.9 yb-v1) rows both show now that the match side reads them (use-ready-v1)
  const hid = await E(async () => { document.querySelector('#ysk-shop [data-shtop="use"]').click(); await new Promise(r => setTimeout(r, 50)); const a = !!document.querySelector('#ysk-shop [data-s3use="chant"]') && !!document.querySelector('#ysk-shop [data-s3use="evt"]') && !!document.querySelector('#ysk-shop [data-s3use="paper"]'); const R = YG.shop.__x3.ready; R.chant = 1; R.evt = 1; YG.shop.__x.draw(); return a; });
  ok('S5b chant + evt shown', hid, String(hid));
  // S6 one-use queue + fcHas/fcUse (once per match, idempotent in the same match)
  const u = await E(() => { const X = YG.shop.__x, s = X.shop(), sp0 = s.spent, e0 = s.earned; document.querySelector('#ysk-shop [data-shtop="use"]').click(); document.querySelector('#ysk-shop [data-s3use="chant"]').click();
    const sp1 = s.spent; const h1 = YG.fcHas('chant', 'm1'), u1 = YG.fcUse('chant', 'm1'), u2 = YG.fcUse('chant', 'm1'), u3 = YG.fcUse('chant', 'm2'), h2 = YG.fcHas('chant', 'm2');
    return { paid: sp1 - sp0, earned: s.earned - e0, h1, u1, u2, u3, h2, log: (s.x3.log || []).length }; });
  ok('S6 chant', u.paid === 200000 && u.earned === 0 && u.h1 && u.u1 && u.u2 && !u.u3 && !u.h2, JSON.stringify(u));
  // S7 팬 이벤트: pick then buy, fcUse returns the kind
  const ev = await E(async () => { const s = YG.shop.__x.shop(); document.querySelector('#ysk-shop [data-s3use="evt"]').click(); await new Promise(r => setTimeout(r, 50)); document.querySelector('#ysk-shop [data-s3pick="side"]').click(); await new Promise(r => setTimeout(r, 50)); document.querySelector('#ysk-shop [data-s3go="evt"]').click(); return { q: s.x3.q.evt && s.x3.q.evt.v, has: YG.fcHas('evt', 'm3'), use: YG.fcUse('evt', 'm3') }; });
  ok('S7 event', ev.q === 'side' && ev.has === 'side' && ev.use === 'side', JSON.stringify(ev));
  // S8 paper: one at a time
  const pa = await E(() => { const s = YG.shop.__x.shop(), sp0 = s.spent; document.querySelector('#ysk-shop [data-s3use="paper"]').click(); const b2 = document.querySelector('#ysk-shop [data-s3use="paper"]'); return { paid: s.spent - sp0, again: !!b2, m: JSON.parse(localStorage.getItem('yagobi.sh3') || '{}').paperQ }; });
  ok('S8 paper', pa.paid === 300000 && !pa.again && pa.m === 1, JSON.stringify(pa));
  // S9 big: statue + stand → trophy room + mirror
  await E(async () => { const s = YG.shop.__x.shop(); document.querySelector('#ysk-shop [data-shtop="big"]').click(); await new Promise(r => setTimeout(r, 50)); document.querySelector('#ysk-shop [data-s3big="statue"]').click(); await new Promise(r => setTimeout(r, 50)); const o = document.querySelector('#ysk-shop .s3-pick [data-s3pick]:not([data-s3pick=""])'); o.click(); await new Promise(r => setTimeout(r, 50)); document.querySelector('#ysk-shop [data-s3save="statue"]').click(); await new Promise(r => setTimeout(r, 50));
    document.querySelector('#ysk-shop [data-s3big="stand"]').click(); await new Promise(r => setTimeout(r, 50)); const i = document.querySelector('#ysk-shop [data-s3name]'); i.value = '스완 스탠드'; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#ysk-shop [data-s3save="stand"]').click(); });
  const m2 = await E(() => JSON.parse(localStorage.getItem('yagobi.sh3') || '{}'));
  ok('S9 big', m2.statue && m2.statue.n && m2.stand === '스완 스탠드', JSON.stringify({ st: m2.statue, sd: m2.stand }));
  // S10 부품 다듬기 Lv2 on the worn season chat frame → class + overlay key
  const lv = await E(() => { const s = YG.shop.__x.shop(), sp0 = s.spent; const bt = document.querySelector('#ysk-shop [data-s3lv="ovchat.s28"]'); if (bt) bt.click(); return { paid: s.spent - sp0, cls: /ysk-lv2-ovchat/.test(document.body.className), key: localStorage.getItem('yagobi.ovparts') }; });
  ok('S10 Lv2', lv.paid === 360000 && lv.cls && /lv2-ovchat/.test(lv.key), JSON.stringify(lv));
  // S11 trophy room shows the corner
  await E(() => { YG.shop.__x.draw && null; document.querySelector('#ysk-shop [data-shclose]').click(); YG.navGo('trophy'); }); await sleep(1800);
  const tr = await E(() => ({ st: !!document.querySelector('.ysh-room .ysh-stat'), pl: !!document.querySelector('.ysh-room .ysh-pl'), css: !!document.getElementById('sh3Css') }));
  ok('S11 trophy room', tr.st && tr.pl && tr.css, JSON.stringify(tr));
  // S12 가계부 lines + wallet never grew from any of this
  const h = await E(() => { const H = YG.shop.hist(); return { n: H.buys.filter(x => /응원가|팬 이벤트|신문|다듬기|동상|응원석|에디션|채팅 창 틀/.test(x.nm)).length }; });
  ok('S12 가계부', h.n >= 4, JSON.stringify(h));
  ok('S13 errors', errs.length === 0, errs.slice(0, 3).join(' | ') || 'none');
  rows.forEach(r => console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + ' · ' + r[2]));
  console.log(rows.filter(r => r[1]).length + '/' + rows.length);
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
}
