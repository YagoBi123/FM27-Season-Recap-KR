# prs-v1 fixture: Bradford 2028/29 pre-season (jacob's 12-14 screenshot: 2028.7.9, promoted to the Premier League as 2027/28
# Championship champion, opener away at Man City on 8/5 = D-27, board goal 강등 피하기, 실전 감각 낮음 Aznar/Swan/Fujii,
# milestones Sanderson 50 · Jackson 100 · McCracken 50). Friendlies, other clubs, last PL season = EXAMPLE values.
# usage: python3 mk_preseason_bfd.py live_desk8_bfd.json live_preseason_bfd.json   (also writes *_preview.json, *_matches.json)
import json, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))
ME = '브래드포드 시티'
d.update(season='2028/29', gameDate='2028-07-09', division='프리미어 리그', seasonComplete=False, leagueObjective='강등 피하기', career='Test|2026-07-01', liveMatch={}, media=18, phase='preseason')
PL = ['맨체스터 시티', '아스날', '리버풀', '첼시', '뉴캐슬', '토트넘', '애스턴 빌라', '맨체스터 유나이티드', '브라이턴', '노팅엄 포레스트',
      '웨스트햄', '본머스', '크리스탈 팰리스', '풀럼', '브렌트퍼드', '에버턴', '리즈 유나이티드', ME, '선덜랜드', '울버햄튼']
zone = lambda i: 'champion' if i == 0 else 'europe' if i < 4 else 'europe2' if i < 6 else 'down' if i >= 17 else ''
d['table'] = [dict(pos=i + 1, team=t, zone=zone(i), won=0, drawn=0, lost=0, played=0, gf=0, ga=0, gd=0, points=0, form='', mine=t == ME, logo=100 + i) for i, t in enumerate(sorted(PL))]
for i, r in enumerate(d['table']): r['zone'] = zone(i)
d['status'] = dict(position=None, size=20, remaining=38, played=0, won=0, drawn=0, lost=0, goalsFor=0, goalsAgainst=0, points=0, ppg=None, leader=None, gap=None, form='', winRun=0, unbeatenRun=0)
d['chart'] = dict(rounds=[]); d['recent'] = []; d['cupRuns'] = []; d['cups'] = []; d['sides'] = []; d['months'] = []
F = lambda dt, opp, h, gf=None, ga=None: dict(date=dt, comp='친선 경기', opp=opp, home=h, friendly=True, res=None if gf is None else 'W' if gf > ga else 'D' if gf == ga else 'L', gf=gf, ga=ga, logo=7)
d['friendlies'] = [F('2028-07-01', '할리팩스', False, 3, 0), F('2028-07-05', '길링엄', True, 1, 1), F('2028-07-12', '헤렌벤', True), F('2028-07-19', '셀타 비고', True), F('2028-07-26', '레버쿠젠', False), F('2028-07-30', '반즐리', True)]
d['next'] = [dict(date='2028-08-05', comp='프리미어 리그', opp='맨체스터 시티', home=False, league=True, meetings=[], logo=100),
             dict(date='2028-08-12', comp='프리미어 리그', opp='에버턴', home=True, league=True, meetings=[], logo=115),
             dict(date='2028-08-19', comp='프리미어 리그', opp='리즈 유나이티드', home=False, league=True, meetings=[], logo=116)]
d['careerSeasons'] = [dict(season='2026/27', club=ME, division='EFL 리그 원', position='2위', outcome='자동 승격', tone='plain', trophies='', logo=300),
                      dict(season='2027/28', club=ME, division='EFL 챔피언십', position='1위', outcome='우승 · 승격', tone='gold', trophies='EFL 챔피언십', logo=300)]
d['seasonLines'] = []
d['past'] = dict(club=ME, league=[dict(y=1999, s='1999/00', comp='프리미어 리그', pos=17, teams=20, level=1, fate=''), dict(y=2000, s='2000/01', comp='프리미어 리그', pos=20, teams=20, level=1, fate='강등'),
                                  dict(y=2001, s='2001/02', comp='퍼스트 디비전', pos=15, teams=24, level=2, fate='')], players=[], jobs=[], deals=[])
