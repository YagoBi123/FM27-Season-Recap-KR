// 홈 화면: 가판대 card in the right column under 다음 경기 and above 감독 체크리스트 (jacob 12-11), exactly one of it;
// and the 홈 요새 · 원정 군단 card keeps both tiles when the core sends one side only ('원정 어디간거지'). usage: node ksd_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27288);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ksd-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode:'idle', date:'2027-10-18' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  for (const W of [1280, 1920, 2200]) {
    const pg = await b.newPage({ viewport: { width: W, height: 1000 } }); pg.on('pageerror', e => errs.push(String(e)));
    await pg.route('**/api/live*', async rt => { const res = await rt.fetch(); let j; try { j = await res.json(); } catch (e) { return rt.fulfill({ response: res }); } if(j && j.club) {
      // This fixture has no side cards. Send exactly one from the core;
      // the client must keep it and synthesize the absent away side.
      j.sides=[{kind:'home',title:'홈 요새',level:2,detail:'시험 홈 요새',levels:['모래성','나무 울타리','돌담','성채','강철 요새']}];
    } rt.fulfill({ response: res, json: j }); });
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
    await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(6000); await pg.evaluate(() => { try { YG.navGo('now'); } catch (e) { } }); await sleep(4000);
    const r = await pg.evaluate(() => { const v = document.querySelector('#view-now'), ks = v.querySelectorAll('.ks-card'), ck = v.querySelector('.card.brief.nb-info'), k = ks[0];
      const nx=k?.previousElementSibling,slot=k?.parentElement;
      const home=v.querySelector('.td-sides .ts-c.home'), away=v.querySelector('.td-sides .ts-c.away');
      const rect=k?.getBoundingClientRect();
      return {
        n:ks.length, visible:!!(rect?.width && rect?.height && getComputedStyle(k).visibility==='visible'),
        beforeCk:!!(k && ck && k.nextElementSibling===ck),
        afterNext:!!(nx && /다음 경기/.test(nx.textContent)),
        wide:!!(slot?.matches('.ha-top:not(.noks) > .ha-ks') &&
          slot.previousElementSibling?.matches('.ha-hero') && slot.nextElementSibling?.matches('.ha-fx')),
        parent:slot?.className, prev:nx?.className, next:k?.nextElementSibling?.className,
        tiles:v.querySelectorAll('.td-sides .ts-c').length, home:home?.title==='시험 홈 요새',
        away:!!(away && away.textContent.includes('원정 군단'))
      };
    });
    ok('one' + W, r.n===1 && r.visible, W + ': one visible 가판대 card: ' + JSON.stringify(r));
    if(W>=2060) ok('header'+W,r.wide,W+': 가판대 in the header slot between the hero and fixtures');
    else ok('place' + W, r.beforeCk && r.afterNext, W + ': under 다음 경기, right above 감독 체크리스트');
    ok('sides' + W, r.tiles === 2 && r.home && r.away, W + ': 홈 요새 + 원정 군단 tiles both drawn');
    await pg.close();
  }
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
