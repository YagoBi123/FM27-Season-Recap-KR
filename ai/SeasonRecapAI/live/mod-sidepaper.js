/* side-v1: 오늘 신문, one front page opened from the side window's 포털 panel (jacob 12-26 "A에 B의 1면만 더하기").
   One article picked by the day (yesterday's match, today's or tomorrow's match, a record close by, the table), what to do today, the
   table, three short notes. Only facts Yagobi already shows elsewhere; nothing invented, nothing stored. Read on the first press. */
(function () {
  'use strict';
  const Y = window.YG;
  // H = the side window's helpers, d = data, F = what the side window has already worked out (todo, next, games, until, table)
  Y.mods.sidepaper = function (H, d, F) {
    css();
    const E = H.esc, cn = H.cleanName, day = String(H.topDate(d) || '').slice(0, 10), club = cn(d.club), jo = (w, a, b) => H.jos(w, a, b);
    const text = h => { const t = document.createElement('i'); t.innerHTML = String(h || ''); return t.textContent.replace(/\s+/g, ' ').trim(); };
    const plain = s => text(s).replace(/(\d+)에요/g, '$1예요');
    const RES2 = { W: '로 이겼어요.', D: '로 비겼어요.', L: '로 졌어요.' }, RES = { W: '승', D: '무', L: '패' };
    const g = F.next, n = g ? F.until(d, g.date) : null, last = F.games[0], since = last && F.until(d, last.date), ago = since == null ? null : -since;
    const T = F.table, mi = T.findIndex(r => r.mine), me = T[mi], hurt = (d.injuries || []).filter(x => x && x.player), marks = H.cdItems(d).filter(c => c.left > 0);
    // The squad can have an FM injury flag before a separate report (or a duration) arrives.
    for (const q of d.squad || []) if (q && q.injured && q.name && !hurt.some(x => cn(x.player) === cn(q.name))) hurt.push({ player: q.name });
    const rec = last && F.kept(d, last.date, last.opp);
    const face = (name, note) => { const p = (d.squad || []).filter(q => q && cn(q.name) === cn(name))[0]; return p ? '<figure>' + H.faceHtml(p.id, p.name, 'face', 'me') + '<figcaption><b>' + E(cn(p.name)) + '</b>' + E((note ? [note] : [H.fm642(p.pos), p.goals ? p.goals + '골' : '', p.assists ? p.assists + '도움' : '', p.rating > 0 ? '평점 ' + H.num(p.rating, 2) : '']).filter(Boolean).join(' · ').replace(/평점 /g, '평점\u00a0')) + '</figcaption></figure>' : ''; };

    // ---- the article of the day ----
    function lead() {
      if (last && ago != null && ago >= 0 && ago <= 1) {
        let P = []; try { P = rec ? H.mcReview(d, rec).map(plain) : []; } catch (e) { }
        const mh = rec && F.homeSide(d, rec), top = rec ? ((mh ? rec.hMen : rec.aMen) || []).filter(m => m.rating > 0).sort((a, b) => b.rating - a.rating)[0] : null;
        const diff = last.gf - last.ga, opp = cn(last.opp);
        return { result: true, k: ago ? '어제 경기' : '오늘 경기', t: last.res === 'W' ? (diff >= 3 ? opp + ' 상대로 ' + last.gf + '골 대승' : opp + (last.lg ? ' 꺾고 승점 3점' : '전 승리')) : last.res === 'D' ? opp + jo(opp, '과', '와').slice(opp.length) + ' 비겼어요' : opp + '에 졌어요', s: club + ' ' + last.gf + '-' + last.ga + ' ' + opp + ', ' + (last.home ? '홈' : '원정') + (last.comp ? ' · ' + last.comp : ''), p: P.slice(0, 3), f: top ? top.name : '', fn: top ? 'FM 평점 ' + H.num(top.rating, 1) + ', 팀에서 가장 높아요' : '' };
      }
      if (g && n != null && n <= 2) {
        const B = Y.mods.paper ? Y.mods.paper.build(d, g) : null, I = B && F.safeInfo(d, B.oppInfo), opp = cn(g.opp), P = [];
        if (me && B && B.op && B.op.pos > 0 && B.op.points != null) { const gap = me.points - B.op.points; P.push(opp + jo(opp, '은', '는').slice(opp.length) + ' ' + B.op.pos + '위 팀이에요. ' + (gap ? '승점은 우리가 ' + Math.abs(gap) + '점 ' + (gap > 0 ? '앞서요.' : '뒤져요.') : '두 팀의 승점이 같아요.')); }
        const S = I ? plain(I.strong[0]) : '', W = I ? (I.weak || []).map(plain).filter(x => !/최소 실점/.test(x) || !I.strong.some(s => /최소 실점/.test(s)))[0] : '';
        if (S) P.push('조심할 점 · ' + S);
        if (W) P.push('노릴 곳 · ' + W);
        if (B && B.winP != null) P.push('야고비가 보는 승리 확률은 ' + B.winP + '%예요.');
        return { k: n > 1 ? n + '일 뒤 경기' : n ? '내일 경기' : '오늘 경기', t: (n ? '' : '오늘, ') + opp + jo(opp, '을', '를').slice(opp.length) + ' ' + (g.home == null ? '만나요' : g.home ? '홈에서 맞아요' : '만나러 가요'), s: [H.md(String(g.date).slice(0, 10)), g.home == null ? '' : g.home ? '홈' : '원정', g.comp].filter(Boolean).join(' · '), p: P, f: B && B.star ? B.star.name : '' };
      }
      // a small step of the season (5 assists, 10 games) is a note below, not the front page
      const c = marks.filter(x => x.left <= 3 && (x.cat !== 's' || x.target >= (x.u === '점' || x.n ? 15 : 3)))[0], cp = c && c.n ? (d.squad || []).filter(q => q && cn(q.name) === cn(c.n))[0] : null, or = g && T.filter(x => cn(x.team) === cn(g.opp))[0];
      if (c) return { k: '기록', c, t: (c.n ? plain(c.t).replace(H.lastName(cn(c.n)) + ' ', H.lastName(cn(c.n)) + ', ') : plain(c.t)) + ' ' + c.left + c.u, s: g ? '다음 기회는 ' + (n == null ? '' : n ? n + '일 뒤 ' : '오늘 ') + cn(g.opp) + '전이에요' : '', p: [cp && cp.apps != null ? '이번 시즌 ' + cp.apps + '경기에서 ' + (cp.goals || 0) + '골 ' + (cp.assists || 0) + '도움을 기록했어요.' + (cp.rating > 0 ? ' 평균 평점은 ' + H.num(cp.rating, 2) + '이에요.'.replace('이에요', /[2459]$/.test(H.num(cp.rating, 2)) ? '예요' : '이에요') : '') : c.sub ? plain(c.sub) + '.' : '', or && or.played && or.ga != null ? cn(or.team) + jo(cn(or.team), '은', '는').slice(cn(or.team).length) + ' ' + or.pos + '위 팀이고, 경기당 ' + H.num(or.ga / or.played, 1) + '골을 내주고 있어요.' : '', last ? '지난 ' + cn(last.opp) + '전은 ' + last.gf + '-' + last.ga + RES2[last.res] : ''].filter(Boolean), f: c.n || '' };
      if (me) {
        // Missing rows do not promote the first visible team. Only compare consecutive ranks.
        const rank = +me.pos, up = T.find(r => +r.pos === rank - 1), down = T.find(r => +r.pos === rank + 1);
        const title = rank === 1 ? club + ', 리그 1위' : rank + '위 ' + club;
        const near = [up, down].filter(Boolean).map(r => r.pos + '위 ' + cn(r.team) + '의 승점은 ' + r.points + '점이에요.');
        return { k: '순위', t: title + (up ? ', ' + up.pos + '위와 승점 ' + Math.abs(up.points - me.points) + '점 차' : ''),
          s: (d.division || '리그') + ' ' + (me.played == null ? '' : me.played + '경기 ') + '승점 ' + me.points + '점',
          p: near.length ? near : ['바로 위아래 팀의 승점은 아직 확인할 수 없어요.'], f: '' };
      }
      return { k: '오늘', t: '조용한 하루', s: '큰 소식이 없는 날이에요', p: [], f: '' };
    }
    const A = lead();

    // ---- three short notes: what the article does not already tell ----
    const notes = [];
    if (last && !A.result && !A.c) notes.push(['지난 경기', cn(last.opp) + ' ' + last.gf + '-' + last.ga + ' ' + RES[last.res], (last.home ? '홈' : '원정') + ' · ' + H.md(String(last.date).slice(0, 10)) + (last.comp ? ' · ' + last.comp : '')]);
    if (hurt.length) notes.push(['부상', '부상 표시 ' + hurt.length + '명', hurt.slice(0, 3).map(x => H.lastName(cn(x.player)) + (x.duration ? ' ' + x.duration : '')).join(', ')]);
    else if ((d.squad || []).length) notes.push(['부상', '선수단에 부상 표시 없음', '출전 여부는 경기 명단에서 확인하세요.']);
    const c2 = marks.filter(x => x !== A.c)[0];
    if (c2) notes.push(['기록', plain(c2.t), c2.left + c2.u + ' 남았어요' + (c2.sub ? ' · ' + plain(c2.sub) : '')]);
    const buy = ((d.market || {}).arrivals || []).filter(x => x && x.player).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
    if (notes.length < 3 && buy && buy.player) notes.push(['이적', cn(buy.player) + ' 영입', [buy.club, buy.fee].filter(Boolean).join(' · ')]);

    const at = Math.max(0, Math.min(T.length - 5, mi - 2)), rows = mi < 0 ? [] : T.slice(at, at + 5);
    const wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(day + 'T12:00:00Z').getUTCDay()] || '';
    return '<div class="sp-bar"><button type="button" data-sd="back">‹ 옆 창으로</button><button type="button" data-sd="nav" data-v="stand">다른 신문 보기</button></div>'
      + '<article class="sp"><div class="sp-top"><span>' + (day ? day.slice(0, 4) + '년 ' + +day.slice(5, 7) + '월 ' + +day.slice(8) + '일 ' + wd + '요일' : '') + '</span><h1>오늘 신문</h1><span>' + E(club) + (d.season ? ' · ' + E(d.season) : '') + '</span></div>'
      + '<div class="sp-main"><section class="sp-lead"><small>' + E(A.k) + '</small><h2>' + E(A.t) + '</h2><h3>' + E(A.s) + '</h3><div class="sp-art">' + (A.f ? face(A.f, A.fn) : '') + '<div>' + (A.p.length ? A.p.map(p => '<p>' + E(p) + '</p>').join('') : '<p>아직 자세한 경기 기록이 없어요.</p>') + '</div></div></section>'
      + '<aside>' + (g ? '<div class="sp-d"><b>' + (n == null ? '예정' : n ? 'D-' + n : '오늘') + '</b><span><strong>' + E(cn(g.opp)) + '</strong>' + E([g.home == null ? '' : g.home ? '홈' : '원정', H.md(String(g.date).slice(0, 10)), g.comp].filter(Boolean).join(' · ')) + '</span></div>' : '')
      + '<h4>오늘 할 일</h4>' + (F.todo.length ? F.todo.slice(0, 3).map((r, i) => '<div class="sp-r"><i>' + (i + 1) + '</i><span>' + E(plain(r.t)) + '</span></div>').join('') : '<div class="sp-r"><span>급한 일이 없어요.</span></div>')
      + (rows.length ? '<h4>' + E(d.division || '순위') + '</h4>' + rows.map(r => '<div class="sp-r' + (r.mine ? ' me' : '') + '"><i>' + r.pos + '</i><span>' + E(cn(r.team)) + '</span><b>' + r.points + '</b></div>').join('') : '') + '</aside></div>'
      + '<div class="sp-notes">' + notes.slice(0, 3).map(x => '<section><small>' + E(x[0]) + '</small><h4>' + E(x[1]) + '</h4><p>' + E(x[2]) + '</p></section>').join('') + '</div></article>';
  };
  function css() {
    if (document.getElementById('sp-css')) return;
    const s = document.createElement('style'); s.id = 'sp-css';
    // Paper colours are fixed: it reads the same on every theme. The width decides the columns (the window can be smaller than asked).
    s.textContent = '.sd.paper{container-type:inline-size;min-height:100vh;padding:0 0 18px;background:#26282d;color:#1b1916}.sp-bar{display:flex;justify-content:space-between;padding:8px 14px}.sp-bar button{padding:6px 11px;border:0;border-radius:7px;background:none;color:#e9e6df;font-size:14px}.sp-bar button:hover{background:rgba(255,255,255,.12)}body.frameless .sp-bar{-webkit-app-region:drag;app-region:drag}body.frameless .sp-bar button{-webkit-app-region:no-drag;app-region:no-drag}'
      + '.sp{overflow-wrap:anywhere;max-width:1020px;margin:0 auto;padding:22px 34px 24px;background:#faf8f1;font-family:"YgLatinSer","Nanum Myeongjo","Noto Serif KR","Batang",serif;line-height:1.6}.sd .sp :is(h1,h2,h3,h4,p){margin:0;color:#1b1916}.sd .sp section{padding:0}'
      + '.sp-top{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:14px;padding-bottom:9px;border-bottom:4px double #1b1916}.sp-top h1{font-size:38px;line-height:1.1;letter-spacing:.06em}.sp-top span{font-size:14px;color:#4b463d}.sp-top span:last-child{text-align:right}'
      + '.sp-main{display:grid;grid-template-columns:minmax(0,1fr) 316px;gap:28px;padding:18px 0}.sp-main aside{padding-left:26px;border-left:1px solid #cfc8b8}.sp small{font-size:14px;font-weight:700;color:#8c1d2b}'
      + '.sd .sp-lead h2{margin:2px 0 8px;font-size:44px;line-height:1.2;letter-spacing:-.02em;word-break:keep-all;text-wrap:balance}.sd .sp-lead h3{padding-bottom:12px;font-size:17px;font-weight:400;color:#4b463d}.sp-art{display:flex;gap:22px;padding-top:14px;border-top:1px solid #cfc8b8}.sp-art p{font-size:17px;word-break:keep-all}.sd .sp-art p+p{margin-top:9px}'
      + '.sp-main>*,.sp-art>div,.sp-d span{min-width:0}.sp figure{flex:none;width:176px;margin:0}.sp figure>:first-child{display:block;box-sizing:border-box;width:176px;height:176px;border-radius:0;object-fit:contain;background:#e6e0d1}.sp figcaption{padding-top:7px;font-size:14px;line-height:1.45;color:#4b463d}.sp figcaption b{display:block;font-size:16px;color:#1b1916}'
      + '.sp-d{display:flex;align-items:center;gap:14px;padding:11px 14px;background:#8c1d2b;color:#fff}.sp-d>b{font-size:30px;white-space:nowrap}.sp-d span{font-size:14px;line-height:1.4}.sp-d strong{display:block;font-size:18px}.sd .sp aside h4{display:block;margin:16px 0 2px;padding-bottom:4px;border-bottom:2px solid #1b1916;font-size:17px}.sp-r{display:flex;gap:10px;padding:5px 0;border-bottom:1px solid #ddd6c6;font-size:15px;line-height:1.45}.sp-r i{flex:none;width:17px;font-style:normal;text-align:right;color:#6b6456}.sp-r span{flex:1;min-width:0;word-break:keep-all}.sp-r.me{font-weight:700;color:#8c1d2b}'
      + '.sp-notes{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);border-top:2px solid #1b1916}.sp-notes:empty{display:none}.sd .sp-notes section{padding:12px 18px 0}.sd .sp-notes section:first-child{padding-left:0}.sp-notes section+section{border-left:1px solid #cfc8b8}.sd .sp-notes h4{display:block;font-size:19px;line-height:1.35;word-break:keep-all}.sd .sp-notes p{font-size:14.5px;color:#4b463d;word-break:keep-all}'
      + '@container(max-width:820px){.sp{padding:18px 18px 20px}.sp-main{grid-template-columns:1fr;gap:16px}.sp-main aside{padding:0;border:0}.sd .sp-lead h2{font-size:32px}.sp-top{grid-template-columns:1fr}.sp-top span:last-child{text-align:left}}@container(max-width:560px){.sp-top{gap:5px}.sp-top h1{font-size:31px}.sd .sp-lead h2{font-size:27px}.sd .sp-lead h3,.sp-art p{font-size:16px}.sp-art{flex-direction:column;gap:12px}.sp figure{display:flex;gap:12px;align-items:center;width:100%}.sp figure>:first-child{flex:none;width:76px;height:76px}.sp figcaption{padding:0}.sp-d{padding:9px 10px;gap:10px}.sp-d>b{font-size:24px}.sp-d strong{font-size:16px}.sp-notes{grid-auto-flow:row;grid-template-columns:1fr}.sd .sp-notes section,.sd .sp-notes section:first-child{padding:12px 0;border:0;border-bottom:1px solid #cfc8b8}}';
    document.head.appendChild(s);
  }
})();