SQ = [('Aznar', 'GK', 41, 94), ('Neufville', 'DR', 78, 96), ('Baldwin', 'DC', 82, 97), ('Sanderson', 'DC', 80, 95), ('Touray', 'DL', 76, 93), ('Devlin', 'DM', 83, 96),
      ('Cartwright', 'MC', 79, 92), ('Pointon', 'AMR', 85, 95), ('Detourbet', 'AMC', 72, 94), ('Monga', 'AML', 74, 91), ('Swan', 'ST', 38, 97), ('Fujii', 'AMR', 35, 98),
      ('Jackson', 'DC', 70, 95), ('McCracken', 'MC', 66, 93), ('Pratt', 'GK', 60, 99), ('Wright', 'MC', 58, 92), ('Kavanagh', 'ST', 64, 90), ('Morton', 'MC', 52, 96), ('Okafor', 'DC', 47, 97)]
d['squad'] = [dict(name=n, id=2000 + i, pos=p, age=24, apps=0, starts=0, goals=0, assists=0, minutes=0, rating=None, sharp=s, cond=c, contract='2030-06-30', injured=False, keeper=p == 'GK', number=i + 1, line=0, morale='Good') for i, (n, p, s, c) in enumerate(SQ)]
d['market'] = dict(d.get('market') or {}, arrivals=[dict(player='Morton', club='번리', fee='£12M', amount=12e6, id=2017, date='2028-06-20', loan=False, free=False),
                                                    dict(player='Okafor', club='셀틱', fee='£8.5M', amount=8.5e6, id=2018, date='2028-07-02', loan=False, free=False),
                                                    dict(player='Fujii', club='브라이턴', fee='임대', amount=0, id=2011, date='2028-07-04', loan=True, free=False)])
# this window's transfers per club (EXAMPLE names/fees; FM's league transfer screen)
SG = {'맨체스터 시티': ('Rafael Costa', 62e6), '아스날': ('Jonas Weber', 55e6), '리버풀': ('Tomás Ferreira', 48e6), '첼시': ('Lucas Moreau', 41e6), '뉴캐슬': ('Ivan Petrov', 30e6),
      '토트넘': ('Kai Lindqvist', 27e6), '맨체스터 유나이티드': ('Dario Rossi', 35e6), ME: ('Morton', 12e6), '선덜랜드': ('Sam Okoro', 9e6), '리즈 유나이티드': ('Ben Hale', 14e6)}
fm = lambda v: '£%.1fM' % (v / 1e6) if v % 1e6 else '£%dM' % (v / 1e6)
d['stats'] = dict(d.get('stats') or {}, club=ME, league=[], transfers=[dict(team=t, mine=t == ME, spentRaw=v * 1.6, spent=fm(v * 1.6), inCount=3, outCount=2, topSigning=n, topSigningRaw=v, topSigningFee=fm(v)) for t, (n, v) in SG.items()])
d['rivals'] = ['리즈 유나이티드', '허더즈필드']; d['rivalsFierce'] = ['리즈 유나이티드']
json.dump(d, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False)
# last PL season (2027/28, EXAMPLE) + FM's media prediction for 2028/29 (EXAMPLE) + roll of honour (real to 2024/25, example after)
LAST = [('아스날', 89), ('맨체스터 시티', 86), ('리버풀', 80), ('첼시', 71), ('뉴캐슬', 68), ('애스턴 빌라', 66), ('토트넘', 63), ('맨체스터 유나이티드', 60), ('브라이턴', 57), ('노팅엄 포레스트', 54),
        ('본머스', 52), ('웨스트햄', 50), ('풀럼', 48), ('브렌트퍼드', 46), ('크리스탈 팰리스', 45), ('에버턴', 41), ('울버햄튼', 37), ('레스터', 33), ('입스위치', 28), ('사우샘프턴', 24)]
