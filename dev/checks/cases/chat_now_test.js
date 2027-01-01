// chat-now-v1 (jacob 12-28 card '여섯 가지 전부'): the chat knows the margin, the two legs, the other fans, our goal in the season; the poll, the buttons and the bought emotes fit the match
// usage: node chat_now_test.js [live | repo root] [port] [shot dir]     (a 5-0 second leg from 36' to full time; accelerated match and chat clocks)
const main=require('./r13_case.cjs');
const fs=require('node:fs'),path=require('node:path'),LIVE=main.paths().live;
const SHOT=main.extra,sleep=ms=>new Promise(r=>setTimeout(r,ms));
let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
// Replay one source of nicknames and dialogue without replacing any
// templates or outcomes. Main and overlay need distinct writer IDs.
const seed=Number(process.env.CHAT_SEED || 1228)>>>0;
function seedChat(seed) {
  let n=(seed+(typeof location==='object' && /overlay=1/.test(location.search)?1:0))>>>0;
  Math.random=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
}
console.log('chat seed',seed);
const savedRandom=Math.random;
seedChat(seed);
// ── the module alone: what each score, half and leg allows ──
(function () {
  const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const Y = { state: { data: {} } }; new Function('window', fs.readFileSync(path.join(LIVE, 'mod-fcnow.js'), 'utf8'))({ YG: Y }); const N = Y.fcNow;
  const mk = (us, ts, min, o = {}) => { const m = { date: '2027-10-20', home: 'A', away: 'B', comp: o.comp || '챔피언스리그', stage: o.stage || '16강', leg2: !!o.l1 }; Y.state.data = { liveMatch: { match: m }, squad: o.squad || [], recent: o.l1 ? [{ date: '2027-10-06', comp: m.comp, opp: 'B', gf: o.l1[0], ga: o.l1[1] }, { date: '2027-08-01', comp: '친선', opp: 'B', gf: 9, ga: 9 }] : [{ date: '2027-10-06', comp: m.comp, opp: 'B', gf: 2, ga: 1 }] };
    return { id: '2027-10-20|A|B', ctx: { cs: '우리', os: '상대', fk: 'x'.repeat(15) + 'k' }, snap: Object.assign({ us, ts, min, mh: true, scoreOK: true }, o.s), seen: { half: min > 46 }, over: o.over, recent: [], q: [] }; };
  const all1 = (C, sit, rv) => { const s = new Set(); for (let i = 0; i < 400; i++) { if (N._day()) { N._day().agAt = 0; N._day().kdAt = 0; } C.snap.r = i; (N.pool(sit, C, rv) || []).forEach(t => s.add(N.say(C, t))); } return [...s]; };
  let a = all1(mk(1, 0, 60), 'idleW'); ok('M1', !a.some(x => /합계|1차전/.test(x)) && a.every(x => N._L.cl.includes(x)), '한 골 차에 1차전 기록이 아니면 점수 차·합계 말 없음 (' + a.length + ')');
  a = all1(mk(5, 0, 55, { l1: [2, 1] }), 'idleW'); ok('M2', a.some(x => x === '합계 7-1 괜찮아 괜찮아') && a.some(x => /1차전 2-1 때/.test(x)) && a.includes('이거 녹화 맞지?') && !a.some(x => /전반에/.test(x)) && !a.some(x => /\{(lk|uk|agg|gk|tk|l1)\}|undefined/.test(x)), '5-0에 1차전 2-1: 합계 7-1과 큰 점수 차 말 (' + a.length + ')');
  a = all1(mk(3, 0, 30, { l1: [0, 4] }), 'idleW'); ok('M3', a.includes('합계로 한 골 모자라다') && !a.some(x => /다음 상대/.test(x)), '1차전 0-4면 3-0이어도 합계로 한 골 모자람');
  a = all1(mk(4, 0, 70, { l1: [3, 0], stage: '결승' }), 'idleW'); ok('M4', !a.some(x => /다음 상대|다음 라운드/.test(x)), '결승에서는 다음 상대 말 없음');
  a = all1(mk(0, 5, 70, { comp: '프리미어 리그' }), 'idleL'); ok('M5', a.length > 10 && !a.some(x => /여유|편하|챔스|챔피언/.test(x)), '크게 질 때 말 ' + a.length + '개, 탓하는 말 없음');
  a = all1(mk(5, 0, 70, { l1: [2, 1] }), 'idleW', true); const b = all1(Object.assign(mk(5, 0, 70), { snap: { us: 5, ts: 0, min: 70, mh: false, scoreOK: true } }), 'idleW', true); ok('M6', a.some(x => /원정 버스/.test(x)) && a.some(x => /합계/.test(x)) && !b.some(x => /원정 버스|원정석/.test(x)), '상대 팬: 원정 온 팬만 버스 이야기');
  const C5 = mk(5, 0, 70), C1 = mk(1, 0, 70), bad = ['1골 무조건 믿는다', '심장아 버텨라', '이제 흐름 왔다', '골 언제 나옴?', '오늘 공격 어디 감', '상대가 내려앉았다 ㅠㅠ', '후반엔 무조건 넣는다 저는 믿습니다', '후반 초반만 넘기면 된다', '제발 넣어라', '상대 오늘 작정하고 나왔네'];
  ok('M7', bad.every(t => !N.fits(t, C5)) && bad.every(t => N.fits(t, C1)) && !N.fits('오늘 승점 3 냄새 남', C1) && N.fits('심장아 버텨라', mk(3, 0, 71, { l1: [0, 4] })), '5-0에 안 맞는 말 ' + bad.length + '개가 걸러지고 1-0에서는 그대로');
  const every = Object.values(N._L).flat().concat(Object.values(N._T).flat().flatMap(t => t[1].map(s => s[1]))); ok('M8', every.every(t => t.replace(/\{\w+\}/g, 'xxx').length <= 24) && !every.some(t => /바보|못하|나가라|경질|꺼져|죽|방출|팔아/.test(t)), '모두 한 줄 길이, 심한 말 없음 (' + every.length + '개)');
  const sq = [{ name: 'Kim Son', goals: 27, assists: 3, apps: 30 }, { name: 'Lee Park', goals: 12, assists: 8, apps: 30 }], G = mk(5, 0, 60, { squad: sq, s: { scorerOK: true, gsOK: true, g: 'Son', a: 'Park', t3Scorer: 'Kim Son', gs: 28, men: [{ name: 'Kim Son', goals: 1 }, { name: 'Lee Park', assists: 1 }] } }), t = N.season(G).filter(e => e[1]).flatMap(e => e[1]);
  ok('M9', t.includes('이걸로 시즌 28호골이다') && t.includes('30골까지 두 개 남음') && t.includes('둘이 합쳐 시즌 40골이다') && t.includes('Park 시즌 9도움째'), '시즌 28호골, 30골까지 두 개, 둘이 40골, 9도움째'); G.snap.gsOK = false; ok('M10', !N.season(G).length, '기록이 확실하지 않으면 시즌 이야기 없음');
})();
Math.random=savedRandom;
main.run(async ({browser:b, dir:RUN, url:U}) => {
  const RATE = +(process.env.CHAT_RATE || 12);
  const start = speed => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed, start: 36, date: '2027-10-20', others: 1 }));
  start(1e8); // keep 36' until the two pages are up
  const errs = [], ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await ctx.addInitScript(seedChat,seed);
  // Share one clock between main and overlay. Advance the worker heartbeat
  // too. Nine virtual seconds per minute allow the alternating current
  // and former player conversations (50-90 s, then 60-100 s) to run
  // several times before the final whistle, including with a busy queue.
  await ctx.addInitScript(({epoch,rate})=>{
    const now = Date.now;
    Date.now = () => epoch + (now()-epoch)*rate;
    const url = URL.createObjectURL.bind(URL);
    URL.createObjectURL = blob => {
      if (blob instanceof Blob && blob.type==='text/javascript') {
        const head='if (typeof importScripts==="function") { const repeat=self.setInterval.bind(self); self.setInterval=(fn,ms,...xs)=>repeat(fn,ms/'+rate+',...xs); }\n';
        return url(new Blob([head,blob],{type:blob.type}));
      }
      return url(blob);
    };
    const repeat=window.setInterval.bind(window), later=window.setTimeout.bind(window);
    window.setInterval=(fn,ms,...xs)=>repeat(fn,ms/rate,...xs);
    window.setTimeout=(fn,ms,...xs)=>later(fn,ms/rate,...xs);
  },{epoch:Date.now(),rate:RATE});
  await ctx.addInitScript(() => { try { for (const [k, v] of [['v6', '1'], ['v6.tour', '1'], ['whatsnew', '9.9.9'], ['v6.lcol2', 'chat']]) localStorage.setItem('yagobi.' + k, v); localStorage.setItem('yagobi.ovbox', JSON.stringify({ chat: { w: 455, h: 560 } })); } catch (e) { } });
  const EV = [[12, 'h', 9], [20, 'h', 10], [28, 'h', 9], [33, 'h', 8], [35, 'h', 10], [62, 'a'], [70, 'h', 9]];
  await ctx.route(/\/api\/live/, async r => { const x = await r.fetch(), t = await x.text(); let j; try { j = JSON.parse(t); } catch (e) { return r.fulfill({ response: x, body: t }); }
    const m = j.liveMatch && j.liveMatch.match; if (m && m.hs != null) { const mn = parseInt(m.time, 10) || 0, on = EV.filter(e => e[0] <= mn), nm = i => (j.squad || [])[i] ? j.squad[i].name : (m.hMen[i] || {}).name;
      // While ratings are unavailable a manager poll at +5 must use
      // goals. With ratings available it may legitimately choose MOM.
      if(mn<62)m.hMen.forEach(p=>delete p.rating);
      const names = m.hMen.map(p => p.name); m.comp = '챔피언스리그'; m.stage = '16강'; m.leg2 = true; m.hs = String(on.filter(e => e[1] === 'h').length); m.as = String(on.filter(e => e[1] === 'a').length);
      m.hInc = on.filter(e => e[1] === 'h').map(e => ({ type: '1', time: String(e[0]), p: names[e[2]], p2: names[7] })); m.aInc = on.filter(e => e[1] === 'a').map(e => ({ type: '1', time: String(e[0]), p: m.aMen[9].name })); m.hMen.forEach(p => { p.goals = m.hInc.filter(e => e.p === p.name).length; p.assists = m.hInc.filter(e => e.p2 === p.name).length; });
      const S0 = parseInt(j.season, 10), sea = k => (S0 - k) + '/' + String((S0 - k + 1) % 100).padStart(2, '0'), exs = [['Joe Pigott', 'ST', 61, 120, '노리치', '£7M'], ['Omar Bexley', 'CB', 6, 88, '밀월', '£2M'], ['Dan Agyei', 'LW', 22, 75, '번리', null], ['Tom Jarvis', 'RB', 7, 60, null, '£1M']];   // chat-men-v1
      j.legends = (j.legends || []).concat(exs.map((e, i) => ({ id: 9900 + i, name: e[0], list: [{ s: sea(2), a: Math.round(e[3] / 2), g: Math.round(e[2] / 2), x: 5, r: 7.1 }, { s: sea(1), a: Math.floor(e[3] / 2), g: Math.floor(e[2] / 2), x: 6, r: 7.2 }] })));
      j.gone = exs.map((e, i) => ({ id: 9900 + i, name: e[0], date: S0 + '-08-0' + (i + 1), to: e[4] || '찰튼', fee: e[5], free: !e[5], loan: false, nowClub: e[4], nowPos: e[1], nowApps: 9, nowGoals: 5, nowRating: 7.3 }));
      j.recent = [{ date: '2027-10-06', comp: '챔피언스리그', opp: m.away, home: false, res: 'W', gf: 2, ga: 1 }].concat(j.recent || []); (j.squad || []).forEach(p => { if (p.name === names[9]) p.goals = 25; if (p.name === names[7]) { p.goals = 11; p.assists = 6; } }); }
    return r.fulfill({ response: x, body: JSON.stringify(j) }); });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().snap && YG.fcNow, null, { timeout: 60000 });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); const F = YG.mods.fanchat._fc(); if (F && F.shop) { F.shop.own = F.shop.own || {}; F.shop.own['emote.cheer'] = 1; F.shop.own['emote.meme'] = 1; } });
  const o = await ctx.newPage(); o.on('pageerror', e => errs.push('ov ' + e)); await o.addInitScript(() => { window.__ovHot = 2; }); await o.setViewportSize({ width: 480, height: 640 }); await o.goto(U + '/?overlay=1');
  // Do not miss a line while the overlay still loads fonts or mounts.
  await o.waitForSelector('.ov-fan .ovf-rl .fc-m',{state:'attached',timeout:15000});
  await o.evaluate(async()=>{await document.fonts.ready;});
  start(9/RATE);
  let sent=false, observed=false;
  const measured=new Set();
  const limit = Date.now()+820000/RATE+12000;
  const log = [], seen = new Set(); const tallSet = new Set(); let polls = new Set(), btn = new Set(), tall = 0, tallEx = '', shots = 0, note = '', men = null;
  for (;;) {
    if (Date.now()>limit) throw Error('mock match did not reach full time');
    const r = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return { min: C.snap.min, over: !!C.over, D: YG.fcMen && !C.over ? (d => ({ n: d.n, k: d.k, m: d.m, wait: d.at - Date.now(), men: Object.keys(d.men), said: Object.keys(d.said) }))(YG.fcMen._day(C)) : null, q: C.q.length, us: C.snap.us, ts: C.snap.ts, hot: C.hype, m: C.msgs.map(m => ({ id: m.id, t: m.t, w: m.who && (m.who.staff || m.who.per) || m.sys || '', re: m.re || '', em: /fc-ems/.test(m.html || ''), px: m.px ? m.px.q || m.px.tx : '', x: String(m.html || '').replace(/<[^>]+>/g, '') })), poll: C.msgs.filter(m => m.px && m.px.c === 'poll').map(m => [m.px.q, m.px.nt || '']), b: (JSON.parse(localStorage.getItem('yagobi.fcplay') || '{}').b || []).map(x => x.t) }; });
    r.m.forEach(m => { if (!seen.has(m.id)) { seen.add(m.id); log.push(Object.assign(m, { sc: r.us + '-' + r.ts })); } }); r.poll.forEach(x => { polls.add(x[0]); if (x[1]) note = x[1]; }); r.b.forEach(x => btn.add(x));
    // Preserve the long reply actually seen at 455 px even if the random
    // roster changes. Supply a chat record, never CSS or a replacement row:
    // the normal feed, badge renderer and overlay lay it out.
    if (!sent && r.min>=40) {
      sent=await p.evaluate(()=>{
        const F=YG.mods.fanchat, C=F._debug();
        if (!F._lead() || C.syncAt) return false;
        C.mid=(C.mid||0)+1;
        C.msgs.push({id:C.mid,at:Date.now(),t:C.snap.min,who:{nick:'공차는직장인02',per:'crowd'},
          re:'벤치워머',html:'이따 인사나 하면 좋겠다 👏 '});
        return true;
      });
    }
    const result=await o.evaluate(()=>{
      const L=[...document.querySelectorAll('.ov-fan .fc-m')].filter(e=>!e.classList.contains('sys'));
      const h=[],detail=[];
      let observed=false;
      for (const e of L) {
        const rect=e.getBoundingClientRect(), label=e.className+' '+Math.round(rect.height)+' '+e.textContent;
        const known=e.textContent.includes('↳@벤치워머공차는직장인02 이따 인사나 하면 좋겠다 👏');
        if (known && rect.height>0) observed=true;
        if (rect.height>44) h.push(label);
        if (known || rect.height>44) {
          const widths=sel=>Array.from(e.querySelector(sel)?.getClientRects()||[],r=>Math.round(r.width));
          detail.push({label,box:document.querySelector('#ovRoot')?.offsetWidth,row:Math.round(rect.width),
            reply:widths('.fc-re'),author:widths('.fc-n'),text:widths('.fc-t'),sticker:widths('.fc-ep')});
        }
      }
      return {h,observed,detail};
    });
    observed ||= result.observed;
    for (const detail of result.detail) {
      const line=JSON.stringify(detail);
      if (!measured.has(line)) { measured.add(line); console.log('chat line',line); }
    }
    const h=result.h;
    if (h.length) { tall+=h.length; tallEx=h[0]; h.forEach(x=>tallSet.add(x)); }
    if(r.min>=48&&!shots){
      shots=await p.evaluate(()=>{
        const F=YG.mods.fanchat,C=F._debug();
        // The break now reserves the same interaction slot for a quiz.
        // Exercise its normal controls. Do not clear the question internally.
        if(YG.fcJoin?.busy?.(C)==='quiz'){F._play('j:seen');F._play('j:z:0');}
        if(YG.fcJoin?.busy?.(C))return 0;
        if(!C.msgs.some(m=>m.px?.c==='poll'&&m.px.open))F._play('poll');
        return C.msgs.some(m=>m.px?.c==='poll'&&m.px.open)||C.q.some(j=>j.x?.px?.open)?1:0;
      });
    } if (r.min >= 54 && shots === 1) { shots = 2; await p.evaluate(() => YG.mods.fanchat._play('be')); }
    if (SHOT && (r.min !== +fs.existsSync(SHOT + '/x') && !fs.existsSync(SHOT + '/ov-' + r.min + '.png'))) await o.screenshot({ path: SHOT + '/ov-' + String(r.min).padStart(2, '0') + '.png' });
    r.D && (men = r.D); if (r.over && log.length && shots < 90) shots = 90; else if (shots >= 90) shots++; if (shots > 100) break; await sleep(1500/RATE);
  }
  fs.writeFileSync(path.join(SHOT || RUN, 'log.txt'), log.map(m => m.t + "' " + m.sc + ' [' + m.w + ']' + (m.em ? '*' : '') + (m.re ? ' @' + m.re : '') + ' ' + m.x).join('\n')); if (SHOT) console.log('     log ' + path.join(SHOT,'log.txt'));
  const fans = log.filter(m => m.w && !/^(mod|goal|conc|bj|mgr|poll)$/.test(m.w)), tx = fans.map(m => m.x), own = fans.filter(m => m.w !== 'rival');
  ok('L1', tx.some(x => /합계|1차전/.test(x)), '합계 이야기: ' + tx.filter(x => /합계|1차전/.test(x)).slice(0, 4).join(' / ')); ok('L2', !own.some(m => /1골 무조건|심장아|이제 흐름 왔|골 언제|공격 어디|내려앉|무조건 넣는다/.test(m.x)), '큰 점수 차에 안 맞는 말 없음');
  ok('L3', fans.some(m => m.w === 'rival'), '상대 팬: ' + fans.filter(m => m.w === 'rival' && !/^우리 쪽/.test(m.x)).map(m => m.x).slice(0, 5).join(' / ')); ok('L4', tx.some(x => /28호|28골|30골|합쳐|시즌 합계|도움째/.test(x)), '시즌 기록: ' + tx.filter(x => /28호|28골|30골|합쳐|시즌 합계|도움째/.test(x)).join(' / '));
  ok('P1', [...polls].some(q => /몇 골까지/.test(q)) && ![...polls].some(q => /지킬 수|최종 결과/.test(q)), '투표: ' + [...polls].join(' / ')); ok('P2', /웃는 중/.test(note), '골 뒤 투표 한 줄: ' + note); ok('P3', btn.has('봐주지 말자') && btn.has('벤치도 다 뛰어 보자'), '단추: ' + [...btn].join(' / '));
  const old = ['Pigott', 'Bexley', 'Agyei', 'Jarvis'], ex = tx.filter(x => old.some(n => x.includes(n))); ok('N1', ex.length >= 2, '떠난 선수 이야기 ' + ex.length + '줄: ' + ex.slice(0, 5).join(' / ') + ' ' + JSON.stringify(men));
  // X2: a long name may push a line onto its second row, by wrap2-v1 in app.css (12-09: a second row instead of a cut; 52 px).
  // A third row fails, and so do too many second rows: one in fifty new fan lines at most.
  const em = fans.filter(m => m.em); ok('X1', em.every(m => (m.x.match(/[가-힣]/g) || []).length >= 4), '이모티콘 ' + em.length + '번: ' + em.map(m => m.x).slice(0, 6).join(' / ')); fs.writeFileSync((SHOT || RUN) + '/tall.txt', [...tallSet].join('\n')); const T2 = [...tallSet].filter(x => !/st-(bj|mgr|mod)|⚽ 선수|개월/.test(x)); const T3 = T2.filter(x => +(/ (\d+) /.exec(x) || [])[1] > 53); ok('X2', observed && !T3.length && T2.length <= Math.max(3, fans.length / 50), (observed?'':'긴 답글 누락 · ')+'두 줄로 넘친 새 팬 말 ' + T2.length + '/' + fans.length + ', 세 줄 ' + T3.length + ' (직원·구독 배지 줄은 원래 두 줄까지: ' + (tallSet.size - T2.length) + ') ' + T2.slice(0,6).join(' / ')); ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 2).join(' '));
  console.log(all ? 'OK chat-now' : 'FAIL chat-now'); process.exitCode = all ? 0 : 1;
}).catch(main.fail);
