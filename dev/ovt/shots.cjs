// node dev/ovt/shots.cjs <out folder> [club #hex] <id …> : photographs the web pieces of an overlay set for dev/ovt/shopart.py, drawn by the real
// modules (mod-ovstage, mod-chatboard) and sheets with made-up names, a drawn silhouette and drawn crests. FONT=<Pretendard woff2> sets the Hangul face.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const live = path.join(__dirname, '../../ai/SeasonRecapAI/live'), out = process.argv[2], club = /^#/.test(process.argv[3]) ? process.argv[3] : '#c4122c', ids = process.argv.slice(club === process.argv[3] ? 4 : 3);
const shield = (a, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 44" width="160" height="176"><path d="M3 3h34v20c0 9-8 15-17 19C11 38 3 32 3 23z" fill="${a}" stroke="#fff" stroke-width="2.500"/><path d="M15 4h10v35l-5 2-5-2z" fill="${b}"/></svg>`;
const man = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400"><g fill="#c5cbd6"><ellipse cx="100" cy="76" rx="36" ry="45"/><path d="M80 105h40v32c34 6 54 24 58 63H22c4-39 24-57 58-63z"/></g></svg>';
const fj = fs.readFileSync(path.join(live, 'mod-fjcard.js'), 'utf8'), a = fj.indexOf('  const paneCSS='), css = new Function(fj.slice(a, fj.indexOf('  const BALLV=', a)) + ';return labCSS')();
const ball = '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9.500" fill="#fff"/><path d="M10 5l4 3-1.500 5h-5L6 8z" fill="#1d0a33"/></svg>';
const scorer = '<style>' + css + '</style><div class="fjl st"><div class="fl-c"><div class="fl-L"><div class="fl-t"><b>GOAL 49′</b><span>추가골</span><i><img src="/img/face/2"></i><span>도움 홍시우</span></div>' +
  '<div class="fl-h"><div class="fl-n"><small class="fl-pr">시즌</small><span class="fl-o"><i>7<br>8</i></span><small>호 골</small></div><div class="fl-w" style="--n:3"><b>김민수</b><div class="fl-u">득점 선두와 4골 차</div></div></div><div class="fl-b">' +
  [['팀 순위', '<div class="fl-ld"><i style="height:5px"><em>5</em></i><i style="height:16px"><em>4</em></i><i class="on" style="height:26px"><em>3</em></i></div>', '5 → 3위'], ['구단 통산', '<div class="fl-rg" style="--p:96%"><em>48</em></div>', '50골까지 2골'], ['8월', '<div class="fl-by">' + ball.repeat(5) + '</div>', '한 달에 5골']]
    .map((b, i) => '<div style="--i:' + i + '"><small>' + b[0] + '</small>' + b[1] + '<strong>' + b[2] + '</strong></div>').join('') + '</div><div class="fl-d">오늘 슈팅 <b>3</b> · 유효 <b>2</b> · 기대 득점 <b>0.62</b></div></div><div class="fl-P"><span></span><img data-p src="/img/face/1"><b>10</b></div></div></div>';
const team = (me, n, v) => `<div class="fe-tm1 ${me ? 'me' : 'op'}"><i class="fe-cr"><img src="/c${me ? 1 : 3}.svg" alt=""></i><span class="mra-t${me ? ' me' : ''}"><b>${n}</b></span><span class="mra-num"><b class="${me ? 'me' : 'op'}">${v}</b></span></div>`;
const goal = (me, t, n, sc) => `<li class="${me ? 'me' : 'op'}"><em>${t}′</em><img src="/c${me ? 1 : 3}.svg" alt=""><b>${n}</b><strong>${sc}</strong></li>`;
const stat = (a, n, b, w) => `<div class="mra-sr"><b>${a}</b><span>${n}</span><b>${b}</b><i><u style="width:${w}%"></u></i></div>`;
// the window after a match as app.js mcCardA() writes it (ft-calm-v1)
const result = '<div class="cb-card mrcard mra fe res-W"><button type="button" class="cb-x">✕</button><div class="mra-hero"><p class="mra-k">경기 종료 · 리그 · 홈</p>' + team(1, '한빛 유나이티드', 2) + team(0, '솔숲 타운', 1) + '<ul class="mra-gl">' + goal(1, 23, '김민수', '1-0') + goal(0, 41, '오태경', '1-1') + goal(1, 71, '홍시우', '2-1') +
  '</ul><div class="mra-star"><div class="mra-ph"><img class="mra-f" src="/img/face/1" alt=""></div><div><small>오늘의 선수</small><b>김민수</b><p><strong>8.4</strong><span>1골 · 1도움</span></p></div></div></div><div class="fe-r"><div class="fe-tabs"><button type="button" aria-selected="false">선수 평점</button><button type="button" aria-selected="true">경기 기록</button><button type="button" aria-selected="false">경기 흐름</button></div><div class="fe-body"><div class="fe-p fe-stat"><div class="mra-stats"><h4><b class="me">한빛 유나이티드</b><b class="op">솔숲 타운</b></h4>' +
  stat('58%', '점유율', '42%', 58) + stat(14, '슈팅', 6, 70) + stat(6, '유효 슈팅', 2, 75) + stat('1.84', 'xG', '0.71', 72) + stat(412, '패스 성공', 287, 59) + stat(7, '코너킥', 3, 70) + '</div></div></div></div><div class="fe-ft"><div class="fe-pos"><small>리그 순위</small><p><b>3위</b>승점 41 · 2계단 위로</p></div><div><small>다음 경기</small><p><b>2/11 홈 솔숲 타운</b></p></div><button type="button" class="fe-more">더 보기</button></div></div>';
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), sent = {};
  for (const id of ids) for (const view of ['stage', 'result']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 2, serviceWorkers: 'block' }); p.on('pageerror', e => console.log(id, view, e.message));
    await p.route('**/*', r => {
      const u = new URL(r.request().url()), f = path.join(live, path.basename(u.pathname));
      if (u.pathname === '/') return r.fulfill({ contentType: 'text/html;charset=utf-8', body: '<!doctype html><html lang="ko" class="overlay ovstage"><meta charset="utf-8"><link rel="stylesheet" href="/app.css"><style>@font-face{font-family:Pretendard;src:url(/hangul.woff2);font-weight:45 920}body{background:#2b2d31!important}</style><body></body></html>' });
      if (/face/.test(u.pathname)) return r.fulfill({ contentType: 'image/svg+xml', body: man });
      if (/^\/c\d/.test(u.pathname)) return r.fulfill({ contentType: 'image/svg+xml', body: u.pathname[2] === '1' ? shield(club, '#a7e8cf') : u.pathname[2] === '2' ? shield('#b5402b', '#a7e8cf') : shield('#c98a2b', '#a7e8cf') });
      if (u.pathname === '/hangul.woff2') return process.env.FONT ? r.fulfill({ body: fs.readFileSync(process.env.FONT) }) : r.abort();
      return fs.existsSync(f) && /\.(js|css|webp)$/.test(f) ? r.fulfill({ contentType: /webp$/.test(f) ? 'image/webp' : /css$/.test(f) ? 'text/css' : 'text/javascript;charset=utf-8', body: fs.readFileSync(f) }) : r.abort();
    });
    await p.goto('http://shots.test/' + (view === 'stage' ? '?overlay=1&st=1' : ''));
    await p.evaluate(c => { window.YG = { mods: {}, state: {} }; document.body.style.setProperty('--ys-club', c); if (!/st=1/.test(location.search)) document.documentElement.className = ''; }, club);
    const add = async f => p.addScriptTag({ url: '/' + f });
    await add('mod-ovt.js');
    const wear = () => p.evaluate(async id => { ['#stBoard', '#ovCapS', '#ovScorer', '.mrcard'].forEach(s => { const e = document.querySelector(s); if (e) e.setAttribute('data-ovt', id); }); YG.mods.ovt.need(id); await new Promise(r => setTimeout(r, 900)); await document.fonts.ready; }, id);
    if (view === 'result') {
      await p.evaluate(h => { const d = document.createElement('div'); d.className = 'matchres'; d.style.cssText = 'position:absolute;left:20px;top:20px;width:940px'; d.innerHTML = h; document.body.append(d); }, result); await wear();
      const box = await p.locator('.mrcard').boundingBox(); await p.locator('.mrcard').screenshot({ path: path.join(out, id + '-chat.png') });
      await p.evaluate(id => { const T = getComputedStyle(document.querySelector('.mrcard')), v = k => T.getPropertyValue(k).trim(), R = [['58%', '점유율', '42%', 58], ['14', '슈팅', '6', 70], ['6', '유효 슈팅', '2', 75], ['1.84', '기대 득점', '0.71', 72]];
        document.body.innerHTML = '<div id="pp" style="box-sizing:border-box;width:940px;padding:26px 40px 22px;background:' + v('--tb') + ';color:' + v('--ti') + ';font:600 30px Pretendard"><div style="display:flex;gap:14px;align-items:baseline;padding-bottom:16px;border-bottom:1px solid ' + v('--tln') + '"><b style="color:' + v('--tac') + '">71′</b><b>경기 기록</b><span style="margin-left:auto;font-size:26px;color:' + v('--tis') + '">우리 팀 2 : 1 상대 팀</span></div>' +
          R.map(r => '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:15px;font-size:34px;font-weight:800"><span>' + r[0] + '</span><span style="font-size:26px;font-weight:600;color:' + v('--tis') + '">' + r[1] + '</span><span>' + r[2] + '</span></div><div style="display:flex;gap:6px;height:5px;margin-top:9px"><i style="width:' + r[3] + '%;background:' + v('--tac') + '"></i><i style="flex:1;background:' + v('--tln') + '"></i></div>').join('') + '</div>'; }, id);
      await p.locator('#pp').screenshot({ path: path.join(out, id + '-pp.png') }); await p.close(); continue;
    }
    await add('mod-ovstage.js'); await add('mod-chatboard.js');
    const deck = (card, cap, html) => p.evaluate(([card, cap, html, club]) => {
      const now = Date.now(), m = { date: '2026-08-01', home: '우리 팀', away: '상대 팀', live: true, hs: 2, as: 1 }, mid = '2026-08-01|우리 팀|상대 팀', set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      localStorage.setItem('yagobi.stage.anim', 'off');
      set('yagobi.boardchat.v1', { mid, at: now, min: "63'", cards: card, tm: { lu: '/c1.svg', lt: '/c2.svg', nu: '우리 팀', nt: '아스널', c1: club, c2: '#b5402b' } });
      set('yagobi.capchat.v1', Object.assign({ mid, until: now + 2200 }, cap)); set('yagobi.fjchat.v1', { mid, at: now, until: now + 14000, html: html, st: html });
      YG.mods.ovstage.tick({ liveMatch: { match: m } }, () => { });
    }, [card, cap, html, club]);
    const row = (k, a, b) => ({ k, a, b });
    const cards = [[{ k: 'info', key: 'day', tag: '오늘 숫자', main: '오늘 숫자', c1: club, c2: '#b5402b', rows: [row('점유율', '58', '42'), row('슈팅', '14', '6'), row('유효 슈팅', '6', '2')] }],
      [{ k: 'info', key: 'line', tag: '이대로면 리그 순위', main: '지금 결과대로면', sub: '2위와 승점 1점 차', c1: club, c2: '#b5402b', big: { v: 3, u: '위' } }]];
    const caps = [{ text: '김민수가 오른쪽을 계속 뚫고 있어요. 지금은 그쪽으로 더 보내는 게 좋겠어요.', names: ['김민수'], minute: "63'", kind: 'flow' }, { text: '홍시우의 체력이 58%예요. 지금 바꾸는 게 좋겠습니다.', minute: "71'", urgent: true, kind: 'fit' }];
    for (const i of [0, 1]) {
      await p.evaluate(() => localStorage.clear()); if (i) { await p.reload(); await p.evaluate(c => { window.YG = { mods: {}, state: {} }; document.body.style.setProperty('--ys-club', c); }, club); await add('mod-ovt.js'); await add('mod-ovstage.js'); await add('mod-chatboard.js'); }
      await deck(cards[i], caps[i], scorer); await wear(); await deck(cards[i], caps[i], scorer); await p.waitForTimeout(700); await deck(cards[i], caps[i], scorer); await wear();
      await p.addStyleTag({ content: '*{animation-duration:.001s!important;animation-delay:0s!important}' }); await p.waitForTimeout(200);
      if (process.env.PAGE) await p.screenshot({ path: path.join(out, id + '-page' + (i + 1) + '.png') });
      for (const [s, n] of [['#stBoard #ovBoard', 'top' + (i + 1)], ['#ovCapS>*', 'cap' + (i + 1)], ...(i ? [] : [['#ovScorer .fjl', 'scorer']])]) { const l = p.locator(s).first(); if (await l.count()) await l.screenshot({ path: path.join(out, id + '-' + n + '.png') }); else console.log(id, 'no', n); }
    }
    await p.close();
  }
  await b.close();
})();
