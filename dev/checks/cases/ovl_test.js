// FM 위 모양 A + C (ov-look-v1, jacob 12-12 'A + C 둘 다'): A 또렷하게 (기본) · C 작게 + 순간 카드
// usage: node ovl_test.js <live dir>
const { withCase } = require('./r2_mock.cjs');
// note=1 no longer opens a one-line score/card window. The current chat has
// optional strips and the web board uses st=1. Keep removed UI checks callable.
const retired = process.env.YAGOBI_TEST_PART === 'retired-overlay';
console.log(retired ? 'RETIRED · note=1 + chat race chip' : 'CURRENT · 채팅·웹 정보판·비서 / 옛 순위 칩과 note=1은 retired-overlay 별도');
const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
withCase(process.argv[2], async ({ browser:b, ctl, url:U }) => {
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 1e8, start: 64, date: '2029-04-21', opp: '옥스포드', comp: '프리미어 리그' });
  const errs = [];
  const run = async (ov, fn, plain = false) => {   // one context = one shared localStorage: main page writes the chat feed, overlay pages read it
    const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, screen: { width: 1920, height: 1080 } });
    await ctx.addInitScript(o => { if (!sessionStorage.getItem('ovli')) { sessionStorage.setItem('ovli', '1'); localStorage.setItem('yagobi.overlay', JSON.stringify(o)); } }, ov);
    if (plain) await ctx.addInitScript(() => {
      // Isolate the two-line option. The normal strips remain enabled for F3.
      localStorage.setItem('yagobi.fanchat', JSON.stringify({
        rec: false, pp: false, don: false, mission: false, play: false, sys: false, pred: false
      }));
      localStorage.setItem('yagobi.fcdonlook','row');
    });
    const main = await ctx.newPage(); main.on('pageerror', e => errs.push('main ' + e)); await main.goto(U + '/');
    await main.waitForFunction(() => { try { const f = JSON.parse(localStorage.getItem('yagobi.fcfeed') || 'null'); return f && (f.rows || []).length >= 4; } catch (e) { return false; } }, null, { timeout: 60000 });
    const pg = async q => {
      const p = await ctx.newPage(); p.on('pageerror', e => errs.push(q + ' ' + e));
      await p.goto(U + q);
      if (q.includes('&st=')) {
        await p.waitForFunction(() => document.getElementById('stHost') && window.YG?.mods?.chatboard &&
          !/^(no host|no live match)/.test(YG.mods.chatboard.why()));
      } else if (!q.includes('&note=')) {
        await p.waitForSelector('.ov-fan .ovf-rl .fc-m');
        if (ov.look !== 'c') await p.waitForFunction(() =>
          document.querySelectorAll('.ov-fan .ovf-rl .fc-m').length >= 5 &&
          !!document.querySelector('.ov-fan .ovf-rl .fc-n[style]:not([class*="st-"])'));
        await p.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
        });
      }
      return p;
    };
    const r = await fn(pg, main); await ctx.close(); return r;
  };
  const A = await run({ when: 'match', on: true }, async pg => { const p = await pg('/?overlay=1');
    return p.evaluate(() => { const ms = [...document.querySelectorAll('.ov-fan .ovf-rl .fc-m')], cols = new Set(ms.map(x => { const n = x.querySelector('.fc-n:not([class*="st-"])'); return n ? n.getAttribute('style') : ''; }).filter(Boolean)), rc = document.querySelector('.ov-fan .ovf-race');
      return { cls: document.documentElement.className, n: ms.length, cols: [...cols], fs: ms[0] ? parseFloat(getComputedStyle(ms[0]).fontSize) : 0, race: rc ? rc.textContent : '', hd: !!document.querySelector('.ov-fan .ovf-h') && getComputedStyle(document.querySelector('.ov-fan .ovf-h')).display }; }); });
  ok('A1', /\bovl-a\b/.test(A.cls) && A.n >= 5 && A.fs >= 16, 'A 기본: 채팅 ' + A.n + '줄, 글씨 ' + A.fs + 'px');
  ok('A2', A.cols.length >= 1 && A.cols.every(s => /--nc:#(ffd27a|9fd3ff|ff9d8f)/.test(s)), '닉네임 색은 세 가지뿐: ' + A.cols.join(' '));
  if (retired) {
  ok('A3', /이대로면 \d+위/.test(A.race) && A.hd !== 'none', '채팅 머리에 리그 "이대로면 N위": ' + A.race);
  } else {
    ok('A3-head', !!A.hd && A.hd !== 'none', '기본 채팅 머리 표시');
  }
  const C = retired ? await run({ when: 'match', on: true, look: 'c' }, async (pg, main) => { const p = await pg('/?overlay=1'), n = await pg('/?overlay=1&note=1');
    await n.waitForSelector('#ovRoot .ovc-pill', { timeout: 20000 }).catch(() => { });
    const chat = await p.evaluate(() => { const f = document.querySelector('.ov-fan'), h = f && f.querySelector('.ovf-h'); return { cls: document.documentElement.className, n: f ? f.querySelectorAll('.ovf-rl .fc-m').length : -1, hd: h ? getComputedStyle(h).display : 'none', coach: document.querySelectorAll('#ovChat .ov-coach, .ov-fan .ovf-pin').length, h: document.getElementById('ovRoot').offsetHeight }; });
    const pill = await n.evaluate(() => { const e = document.querySelector('#ovRoot .ovc-pill'); return e ? { t: e.textContent, w: e.getBoundingClientRect().width, sw: e.scrollWidth } : null; });
    const d0 = await (await fetch(U + '/api/live')).json(), m0 = d0.liveMatch.match, id = [m0.date || '', m0.home || '', m0.away || ''].join('|');
    await n.evaluate(id => localStorage.setItem('yagobi.cofeed', JSON.stringify({ id, src: 't', seq: 's' + Date.now(), at: Date.now(), ev: { k: 'tip', text: 'Neufville 오늘 발이 가벼워요. 왼쪽으로 더 몰아줘도 좋아요.', when: '70:05' } })), id);
    await n.waitForSelector('#ovRoot .ovc-mo', { timeout: 6000 }).catch(() => { });
    const mo = await n.evaluate(() => { const e = document.querySelector('#ovRoot .ovc-mo'); return e ? e.textContent : ''; });
    const chat2 = await p.evaluate(() => document.querySelectorAll('#ovChat .ov-coach, .ov-fan .ovf-pin, .ov-fan .ovf-capln').length);
    await n.waitForSelector('#ovRoot .ovc-mo', { state: 'detached', timeout: 9500 }).catch(() => {});
    const back = await n.evaluate(() => ({ mo: !!document.querySelector('#ovRoot .ovc-mo'), pill: !!document.querySelector('#ovRoot .ovc-pill') }));
    return { chat, pill, mo, chat2, back }; }) : await run({when:'match',on:true,look:'c'}, async (pg, main) => {
    const p = await pg('/?overlay=1');
    const chat = await p.evaluate(() => { const f = document.querySelector('.ov-fan'), h = f && f.querySelector('.ovf-h'); return { cls: document.documentElement.className, n: f ? f.querySelectorAll('.ovf-rl .fc-m').length : -1, hd: h ? getComputedStyle(h).display : 'none', coach: document.querySelectorAll('#ovChat .ov-coach, .ov-fan .ovf-pin').length, h: document.getElementById('ovRoot').offsetHeight }; });
    return {chat};
  }, true);
  ok('C1', /\bovl-c\b/.test(C.chat.cls) && C.chat.n > 0 && C.chat.n <= 2 && C.chat.hd === 'none' && C.chat.h <= 110, 'C: 채팅은 머리 없이 ' + C.chat.n + '줄, 창 높이 ' + C.chat.h + 'px');
  if (retired) {
  ok('C2', C.pill && /\d+'/.test(C.pill.t) && /xG/.test(C.pill.t) && C.pill.sw <= C.pill.w + 1, 'C: 위쪽 창은 작은 한 줄 (안 잘림): ' + (C.pill && C.pill.t));
  ok('C3', /Neufville/.test(C.mo) && C.chat.coach === 0 && C.chat2 === 0, 'C: 비서 새 한마디는 위쪽 카드로만 (채팅 창엔 없음): ' + C.mo.slice(0, 40));
  ok('C4', !C.back.mo && C.back.pill, 'C: 8초 뒤 카드가 들어가고 다시 한 줄');
  const K = await run({ when: 'match', on: true, look: 'c', cap: true, capStyle: 'c' }, async pg => { const n = await pg('/?overlay=1&note=1'); await n.waitForSelector('#ovRoot .ovc-pill', { timeout: 20000 }).catch(() => { });
    const d0 = await (await fetch(U + '/api/live')).json(), m0 = d0.liveMatch.match, id = [m0.date || '', m0.home || '', m0.away || ''].join('|');
    await n.evaluate(id => localStorage.setItem('yagobi.cofeed', JSON.stringify({ id, src: 't', seq: 'k' + Date.now(), at: Date.now(), ev: { k: 'tip', text: '말풍선 자막 창이 따로 있어요.', when: '71:00' } })), id); // Negative assertion. Watch for any unwanted card throughout the old three-second window.
    await n.waitForSelector('#ovRoot .ovc-mo', {state:'attached',timeout:3000}).catch(() => {});
    return n.evaluate(() => !!document.querySelector('#ovRoot .ovc-mo')); });
  ok('C5', !K, 'C + 비서 자막 창(오른쪽 위 카드)을 따로 쓰면 위쪽 카드는 안 겹쳐 나옴');
  } else {
    // The native relay carries the projection; the chat no longer prints it.
    // Exercise a real league calculation and the cup suppression independently.
    await run({when:'match',on:true,look:'c'},async (pg,main) => {
      const p = await pg('/?overlay=1');
      const st = await pg('/?overlay=1&st=1');
      const rank = await main.evaluate(() => {
        const m={date:'2029-04-21',home:'연습 구단',away:'원정 구단',comp:'연습 리그',
          live:true,done:false,mineHome:true,hs:0,as:0,hInc:[],aInc:[],time:'67:00'};
        const table=['선두',m.home,'경쟁 구단',m.away].map((team,i)=>({
          team,mine:i===1,pos:i+1,points:[20,15,11,6][i],played:9,gf:10,ga:10
        }));
        const d={career:'ovl',club:m.home,gameDate:m.date,division:m.comp,table,
          liveMatch:{division:m.comp,table:[],scores:[],match:m},next:[],recent:[],roundFx:[]};
        const div=document.createElement('div');
        div.innerHTML=YG.ov3.ovlRace(d,m);
        return [div.textContent,div.querySelector('.rk')?.textContent,YG.ov3.ovlRace(d,{...m,comp:'연습 컵'})];
      });
      ok('A3-data', /^이대로면 2위/.test(rank[0]) && rank[1]==='2위' && rank[2]==='', '리그 순위 전달값과 컵 제외 ' + JSON.stringify(rank));

      // Feed the real stage from a different origin-matched WebView. Renew the
      // short leases just as the desktop does. No native host or app settings.
      const mid = await main.evaluate(() => {
        const m=YG.state.data.liveMatch.match; return [m.date,m.home,m.away].join('|');
      });
      const say='Neufville 오늘 발이 가벼워요.';
      // Keep the producer in its own window. A busy test runner must not
      // stretch a single short caption lease over several cross-page calls.
      const send = (text, where='board', expired=false) => main.evaluate(({mid,text,where,expired}) => {
        clearTimeout(window.ovRenew);
        if (where === 'solo') localStorage.removeItem('yagobi.stage.cap');
        else localStorage.setItem('yagobi.stage.cap',where);
        const stop = Date.now() + 30000;
        const publish = () => {
          const t = Date.now();
          localStorage.setItem('yagobi.boardchat.v1',JSON.stringify({mid,at:t,min:'67:00',cards:[
            {k:'stat',key:'stat',tag:'xG',main:'xG 1.24 – 0.71',rows:[]}
          ]}));
          if (!text) localStorage.removeItem('yagobi.capchat.v1');
          else localStorage.setItem('yagobi.capchat.v1',JSON.stringify({mid,text,minute:'67:00',until:t+(expired?-10:2150)}));
          if (t < stop) window.ovRenew = setTimeout(publish, 700);
        };
        publish();
      },{mid,text,where,expired});
      const stopFeed = () => main.evaluate(() => clearTimeout(window.ovRenew));
      const chatCopy=()=>p.locator('#ovChat .ov-coach, .ov-fan .ovf-pin, .ov-fan .ovf-capln, #ovBoard .cc').count();
      const line='#ovBoard .cc .t';
      await send('');
      await st.waitForSelector('#ovBoard .cb');
      const card=await st.locator('#ovBoard .cb').evaluate(x=>({text:x.textContent,w:x.clientWidth,sw:x.scrollWidth}));
      ok('C2-stage',card.w>0 && card.sw<=card.w+1 && /67′/.test(card.text) && /xG/.test(card.text),'현행 정보판 경기 시각·xG와 가로 잘림 확인 '+JSON.stringify(card));
      await st.evaluate(()=>{
        window.ovWrites=0;
        new MutationObserver(list=>{window.ovWrites+=list.length;}).observe(document.getElementById('ovBoard'),{childList:true});
      });
      await send(say);
      await st.waitForSelector(line);
      const same=()=>st.locator(line).evaluateAll((a,text)=>a.length===1&&a[0].textContent===text&&a[0].offsetHeight>0,say);
      ok('C3-stage',await same() && await chatCopy()===0 && C.chat.coach===0,'현재 정보판에만 비서 한 줄');
      // The duration is part of F1. Check the visible line throughout the seven
      // seconds instead of sleeping between individual cross-window renewals.
      await st.evaluate(() => { window.ovCheck = { start: performance.now(), stable: true, n: 0 }; });
      await st.waitForFunction(({line,say}) => {
        const c = window.ovCheck, a = document.querySelectorAll(line);
        if (a.length !== 1 || a[0].textContent !== say || !a[0].offsetHeight) c.stable = false;
        return ++c.n >= 7 && performance.now() - c.start >= 7000;
      }, {line,say}, {polling:250});
      const { stable, writes } = await st.evaluate(() => ({ stable: window.ovCheck.stable, writes: window.ovWrites }));
      await stopFeed(); // do not remove the caption. The consumer must expire it.
      ok('F1-stage',stable && writes>0 && writes<=3 && await chatCopy()===0,'7초 동안 자막 유지·채팅 중복 없음 · 쓴 횟수 '+writes);
      await st.waitForSelector(line,{state:'detached',timeout:8000});
      ok('C4-stage',await st.locator('#ovBoard .cb').isVisible() && !await st.locator(line).count(),'자막 기한이 지나면 정보판만 유지');
      await send(say,'solo');
      await st.waitForSelector('#ovCapS .cs .t');
      const separate=await st.locator('#ovCapS .cs .t').textContent();
      ok('C5-stage',separate.includes('Neufville') && !await st.locator(line).count() && await chatCopy()===0,'별도 비서 칸만 표시하고 정보판·채팅에 중복 없음');
      await send(say,'board',true);
      await st.waitForSelector('#ovCapS .cs',{state:'detached'});
      ok('F2-stage',await st.locator('#ovBoard .cb').isVisible() && !await st.locator(line).count() && await chatCopy()===0,'기한이 지난 비서 자막은 어느 칸에도 남지 않음');
      await send(say,'chat');
      const cap = p.locator('.ov-fan > .ovf-capln.top .ovf-say');
      await cap.waitFor();
      await st.waitForSelector(line,{state:'detached'});
      await st.waitForSelector('#ovCapS .cs',{state:'detached'});
      ok('F3-chat',await cap.count()===1 && (await cap.textContent())===say && !await st.locator('#ovCapS .cs').count(),'채팅 위쪽을 택하면 그곳에만 한 번 표시');
      await stopFeed();
    });
  }
  const S = await run({}, async (pg, main) => {
    await main.waitForFunction(() => typeof window.YG?.openSettings === 'function');
    await main.evaluate(() => { YG.openSettings('match'); });
    const pick = main.locator('[data-stov="look"][data-v="c"]').first();
    await pick.waitFor({state:'attached'});
    const labels = await main.locator('[data-stov="look"]').allTextContents();
    await pick.evaluate(b => b.click());
    await main.waitForFunction(() => JSON.parse(localStorage.getItem('yagobi.overlay') || '{}').look === 'c');
    const saved = await main.evaluate(() => JSON.parse(localStorage.getItem('yagobi.overlay')).look);
    return {n:labels.length, txt:labels.join('|'), saved};
  });
  ok('S1', S.n === 2 && S.saved === 'c', '설정 › 경기 중 › FM 위 모양 두 칸 (' + S.txt + ') · 누르면 저장: ' + S.saved);

  // Fable 검수 고침: 카드 동안 다시 그리지 않음 · 자막 끔 · 위쪽 창 끔 · 밝은 세트 순위 칩
  if (retired) {
  const R = await run({ when: 'match', on: true, look: 'c' }, async pg => { const n = await pg('/?overlay=1&note=1'); await n.waitForSelector('#ovRoot .ovc-pill', { timeout: 20000 }).catch(() => { });
    const d0 = await (await fetch(U + '/api/live')).json(), m0 = d0.liveMatch.match, id = [m0.date || '', m0.home || '', m0.away || ''].join('|');
    await n.evaluate(() => { window.__mut = 0; new MutationObserver(() => window.__mut++).observe(document.getElementById('ovRoot'), { childList: true }); });
    await n.evaluate(id => localStorage.setItem('yagobi.cofeed', JSON.stringify({ id, src: 't', seq: 'r' + Date.now(), at: Date.now(), ev: { k: 'tip', text: '카드 동안 다시 그리기 점검이에요.', when: '70:00' } })), id);
    const start = await n.evaluate(() => performance.now());
    await n.waitForFunction(t => performance.now() - t >= 7000, start, {polling:250});
    return n.evaluate(() => window.__mut); });
  ok('F1', R <= 3, 'C 카드가 떠 있는 7초 동안 위쪽 창을 ' + R + '번만 다시 그림');
  const F2 = await run({ when: 'match', on: true, look: 'c', cap: false }, async pg => { const n = await pg('/?overlay=1&note=1'); await n.waitForSelector('#ovRoot .ovc-pill', { timeout: 20000 }).catch(() => { });
    const d0 = await (await fetch(U + '/api/live')).json(), m0 = d0.liveMatch.match, id = [m0.date || '', m0.home || '', m0.away || ''].join('|');
    await n.evaluate(id => localStorage.setItem('yagobi.cofeed', JSON.stringify({ id, src: 't', seq: 'f' + Date.now(), at: Date.now(), ev: { k: 'tip', text: '자막을 끈 사람에겐 안 보여요.', when: '70:00' } })), id);
    await n.waitForSelector('#ovRoot .ovc-mo', {state:'attached',timeout:3000}).catch(() => {});
    return n.evaluate(() => !!document.querySelector('#ovRoot .ovc-mo')); });
  ok('F2', !F2, '비서 자막을 직접 끄면 C에서도 카드가 안 나옴');
  }
  const F3 = await run({ when: 'match', on: true, look: 'c', cap: true, capStyle: 'pin', gslive: false }, async pg => { const p = await pg('/?overlay=1');
    await p.waitForSelector('.ov-fan .ovf-rows .ovf-rl .fc-m');
    return p.evaluate(() => { const f = document.querySelector('.ov-fan'), rs = f && f.querySelector('.ovf-rows'); return { n: f ? f.querySelectorAll('.ovf-rl .fc-m').length : -1, rh: rs ? rs.offsetHeight : 0, fh: f ? f.offsetHeight : 0, sh: f ? f.scrollHeight : 0 }; }); });
  ok('F3', F3.n > 0 && F3.rh >= 50 && F3.sh <= F3.fh + 2, 'C + 위쪽 정보창 끔: 비서는 채팅으로 돌아오고 채팅 줄도 보임, 상자 안 잘림 ' + JSON.stringify(F3));
  if (retired) {
  const F4 = await run({ when: 'match', on: true }, async (pg, main) => { await main.evaluate(() => localStorage.setItem('yagobi.ovset', 'paper')); const p = await pg('/?overlay=1'); await p.waitForSelector('.ov-fan .ovf-race .rk', { timeout: 15000 }).catch(() => { });
    return p.evaluate(() => { const e = document.querySelector('.ov-fan .ovf-race .rk'); return e ? getComputedStyle(e).color : ''; }); });
  ok('F4', F4 === 'rgb(255, 209, 102)', '밝은 세트(종이)에서도 순위 숫자는 금색: ' + F4);
  } else {
    await run({when:'match',on:true},async(pg,main)=>{
      await main.evaluate(()=>localStorage.setItem('yagobi.ovset','paper'));
      const p=await pg('/?overlay=1');
      const box=p.locator('body.ysk-ovset-paper #ovFan > .ov-fan');
      await box.waitFor();
      ok('F4-chat',await box.isVisible() && await box.locator(':scope > .ovf-h').isVisible() &&
        await box.locator('.ovf-rl .fc-m').count()>=5,'종이 세트 채팅 머리와 실제 대화 표시');
    });
  }

  const F5 = await run({ when: 'match', on: true }, async pg => { const p = await pg('/?overlay=1');
    return p.evaluate(() => { const rl = document.querySelector('.ov-fan .ovf-rl'); if (!rl) return ''; const d = document.createElement('div'); d.className = 'fc-m'; d.innerHTML = '<b class="fc-n st-mgr">매니저</b> <span class="fc-t">x</span>'; rl.appendChild(d); return getComputedStyle(d.querySelector('.fc-n')).color; }); });
  ok('F5', F5 && F5 !== 'rgb(201, 209, 221)', 'A: 매니저 · BJ 닉네임은 자기 색 그대로: ' + F5);
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 3).join(' / '));
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2])); console.log(rows.filter(r => r[1]).length + '/' + rows.length);
  process.exitCode = rows.every(r => r[1]) ? 0 : 1;
}, { data: require('./r12_fixtures.cjs').data('desk'), timeout: 158000 })
  .catch(e => { console.error(e); process.exitCode = 2; });