lz = lambda i: 'champion' if i == 0 else 'europe' if i < 4 else 'down' if i >= 17 else ''
last = [dict(team=t, pos=i + 1, p=38, w=pts // 3, d=pts % 3, l=38 - pts // 3 - pts % 3, gf=90 - i * 2 - (5 if i == 3 else 0), ga=28 + i * 2 + (9 if i == 16 else 0), pts=pts, zone=lz(i), fate='우승' if i == 0 else '강등' if i >= 17 else None) for i, (t, pts) in enumerate(LAST)]
MED = ['맨체스터 시티', '아스날', '리버풀', '첼시', '뉴캐슬', '토트넘', '애스턴 빌라', '맨체스터 유나이티드', '브라이턴', '노팅엄 포레스트', '웨스트햄', '본머스', '크리스탈 팰리스', '풀럼', '에버턴', '브렌트퍼드', '울버햄튼', '리즈 유나이티드', ME, '선덜랜드']
media = [dict(team=t, pos=i + 1, odds=['6/4', '7/4', '5/2', '12/1'][i] if i < 4 else None) for i, t in enumerate(MED)]
H = [(2027, '아스날', '맨체스터 시티'), (2026, '맨체스터 시티', '아스날'), (2025, '리버풀', '아스날'), (2024, '리버풀', '아스날'), (2023, '맨체스터 시티', '아스날'), (2022, '맨체스터 시티', '아스날'),
     (2021, '맨체스터 시티', '리버풀'), (2020, '맨체스터 시티', '맨체스터 유나이티드'), (2019, '리버풀', '맨체스터 시티'), (2018, '맨체스터 시티', '리버풀'), (2017, '맨체스터 시티', '맨체스터 유나이티드'),
     (2016, '첼시', '토트넘'), (2015, '레스터', '아스날'), (2014, '첼시', '맨체스터 시티'), (2013, '맨체스터 시티', '리버풀'), (2012, '맨체스터 유나이티드', '맨체스터 시티'), (2003, '아스날', '첼시'), (1994, '블랙번', '맨체스터 유나이티드')]
pv = dict(ok=True, y=2028, at='2028-07-09', div='프리미어 리그', last=[{k: v for k, v in x.items() if v is not None} for x in last], media=[{k: v for k, v in x.items() if v is not None} for x in media],
          hist=[dict(y=y, win=w, second=s) for y, w, s in H],
          lead=[dict(type=1, title='골', rows=[dict(name='Erling Haaland', team='맨체스터 시티', text='27', value=27, logo=100), dict(name='Bukayo Saka', team='아스날', text='26', value=26), dict(name='Jamie Vardy', team='레스터', text='19', value=19)]),
                dict(type=6, title='도움', rows=[dict(name='Kevin De Bruyne', team='맨체스터 시티', text='15', value=15), dict(name='Martin Ødegaard', team='아스날', text='12', value=12)]),
                dict(type=27, title='평균 평점', rows=[dict(name='Mohamed Salah', team='리버풀', text='7.61', value=7.61)])])
json.dump(pv, open(sys.argv[2].replace('.json', '_preview.json'), 'w', encoding='utf-8'), ensure_ascii=False)
# 야고비's match records: the two friendlies played (with men + xG) and last season's Championship league games (for 사라진 더비)
def men(rs): return [dict(name=n, goals=g, assists=a, rating=r) for n, g, a, r in rs]
M = [dict(id='2028-07-05|길링엄', date='2028-07-05', home=ME, away='길링엄', hs=1, **{'as': 1}, comp='친선 경기', mineHome=True, form='4-2-3-1',
          hStats={'ExpectedGoals': 1.62, 'TotalPossession': 58, 'Shots': 15}, aStats={'ExpectedGoals': 0.71, 'TotalPossession': 42, 'Shots': 6},
          hMen=men([('Aznar', 0, 0, 6.5), ('Morton', 0, 1, 7.4), ('Okafor', 0, 0, 6.9), ('Pointon', 1, 0, 7.6), ('Kavanagh', 0, 0, 6.4), ('Devlin', 0, 0, 7.0)]), aMen=[]),
     dict(id='2028-07-01|할리팩스', date='2028-07-01', home='할리팩스', away=ME, hs=0, **{'as': 3}, comp='친선 경기', mineHome=False, form='4-3-3',
          hStats={'ExpectedGoals': 0.48, 'TotalPossession': 41, 'Shots': 5}, aStats={'ExpectedGoals': 2.71, 'TotalPossession': 59, 'Shots': 21},
          hMen=[], aMen=men([('Pratt', 0, 0, 7.0), ('Monga', 1, 1, 8.2), ('Detourbet', 1, 0, 7.9), ('Kavanagh', 1, 0, 7.5), ('Morton', 0, 1, 7.2), ('Wright', 0, 0, 6.8)]))]
for dt, opp, h, gf, ga in [('2028-04-26', '허더즈필드', True, 2, 0), ('2027-11-30', '허더즈필드', False, 1, 1), ('2028-03-08', '셰필드 웬즈데이', True, 3, 1)]:
    M.append(dict(id=dt + '|' + opp, date=dt, home=ME if h else opp, away=opp if h else ME, hs=gf if h else ga, **{'as': ga if h else gf}, comp='EFL 챔피언십', mineHome=h, hMen=[], aMen=[]))
json.dump(dict(list=M), open(sys.argv[2].replace('.json', '_matches.json'), 'w', encoding='utf-8'), ensure_ascii=False)
