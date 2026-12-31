// 🌅 프리시즌 홈 + 📖 시즌 프리뷰 (prs-v1, jacob 12-14) 경우의 수. usage: node prs_test.js <live dir> [port] → exit 0 = all pass.
// Synthetic inputs are built per run by r12_fixtures.cjs.
// Pre-season home at 1280/1600/1920 (four boxes, preview card, no overflow, no tiny text), the preview page (chapters, 8 경우의 수, Korean particles),
// '평소 홈 보기', FM read missing, then in season (opener drawn → 개막전 맞음, book POST for the in-FM recap) and season end (왕좌 · 승격팀 judged).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27269);
const FIX = require('./r12_fixtures.cjs').file('prs');
// prs-12-fixture. This process owns FIX. Keep the 11 starters in its friendly reports.
{
  const d=JSON.parse(fs.readFileSync(FIX,'utf8')), deal=d.market.arrivals[0];
  const bench=d.squad[d.squad.length-1];
  Object.assign(bench,{name:deal.player,age:21});
  Object.assign(deal,{club:deal.from,id:bench.id});
  Object.assign(d.youth.players[0],{id:9055,ovr:67});
  d.squad[0].sharp=48;
  d.lineup[0].sharp=48;
  d.careerSeasons=[{season:'2027/28',club:d.club,division:'EFL 챔피언십',position:1,outcome:'승격'}];
  fs.writeFileSync(FIX,JSON.stringify(d));
}
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'prs-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', gdate: '2028-07-09' }, o || {})));
const MATCHES = fs.readFileSync(FIX.replace('.json', '_matches.json'), 'utf8'), PREVIEW = FIX.replace('.json', '_preview.json');
ctl(); fs.copyFileSync(PREVIEW, path.join(RUN, 'preview.json'));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: FIX }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const C = await b.newContext(); const errs = [];   // one context: the season store carries from page to page
  const open = async (W, keep) => {
    const pg = await C.newPage(); await pg.setViewportSize({ width: W, height: 1000 }); pg.on('pageerror', e => errs.push(W + ' ' + String(e)));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(([M, keep]) => { if (!keep) localStorage.clear(); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.matches.Test|2026-07-01', M); }, [MATCHES, keep]);
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    for (let i = 0; i < 40; i++) { await sleep(400); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
    await pg.evaluate(() => document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()));
    return pg;
  };
  const wait = async (pg, sel, n) => { for (let i = 0; i < (n || 25); i++) { if (await pg.evaluate(s => !!document.querySelector(s), sel)) return true; await sleep(300); } return false; };
  // ── pre-season home ──
  for (const W of [1280, 1600, 1920]) {
    const pg = await open(W);
    ok('band' + W, await wait(pg, '#view-now .pk .pk-tl'), '개막 카운트다운 홈');
    await wait(pg, '#view-now .pk-ax .m', 30);
    const r = await pg.evaluate(() => {
      const v = document.getElementById('view-now'), q = s => v.querySelectorAll(s).length;
      const cells = [...v.querySelectorAll('.pk-cd, .pk-rd, .pk-tl > div > em')], over = cells.filter(c => c.scrollWidth > c.clientWidth + 2).map(c => c.className);
      const tiny = [...v.querySelectorAll('.pk *')].filter(e => !e.closest('svg') && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 11).map(e => e.textContent.trim().slice(0, 20));
      return { cells: q('.pk-cd'), pl: q('.pk-pt > div'), tl: q('.pk-tl > div'), todo: q('.pk-td > div'), old: q('.ha642, .cols.now3, .prs-band'), skel: q('.skel .sk-note'), zeroTable: !!v.querySelector('.card.standings, .tbl-card'), over, tiny, txt: v.textContent };
    });
    ok('cells' + W, r.cells >= 5 && r.pl === 11 && r.tl >= 4 && r.todo >= 2, 'boxes ' + r.cells + ' · XI ' + r.pl + ' · 일정 ' + r.tl + ' · 할 일 ' + r.todo);
    ok('sources' + W, /Sundrop/.test(r.txt) && /감각 낮은 1명/.test(r.txt) && /지난 시즌이 남긴 숙제/.test(r.txt), 'signing in squad, one starter below 60%, last season rank');
    ok('one' + W, r.old === 0, 'nothing of the usual 홈 under it');
    ok('noskel' + W, !/데이터 없음/.test(r.txt), '\'데이터 없음\' gone');
    ok('fit' + W, !r.over.length, r.over.join(' | ') || 'no box overflows');
    ok('tiny' + W, !r.tiny.length, r.tiny.slice(0, 4).join(' | ') || 'no text under 11px');
    ok('facts' + W, /1승 1무/.test(r.txt) && /D-27/.test(r.txt) && /개막전/.test(r.txt) && /3-0 승/.test(r.txt), 'friendlies 1-1-0, D-27, opener');
    if (W === 1920) {
      await pg.evaluate(() => YG.navGo('predict')); ok('page', await wait(pg, '#view-predict .prs-page .prs-sc', 30), 'preview page');
      const p = await pg.evaluate(() => { const v = document.getElementById('view-predict'); return { ch: v.querySelectorAll('.ps-cd').length, sc: v.querySelectorAll('.prs-sc > div').length, txt: v.textContent, empty: /리그 경기가 조금 더 쌓이면/.test(v.textContent), fmtOpen: !!document.getElementById('v6fmt') }; });
      ok('chapters', p.ch >= 7, p.ch + ' boxes');
      ok('scen', p.sc === 8, p.sc + ' 경우의 수');
      ok('josa', !/이\(가\)|은\(는\)|을\(를\)/.test(p.txt), 'particles chosen');
      ok('story', /24년 만의 우승/.test(p.txt) && /2연패/.test(p.txt) && /27년 만/.test(p.txt) && /로즈 더비/.test(p.txt) && /이스트 미들랜즈 더비/.test(p.txt), 'champion gap, 연패, our return, derby born/gone');
      ok('tidy', !p.empty && !p.fmtOpen, 'empty forecast boxes hidden, 0-point table gone');
      // 지켜볼 선수 + pictures (jacob 12-14 '득점왕 · 도움왕 · 유소년 · 기대되는 이적생' + '이미지 · 그래프')
      const w = await pg.evaluate(() => { const v = document.getElementById('view-predict'), c = v.querySelector('.c-wt'); return { wt: !!c, txt: c ? c.textContent : '', ld: v.querySelectorAll('.ps-men > div').length, dots: v.querySelectorAll('.ps-dot').length, spd: v.querySelectorAll('.ps-sp > div').length, crests: v.querySelectorAll('.ps-im').length, road: v.querySelectorAll('.ps-g').length, over: c ? [...c.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible' && !/ellipsis/.test(getComputedStyle(e).textOverflow)).length : -1 }; });
      ok('watch', w.wt && w.ld >= 5 && /Soni Redfin/.test(w.txt) && /Miku Airball/.test(w.txt) && /Riko Strongsea/.test(w.txt) && /Sundrop/.test(w.txt) && /Yu Wavecrest/.test(w.txt), '지켜볼 선수: ' + w.ld + ', signings, ours, youth · '+w.txt.slice(0,240));
      ok('pics', w.dots === 20 && w.spd >= 6 && w.crests >= 8 && w.over === 0, 'ladder dots ' + w.dots + ' · spend rows ' + w.spd + ' · crests ' + w.crests + ' · overflow ' + w.over);
      const mn = await pg.evaluate(() => { const v = document.getElementById('view-predict'); return { m1: YG.mods.prs._.money('125000000', 125000000), m2: YG.mods.prs._.money(null, 408844626), m3: YG.mods.prs._.money('£12M', 12e6), bare: [...v.querySelectorAll('*')].some(e => !e.childElementCount && /\b\d{7,}\b/.test(e.textContent)) }; });
      // 내 예상 on pictures: the capsule's own save keeps working
      await pg.evaluate(() => { ['rank:9', 'goals:2', 'cup:1'].forEach(k => document.querySelector('[data-ps-set="' + k + '"]').click()); document.querySelector('.cap-box [data-csave]').click(); });
      await sleep(300); const cp1 = await pg.evaluate(() => { const c = YG.capsuleKept(YG.state.data); return c && c.picks; });
      ok('tiles', cp1 && cp1.rank === 10 && cp1.goals === 2 && cp1.cup === 1, '내 예상 타일 → ' + JSON.stringify(cp1)); await pg.evaluate(() => localStorage.removeItem(YG.careerKey(YG.state.data, 'capsule')));
      ok('money', !/^\d+$/.test(mn.m1) && !/^\d+$/.test(mn.m2) && mn.m3 === '£12M' && !mn.bare, 'money ' + mn.m1 + ' / ' + mn.m2 + ' / ' + mn.m3 + ' (PC 226)');
      // '평소 홈 보기'
      await pg.evaluate(() => YG.navGo('now')); await wait(pg, '#view-now .prs-off');
      await pg.evaluate(() => document.querySelector('#view-now .prs-off').click()); await sleep(900);
      ok('off', await pg.evaluate(() => !document.querySelector('#view-now .pk')), '평소 홈 보기 → usual home');
      const hero = await pg.evaluate(() => { const h = document.querySelector('#view-now .ha-hero'); return h ? h.textContent : ''; });
      ok('hero0', /프리시즌/.test(hero) && !/0점|위까지 가능/.test(hero), 'usual home in pre-season: no rank · 0점 · 이기면 (Fable R-3)');
      ok('back', await pg.evaluate(() => !!document.querySelector('#view-now .prs-back [data-prs-on]')), '프리시즌 홈으로 line (Fable FIX-4)');
      await pg.evaluate(() => document.querySelector('#view-now [data-prs-on]').click());
      ok('back2', await wait(pg, '#view-now .pk'), '→ pre-season home again');
    }
    await pg.close();
  }
  // ── the preview pop-up: once a season, opens the page ──
  { const pg = await C.newPage(); await pg.setViewportSize({ width: 1600, height: 1000 }); pg.on('pageerror', e => errs.push('pop ' + String(e)));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(M => { localStorage.clear(); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.matches.Test|2026-07-01', M); }, MATCHES);
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    const shown = await wait(pg, '.prs-pop', 40);
    const pt = shown ? await pg.evaluate(() => document.querySelector('.prs-pop').textContent) : '';
    ok('pop', shown && /작년 득점왕 Soni Redfin/.test(pt) && /경우의 수 8개/.test(pt), 'pop-up on the preview day: ' + pt.slice(0, 60));
    const go = await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(x => /프리뷰 보기/.test(x.textContent))[0]; if (b) b.click(); return !!b; });
    ok('popgo', go && await wait(pg, '#view-predict.active .prs-page, #view-predict .prs-page .prs-sc', 20), '프리뷰 보기 → the page');
    await pg.reload(); await sleep(5000);
    ok('poponce', !(await pg.evaluate(() => !!document.querySelector('.prs-pop'))), 'not again the same season');
    await pg.close(); }
  // ── a cup game before the league opener keeps the pre-season (Fable FIX-3) ──
  ctl({ gdate: '2028-08-02', patch: { recent: [{ date: '2028-08-01', comp: '커뮤니티 실드', opp: '아스날', home: false, league: false, res: 'L', gf: 0, ga: 2, logo: 5 }] } });
  { const pg = await open(1600); ok('cup', await wait(pg, '#view-now .pk'), 'pre-season home after a cup game');
    await pg.evaluate(() => YG.navGo('predict')); ok('cup2', await wait(pg, '#view-predict .prs-page .prs-sc', 30), 'preview page after a cup game');
    await pg.close(); }
  ctl();
  // ── the FM read missing ──
  fs.unlinkSync(path.join(RUN, 'preview.json'));
  { const pg = await open(1600); await wait(pg, '#view-now .pk-q');
    ok('noread', await pg.evaluate(() => /읽는 중|못 읽었어요/.test(document.querySelector('#view-now .pk').textContent)), 'card says it is reading');
    await pg.evaluate(() => YG.navGo('predict')); await wait(pg, '#view-predict .prs-page');
    ok('noread2', await pg.evaluate(() => !document.querySelector('#view-predict .prs-sc')), 'page waits (no chapters)');
    await pg.close(); }
  fs.copyFileSync(PREVIEW, path.join(RUN, 'preview.json'));
  // ── made in pre-season, then the opener is drawn ──
  { const pg = await open(1600); await wait(pg, '#view-now .pk-ax .m', 30); await sleep(500);
    const made = await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem(YG.careerKey(YG.state.data, 'prs')) || 'null'); return s && s.sc.length; });
    ok('made', made === 8, 'store made with ' + made);
    await pg.close();
    ctl({ gdate: '2028-08-06', patch: { status: Object.assign({}, JSON.parse(fs.readFileSync(FIX, 'utf8')).status, { played: 1 }), recent: [{ date: '2028-08-05', comp: '프리미어 리그', opp: '맨체스터 시티', home: false, league: true, res: 'D', gf: 1, ga: 1, logo: 5 }], chart: { rounds: [{ res: 'D', opp: '맨체스터 시티', pos: 9 }] } } });
    try { fs.unlinkSync(path.join(RUN, 'preview-book.json')); } catch (e) { }
    const pg2 = await open(1600, true); await sleep(2500);
    const s2 = await pg2.evaluate(() => { const s = JSON.parse(localStorage.getItem(YG.careerKey(YG.state.data, 'prs')) || 'null'); return s && s.sc.map(x => x.id + ':' + x.st).join(' '); });
    ok('season', !(await pg2.evaluate(() => !!document.querySelector('#view-now .pk'))), 'home back to usual after the opener');
    ok('opener', /open:hit/.test(s2 || ''), s2);
    let book = null; for (let i = 0; i < 10 && !book; i++) { await sleep(300); try { book = JSON.parse(fs.readFileSync(path.join(RUN, 'preview-book.json'), 'utf8')); } catch (e) { } }
    ok('book', book && book.Career === 'Test|2026-07-01' && book.Club && book.Season === '2028/29' && book.Lo > 0 && book.Hi >= book.Lo && book.Total === 8 && book.Done >= 1 && book.Hit >= 1, JSON.stringify(book));
    await pg2.evaluate(() => YG.navGo('predict')); ok('was', await wait(pg2, '#view-predict .prs-was'), '시즌 전 예상 vs 지금 card');
    await pg2.close();
    // season end: 아스날 1st (왕좌 맞음), 선덜랜드 down (승격팀 빗나감), us 15th (목표 맞음)
    const T = JSON.parse(fs.readFileSync(FIX, 'utf8')).table.map(r => r.team), order = ['아스날', '맨체스터 시티', '리버풀', '첼시', '뉴캐슬'].concat(T.filter(t => !['아스날', '맨체스터 시티', '리버풀', '첼시', '뉴캐슬', '선덜랜드', '한솔 시티'].includes(t)));
    order.splice(14, 0, '한솔 시티'); order.push('선덜랜드');
    const table = order.map((t, i) => ({ pos: i + 1, team: t, zone: i === 0 ? 'champion' : i < 4 ? 'europe' : i >= 17 ? 'down' : '', played: 38, points: 90 - i * 3, mine: t === '한솔 시티' }));
    ctl({ gdate: '2029-05-20', patch: { seasonComplete: true, table: table, recent: [{ date: '2028-08-05', comp: '프리미어 리그', opp: '맨체스터 시티', home: false, league: true, res: 'D', gf: 1, ga: 1, logo: 5 }], chart: { rounds: [{ res: 'D', opp: '맨체스터 시티', pos: 9 }] } } });
    const pg3 = await open(1600, true); await pg3.evaluate(() => YG.navGo('predict')); await wait(pg3, '#view-predict .prs-was'); await sleep(500);
    const s3 = await pg3.evaluate(() => { const s = JSON.parse(localStorage.getItem(YG.careerKey(YG.state.data, 'prs')) || 'null'); return s && s.sc.map(x => x.id + ':' + x.st).join(' '); });
    ok('end', /king:hit/.test(s3) && /promo:miss/.test(s3) && /goal:hit/.test(s3) && /fav:miss/.test(s3), s3);
    await pg3.close();
  }
  ok('errors', !errs.length, errs.slice(0, 3).join(' | ') || 'no page errors');
  // ── prs-day-v1 (jacob 12-24): the day of the first league game = the usual home, the day before = the countdown; -1 = no shirt number yet ──
  {
    const fx = JSON.parse(fs.readFileSync(FIX, 'utf8')), squad = fx.squad.map((p, i) => i ? p : Object.assign({}, p, { number: -1, id: null }));
    for (const [day, W] of [['2028-08-04', 1920], ['2028-08-05', 1280], ['2028-08-05', 1920], ['2028-08-05', 2203]]) {
      ctl({ gdate: day, patch: { squad } }); const pg = await open(W), last = day === '2028-08-05', id = day.slice(8) + '-' + W;
      if (!last) { ok('dayb' + id, await wait(pg, '#view-now .pk .pk-tl'), 'day before: countdown home'); await pg.close(); continue; }
      // First match day has a free competition look. Check that branch too,
      // then press its visible restore control and retain all classic-home assertions.
      const stage='#view-now .cph.st-next .cx';
      const trial=await wait(pg,stage+' .ck',30) && await pg.evaluate(sel=>{
        const root=document.querySelector(sel), v=document.getElementById('view-now');
        const g=YG.state.data.next[0], c=JSON.parse(localStorage.getItem('yagobi.comp.now')||'null');
        return c?.id==='epl' && c.trial===1 && g.league && g.date===YG.state.data.gameDate &&
          root.querySelector('.ck')?.textContent==='오늘' && root.textContent.includes(g.opp) &&
          root.textContent.includes(g.comp) && !v.querySelector('.pk,.prs-wait,[data-prs-on]') &&
          !/데이터 없음/.test(v.textContent) && document.documentElement.scrollWidth<=innerWidth;
      },stage);
      ok('trial'+id,trial,'opening day EPL home · today, opponent, competition, no empty boxes or overflow');
      const restored=await pg.evaluate(()=>{const b=document.querySelector('#cday [data-cday="back"]');if (!b) return false;b.click();return true;});
      ok('classic'+id,restored && await wait(pg,'#view-now .ha-hero .ha-tag',30),'원래대로 restores the regular home');
      await sleep(900);
      const r = await pg.evaluate(() => { const v = document.getElementById('view-now'); return { pk: !!v.querySelector('.pk,.prs-wait'), back: !!v.querySelector('[data-prs-on]'), len: v.textContent.trim().length, empty: /데이터 없음/.test(v.textContent), tag: /개막전 ·/.test(v.querySelector('.ha-hero .ha-tag')?.textContent || ''), wide: document.documentElement.scrollWidth - innerWidth, no: YG.faceHtml(null, YG.data().squad[0].name) }; });
      ok('day' + id, !r.pk && !r.back && r.len > 300, 'opening day: usual home, no way back to the countdown · ' + r.len);
      ok('daywide' + id, r.wide <= 0, 'no sideways scroll'); ok('dayfull' + id, !r.empty && r.tag, 'no empty boxes, tag says 개막전 · empty='+r.empty+', tag='+r.tag);
      ok('shirt' + id, /<svg/.test(r.no) && !/>-1</.test(r.no), 'no -1 on the shirt');
      if (process.env.SHOT) await pg.screenshot({ path: path.join(process.env.SHOT, 'day' + W + '.png'), fullPage: false });
      if (W === 1920) { await pg.evaluate(() => YG.navGo('predict')); ok('daypage', await wait(pg, '#view-predict .prs-page .prs-sc', 30), 'the preview page stays'); }
      await pg.close();
    }
  }
  ok('dayerrors', !errs.length, errs.slice(0,3).join(' | ') || 'no opening-day page errors');
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + ' — ' + r[2]); });
  console.log(rows.length - bad + '/' + rows.length); process.exit(bad ? 1 : 0);
})();
