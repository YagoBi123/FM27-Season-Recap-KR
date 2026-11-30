f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
i=s.index("    goat: { ko: 'GOAT 모드'"); j=s.index("\n",i)
s=s[:j+1]+"""    captain: { ko: '캡틴', g: '월간·시즌', rar: 4, icon: '©️', boost: 3, how: '주장으로 시즌 15경기 이상 출전' },
    duo: { ko: '환상의 듀오', g: '월간·시즌', rar: 4, icon: '🤝', boost: 3, how: '한 명은 골, 한 명은 도움을 함께 기록한 경기가 시즌 3번 (두 선수 모두 받아요)' },
    bigmatch: { ko: '빅매치 플레이어', g: '월간·시즌', rar: 4, icon: '🎖️', boost: 4, how: '순위 6위 안 팀을 상대로 시즌 공격포인트 5개' },
    clutch: { ko: '클러치', g: '월간·시즌', rar: 4, icon: '⏰', boost: 4, how: '한 골 차로 이긴 경기에서 골을 넣은 게 시즌 4번' },
    ironman: { ko: '철인', g: '월간·시즌', rar: 5, icon: '🦾', boost: 5, how: '팀의 리그 경기 수만큼 출전하고 경기당 88분 이상 (시즌이 끝났을 때)' },
    cupspec: { ko: '컵 스페셜리스트', g: '월간·시즌', rar: 3, icon: '🏆', boost: 3, how: '리그가 아닌 대회에서 시즌 5골' },
    oneclub: { ko: '원클럽맨', g: '월간·시즌', rar: 5, icon: '🏰', boost: 5, how: '한 구단에서 5시즌에 걸쳐 카드를 받은 선수' },
    champion: { ko: '우승 멤버', g: '월간·시즌', rar: 5, icon: '🥇', boost: 5, how: '리그 우승이나 승격을 이룬 시즌에 20경기 이상 출전' },
    bestdeck: { ko: '역대 최고 덱', g: '월간·시즌', rar: 4, icon: '🃏', boost: 3, how: '덱 점수 신기록으로 명예의 전당에 오른 시즌의 덱 11명' },
"""+s[j+1:]
a="      if (p.goals >= 30 && p.assists >= 15) add(cardGive(d, S, p, 'goat', 'zgo|' + pre + n, sea + ' ' + p.goals + '골 ' + p.assists + '도움'));\n"
rep(a, a+"""      // 5.10.1: the season-long cards that pair with the deck.
      try {
        var st9 = d.status || {}, cap9 = d.youth && d.youth.captain;
        if (cap9 && cleanName(cap9) === n && p.apps >= 15) add(cardGive(d, S, p, 'captain', 'zcp|' + pre + n, '주장으로 ' + p.apps + '경기'));
        if (d.seasonComplete && st9.played >= 20 && p.apps >= st9.played && p.minutes >= p.apps * 88) add(cardGive(d, S, p, 'ironman', 'zim|' + pre + n, p.apps + '경기 · ' + num(p.minutes) + '분'));
        var seas9 = {}; seas9[sea] = 1; S.list.forEach(function (c) { if (c.n === n && c.club === club && c.sea) seas9[c.sea] = 1; });
        if (Object.keys(seas9).length >= 5) add(cardGive(d, S, p, 'oneclub', 'zoc|' + club + '|' + n, club + '에서 ' + Object.keys(seas9).length + '시즌'));
        if (d.seasonComplete && p.apps >= 20) {
          var cs9 = (d.careerSeasons || []).filter(function (x) { return x && x.season === sea; })[0], why9 = st9.position === 1 ? '리그 우승 멤버' : cs9 && /승격/.test(cs9.outcome || '') ? '승격 멤버' : cs9 && /우승/.test(cs9.outcome || '') ? '우승 멤버' : '';
          if (why9) add(cardGive(d, S, p, 'champion', 'zch|' + pre + n, sea + ' ' + why9 + ' · ' + p.apps + '경기'));
        }
      } catch (e9) { }
""")
a="    // Match by match\n    var games = perfAll(d).games.slice().reverse();"
rep(a, """    // Counted over the season's recorded matches: big games, one-goal wins, cups, and pairs who keep combining.
    try {
      var y9 = parseInt(sea, 10), from9 = y9 ? y9 + (String(sea).indexOf('/') >= 0 ? '-07-01' : '-01-01') : '';
      var all9 = perfAll(d).games.filter(function (g) { return g && !g.multi && g.ps && (!from9 || String(g.date || '') >= from9); }), agg9 = {}, duo9 = {};
      all9.forEach(function (gm) {
        var topOpp = tbl[gm.opp] && tbl[gm.opp] <= 6, oneGoal = gm.res === 'W' && gm.gf - gm.ga === 1, cupG = gm.league === false;
        gm.ps.forEach(function (x) { if (!by[x.n]) return; var a = agg9[x.n] = agg9[x.n] || { big: 0, clutch: 0, cup: 0 }; if (topOpp) a.big += (x.g || 0) + (x.a || 0); if (oneGoal && x.g >= 1) a.clutch++; if (cupG) a.cup += x.g || 0; });
        var sc9 = gm.ps.filter(function (x) { return x.g >= 1 && by[x.n]; }), as9 = gm.ps.filter(function (x) { return x.a >= 1 && by[x.n]; });
        sc9.forEach(function (g1) { as9.forEach(function (a1) { if (g1.n === a1.n) return; var k9 = [g1.n, a1.n].sort().join('|'); duo9[k9] = (duo9[k9] || 0) + 1; }); });
      });
      Object.keys(agg9).forEach(function (n9) {
        var a = agg9[n9], p9 = by[n9];
        if (a.big >= 5) add(cardGive(d, S, p9, 'bigmatch', 'zbm|' + pre + n9, '상위 6팀 상대 공격포인트 ' + a.big + '개'));
        if (a.clutch >= 4) add(cardGive(d, S, p9, 'clutch', 'zcl|' + pre + n9, '한 골 차 승리에서 골 ' + a.clutch + '경기'));
        if (a.cup >= 5) add(cardGive(d, S, p9, 'cupspec', 'zcs|' + pre + n9, '컵 대회 ' + a.cup + '골'));
      });
      Object.keys(duo9).forEach(function (k9) {
        if (duo9[k9] < 3) return; var pr = k9.split('|');
        pr.forEach(function (n9, i9) { var mate = pr[1 - i9]; add(cardGive(d, S, by[n9], 'duo', 'zdu|' + pre + k9 + '|' + n9, lastName(mate) + '와(과) 함께 ' + duo9[k9] + '경기', { duo: mate })); });
      });
      var hall9 = deckAll(d).hall, cur9 = hall9.filter(function (h) { return h.id === club + '|' + sea; })[0];
      if (cur9 && hall9.length >= 2 && hall9.every(function (h) { return (h.score || 0) <= (cur9.score || 0); })) (cur9.cards || []).forEach(function (c) { if (by[c.n]) add(cardGive(d, S, by[c.n], 'bestdeck', 'zbd|' + pre + c.n, '덱 점수 ' + cur9.score + '점 · 역대 최고')); });
    } catch (e9) { diagNote('season cards ' + e9); }
"""+a)
# deck synergies
rep("['special', '✨', '올 스페셜', 1, '기본 카드 없이 11장'], ['rare', '💎', '보물 창고', 2, '★5 이상 카드 2장']];",
    "['special', '✨', '올 스페셜', 1, '기본 카드 없이 11장'], ['rare', '💎', '보물 창고', 2, '★5 이상 카드 2장'], ['captain', '©️', '주장 완장', 1, '캡틴 카드 1장'], ['duo', '🤝', '환상의 듀오', 2, '듀오 카드의 두 선수가 함께']];")
