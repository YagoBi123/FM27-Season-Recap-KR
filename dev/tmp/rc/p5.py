p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:80]); s=s.replace(x,y)
x="    twohearts: { ko: '두 개의 심장', g: '축구계 패러디', rar: 4, icon: '🫀', boost: 4, how: '미드필더가 시즌 3000분 출전 — 박지성처럼' },\n"
new = x + r"""    nilnil: { ko: '0-0의 영웅', g: '경기', rar: 3, icon: '🥶', boost: 2, how: '0-0 무승부에서 평점 8.0 이상' },
    homeking: { ko: '안방 호랑이', g: '경기', rar: 3, icon: '🐯', boost: 2, how: '홈 승리에서 2골 이상' },
    awayhat: { ko: '원정 해트트릭', g: '경기', rar: 5, icon: '🧨', boost: 6, how: '원정 경기에서 3골 이상', hidden: true },
    bigkiller: { ko: '강팀 킬러', g: '경기', rar: 4, icon: '🎯', boost: 4, how: '리그 4위 이내 팀을 이긴 경기에서 골' },
    sixpointer: { ko: '승점 6점짜리 골', g: '경기', rar: 3, icon: '⚖️', boost: 3, how: '순위가 2계단 이내로 붙은 팀을 이긴 경기에서 골' },
    fivestar: { ko: '오성급 활약', g: '경기', rar: 4, icon: '🌟', boost: 4, how: '팀이 5골 이상 넣은 경기에서 골 + 도움 합계 3개 이상' },
    nemesis: { ko: '천적', g: '경기', rar: 4, icon: '😈', boost: 4, how: '같은 시즌에 같은 팀을 상대로 두 번 골 (Yagobi가 본 경기 기준)' },
    xmas: { ko: '크리스마스 선물', g: '경기', rar: 3, icon: '🎄', boost: 2, how: '12월 24~25일 경기에서 골 또는 도움' },
    halloween: { ko: '할로윈의 유령', g: '경기', rar: 3, icon: '🎃', boost: 2, how: '10월 31일 경기에서 골', hidden: true },
    valentine: { ko: '발렌타인 도움', g: '경기', rar: 3, icon: '💝', boost: 2, how: '2월 14일 경기에서 도움', hidden: true },
    kidsday: { ko: '어린이날 선물', g: '경기', rar: 4, icon: '🎈', boost: 3, how: '5월 5일 경기에서 21세 이하 선수의 골', hidden: true },
    butter: { ko: '기름손', g: '경기', rar: 2, icon: '🧈', boost: -3, how: '4실점 이상 패배에서 골키퍼 평점 5.8 이하… ㅋㅋ', hidden: true },
    apps30: { ko: '시즌 30경기', g: '시즌 세트', rar: 3, icon: '🗂️', boost: 2, how: '한 시즌 30경기 출전' },
    benchboss: { ko: '벤치의 터줏대감', g: '시즌 세트', rar: 2, icon: '🪑', boost: 0, how: '10경기 이상 뛰었는데 선발은 2번 이하', hidden: true },
    artisan: { ko: '평점 장인', g: '월간·시즌', rar: 5, icon: '🏅', boost: 5, how: '20경기 이상 뛰고 시즌 평점 7.5 이상' },
    sutriker: { ko: '수트라이커', g: '축구계 패러디', rar: 5, icon: '⚔️', boost: 6, how: '수비수가 한 경기 2골 이상 — 라모스처럼', hidden: true },
    tikitaka: { ko: '티키타카 사령관', g: '축구계 패러디', rar: 4, icon: '🧭', boost: 4, how: '미드필더가 한 경기 도움 2개 + 평점 8.5 이상 — 사비처럼' },
    immortal: { ko: '불멸의 수문장', g: '축구계 패러디', rar: 4, icon: '🧙', boost: 4, how: '35세 이상 골키퍼의 무실점 경기 — 부폰처럼' },
    regista: { ko: '와인 같은 레지스타', g: '축구계 패러디', rar: 4, icon: '🍇', boost: 4, how: '32세 이상 미드필더가 15경기 이상 · 평점 7.3 이상 — 피를로처럼' },
    targetman: { ko: '골 없는 9번', g: '축구계 패러디', rar: 4, icon: '🧲', boost: 2, how: '공격수가 10경기 이상 0골인데 도움은 5개 이상 — 지루처럼', hidden: true },
    monster: { ko: '괴물', g: '축구계 패러디', rar: 6, icon: '🦖', boost: 9, how: '15경기 이상 뛰고 경기당 1골 이상 — 홀란드처럼', hidden: true },
    goat: { ko: 'GOAT 모드', g: '축구계 패러디', rar: 6, icon: '🐐', boost: 9, how: '한 시즌 30골 15도움 — 메시처럼', hidden: true },
"""
rep(x,new)
x="      if (p.number === 9 && p.goals >= 10) add(cardGive(d, S, p, 'true9', 't9|' + pre + n, '9번 · ' + p.goals + '골'));\n"
rep(x, x + r"""      if (p.apps >= 30) add(cardGive(d, S, p, 'apps30', 'zap|' + pre + n, sea + ' ' + p.apps + '경기 출전'));
      if (p.apps >= 10 && (p.starts || 0) <= 2) add(cardGive(d, S, p, 'benchboss', 'zbb|' + pre + n, p.apps + '경기 중 선발 ' + (p.starts || 0) + '번'));
      if (p.apps >= 20 && p.rating >= 7.5) add(cardGive(d, S, p, 'artisan', 'zar|' + pre + n, p.apps + '경기 · 평점 ' + num(p.rating, 2)));
      if (cardGroupOf(p.pos) === 'M' && p.age >= 32 && p.apps >= 15 && p.rating >= 7.3) add(cardGive(d, S, p, 'regista', 'zrg|' + pre + n, p.age + '세 · 평점 ' + num(p.rating, 2)));
      if (cardGroupOf(p.pos) === 'A' && p.apps >= 10 && !p.goals && p.assists >= 5) add(cardGive(d, S, p, 'targetman', 'ztm|' + pre + n, p.apps + '경기 0골 ' + p.assists + '도움'));
      if (p.apps >= 15 && p.goals >= p.apps) add(cardGive(d, S, p, 'monster', 'zmo|' + pre + n, p.apps + '경기 ' + p.goals + '골'));
      if (p.goals >= 30 && p.assists >= 15) add(cardGive(d, S, p, 'goat', 'zgo|' + pre + n, sea + ' ' + p.goals + '골 ' + p.assists + '도움'));
""")
x="        if (x.g === 2) add(cardGive(d, S, p, 'brace', 'br' + k, vs + ' · 2골'));\n"
rep(x, x + r"""        var oppPos = tbl[gm.opp];
        if (gm.gf === 0 && gm.ga === 0 && x.r >= 8) add(cardGive(d, S, p, 'nilnil', 'znn' + k, vs + ' · 평점 ' + num(x.r, 1)));
        if (gm.home && gm.res === 'W' && x.g >= 2) add(cardGive(d, S, p, 'homeking', 'zhk' + k, vs + ' · ' + x.g + '골'));
        if (!gm.home && x.g >= 3) add(cardGive(d, S, p, 'awayhat', 'zah' + k, vs + ' · 원정 ' + x.g + '골'));
        if (x.g >= 1 && gm.res === 'W' && gm.league !== false && oppPos && oppPos <= 4) add(cardGive(d, S, p, 'bigkiller', 'zbk' + k, vs + ' (' + oppPos + '위 격파)'));
        if (x.g >= 1 && gm.res === 'W' && gm.league !== false && oppPos && mePos && Math.abs(oppPos - mePos) <= 2 && !(oppPos <= 4)) add(cardGive(d, S, p, 'sixpointer', 'zsx' + k, vs + ' (' + oppPos + '위와 맞대결)'));
        if (gm.gf >= 5 && x.g + x.a >= 3) add(cardGive(d, S, p, 'fivestar', 'zfs' + k, vs + ' · ' + x.g + '골 ' + x.a + '도움'));
        if (x.g >= 1 && games.slice(0, gi).some(function (g0) { var y = g0.opp === gm.opp ? inG(g0) : null; return y && y.g >= 1; })) add(cardGive(d, S, p, 'nemesis', 'znm|' + pre + x.n + '|' + gm.opp, gm.opp + ' 상대로 또 골 · ' + vs));
        if ((x.g >= 1 || x.a >= 1) && (md === '12-24' || md === '12-25')) add(cardGive(d, S, p, 'xmas', 'zxm' + k, '크리스마스 · ' + vs));
        if (x.g >= 1 && md === '10-31') add(cardGive(d, S, p, 'halloween', 'zhw' + k, '할로윈 · ' + vs));
        if (x.a >= 1 && md === '02-14') add(cardGive(d, S, p, 'valentine', 'zvl' + k, '발렌타인데이 · ' + vs));
        if (x.g >= 1 && md === '05-05' && x.age && x.age <= 21) add(cardGive(d, S, p, 'kidsday', 'zkd' + k, '어린이날 · ' + x.age + '세 · ' + vs));
        if (grp === 'G' && gm.res === 'L' && gm.ga >= 4 && x.r && x.r <= 5.8) add(cardGive(d, S, p, 'butter', 'zbt' + k, vs + ' · 평점 ' + num(x.r, 1)));
        if (grp === 'D' && x.g >= 2) add(cardGive(d, S, p, 'sutriker', 'zsu' + k, '수비수 ' + x.g + '골 · ' + vs));
        if (grp === 'M' && x.a >= 2 && x.r >= 8.5) add(cardGive(d, S, p, 'tikitaka', 'ztk' + k, vs + ' · ' + x.a + '도움 · 평점 ' + num(x.r, 1)));
        if (grp === 'G' && gm.ga === 0 && x.age >= 35 && x.m >= 60) add(cardGive(d, S, p, 'immortal', 'zim' + k, x.age + '세 · ' + vs + ' 무실점'));
""")
rep("왼쪽 아래 🧩 메뉴 꾸미기에서 메뉴 순서 · 이름 · 아이콘을 바꾸고 안 쓰는 메뉴를 숨길 수 있어요'","왼쪽 아래 🧩 메뉴 꾸미기에서 메뉴 순서 · 이름 · 아이콘을 바꾸고 안 쓰는 메뉴를 숨길 수 있어요 · 카드 22종 추가(강팀 킬러 · 천적 · 수트라이커 · 괴물 · GOAT 모드 등)'")
open(p,'w',encoding='utf-8').write(s)