rep("rare: [cnt(function (sl) { return rar(sl.c) >= 5; }), 2] };",
    "rare: [cnt(function (sl) { return rar(sl.c) >= 5; }), 2], captain: [cnt(function (sl) { return sl.c.t === 'captain'; }), 1],\n      duo: [(function () { var inDeck = {}; filled.forEach(function (sl) { inDeck[sl.c.n] = 1; }); var both = pool.some(function (c) { return c.t === 'duo' && c.duo && inDeck[c.n] && inDeck[c.duo]; }); if (both) return 2; return pool.some(function (c) { return c.t === 'duo' && inDeck[c.n]; }) ? 1 : 0; })(), 2] };")
rep('"시너지 9종: 철벽 라인 · 젊은 피 · 인폼 트리오 · 제 자리 · 베테랑 리더 · 골든 프런트 · 우리 유스 · 올 스페셜 · 보물 창고"', '"시너지 11종: 철벽 라인 · 젊은 피 · 인폼 트리오 · 제 자리 · 베테랑 리더 · 골든 프런트 · 우리 유스 · 올 스페셜 · 보물 창고 · 주장 완장 · 환상의 듀오", "새 카드 9종: 캡틴 · 환상의 듀오 · 빅매치 플레이어 · 클러치 · 철인 · 컵 스페셜리스트 · 원클럽맨 · 우승 멤버 · 역대 최고 덱"')
open(f,'w',encoding='utf-8').write(s)
