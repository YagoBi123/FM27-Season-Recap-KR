# comp-hub-v1 fixture: Bradford 2026/27 early-season state (EFL 리그 원 4경기 2승 2무 6위, EFL 컵 2승, EFL 트로피 1승),
# real results from jacob's Bradford records on hand; the other clubs' table numbers are example values.
# usage: python3 mk_comphub_bfd.py live_desk8_bfd.json live_comphub_bfd.json
import json, sys
d = json.load(open(sys.argv[1], encoding='utf-8'))
d.update(season='2026/27', gameDate='2026-09-02', division='EFL 리그 원', seasonComplete=False, leagueObjective='중상위권 마무리', career='Test|2026-07-01', liveMatch={})
T = [('스톡포트',3,1,0,9,2,'WDWW','up'),('케임브리지',3,1,0,8,3,'WWWD','up'),('허더즈필드',3,0,1,7,3,'WLWW','playoff'),('레딩',3,0,1,6,3,'WLWW','playoff'),('볼턴',2,2,0,8,3,'WDDW','playoff'),
     ('브래드포드 시티',2,2,0,12,4,'WDWD','playoff'),('링컨',2,1,1,5,3,'LWDW',''),('반즐리',2,1,1,6,5,'WWLD',''),('맨스필드',2,1,1,5,4,'DWLW',''),('위건',2,0,2,4,4,'LWLW',''),
     ('블랙풀',1,3,0,4,3,'DDWD',''),('레이턴 오리엔트',1,2,1,5,5,'WDLD',''),('셰필드 웬즈데이',1,2,1,4,4,'DLDW',''),('버턴 앨비언',1,2,1,3,4,'DDLW',''),('스티버니지',1,1,2,3,4,'LWDL',''),
     ('포트 베일',1,1,2,4,6,'WLLD',''),('피터버러',1,1,2,5,10,'LWLD',''),('노샘프턴',1,0,3,3,6,'LLWL',''),('플리머스',1,0,3,4,8,'WLLL',''),('위컴',0,3,1,3,5,'DDLD',''),
     ('노츠 카운티',0,2,2,2,6,'LDLD','down'),('엑서터',0,2,2,2,7,'DLLD','down'),('MK 돈스',0,1,3,3,9,'LDLL','down'),('로더럼',0,1,3,2,9,'LLDL','down')]
d['table'] = [dict(pos=i+1, team=t[0], zone=t[7], won=t[1], drawn=t[2], lost=t[3], played=t[1]+t[2]+t[3], gf=t[4], ga=t[5], gd=t[4]-t[5], points=t[1]*3+t[2], form=t[6], mine=t[0]=='브래드포드 시티', logo=100+i) for i, t in enumerate(T)]
L = lambda dt, opp, h, gf, ga: dict(date=dt, comp='EFL 리그 원', opp=opp, home=h, league=True, res='W' if gf > ga else 'D' if gf == ga else 'L', gf=gf, ga=ga, logo=5)
C = lambda dt, comp, st, opp, h, gf, ga: dict(date=dt, comp=comp, stage=st, opp=opp, home=h, res='W' if gf > ga else 'D' if gf == ga else 'L', gf=gf, ga=ga, logo=5)
lg = [L('2026-09-01','케임브리지',True,1,1), L('2026-08-29','플리머스',False,3,1), L('2026-08-21','셰필드 웬즈데이',False,1,1), L('2026-08-15','피터버러',True,7,1)]
cup = [C('2026-08-25','EFL 컵','2라운드','로더럼',False,2,1), C('2026-08-18','EFL 트로피','북부 조별 리그','뉴캐슬 U21',True,2,0), C('2026-08-08','EFL 컵','1라운드','위건',True,3,0)]
d['recent'] = sorted(lg + cup, key=lambda g: g['date'], reverse=True)
d['next'] = [dict(date='2026-09-05', comp='EFL 리그 원', opp='맨스필드', home=True, league=True, meetings=[], logo=108), dict(date='2026-09-12', comp='EFL 리그 원', opp='노츠 카운티', home=False, league=True, meetings=[], logo=120)]
d['cupRuns'] = [dict(name='EFL 컵', objective='2라운드 진출', status='waiting', hasLogo=True, games=[g for g in reversed(cup) if g['comp']=='EFL 컵'], next=None),
                dict(name='EFL 트로피', objective='조별 리그 통과', status='waiting', hasLogo=False, games=[g for g in cup if g['comp']=='EFL 트로피'], next=None)]
d['cups'] = []
d.setdefault('records', {})['comps'] = [dict(name='EFL 리그 원', played=4, won=2, drawn=2, lost=0, gf=12, ga=4, cleanSheets=0, league=True), dict(name='EFL 컵', played=2, won=2, drawn=0, lost=0, gf=5, ga=1, cleanSheets=1), dict(name='EFL 트로피', played=1, won=1, drawn=0, lost=0, gf=2, ga=0, cleanSheets=1)]
d['fixtures'] = None
d['status'] = dict(d.get('status') or {}, position=6, size=24, remaining=42, played=4, won=2, drawn=2, lost=0, goalsFor=12, goalsAgainst=4, points=8, ppg=2.0, leader='스톡포트', gap=-2, form='WDWD', winRun=0, unbeatenRun=4)
json.dump(d, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False)
# per-game lines (YG.perfAll) the capture puts into localStorage: n, g, a, m, r, k
P = [('2026-09-01','케임브리지','D',1,1,True,'EFL 리그 원',True,[('Adam Phillips',1,0,90,7.6),('Nick Powell',0,1,90,7.1),('Sam Walker',0,0,90,6.8,1)]),
     ('2026-08-29','플리머스','W',3,1,False,'EFL 리그 원',True,[('Nick Powell',2,0,77,8.9),('Will Swan',1,0,90,7.5),('Adam Phillips',0,1,90,7.4),('Sam Walker',0,0,90,6.9,1)]),
     ('2026-08-25','로더럼','W',2,1,False,'EFL 컵',False,[('Kieran Morgan',0,1,90,8.1),('Nick Powell',1,0,70,7.4),('Will Swan',1,0,90,7.2),('George Pratt',0,0,90,6.7,1)]),
     ('2026-08-21','셰필드 웬즈데이','D',1,1,False,'EFL 리그 원',True,[('Henry Cartwright',0,1,90,8.2),('Nick Powell',1,0,90,7.3),('Will Swan',0,0,68,5.9),('Sam Walker',0,0,90,6.4,1)]),
     ('2026-08-18','뉴캐슬 U21','W',2,0,True,'EFL 트로피',False,[('Antoni Sarcevic',0,2,90,9.0),('Bobby Pointon',1,0,90,8.0),('Tyreik Wright',1,0,80,7.6),('George Pratt',0,0,90,7.2,1)]),
     ('2026-08-15','피터버러','W',7,1,True,'EFL 리그 원',True,[('Nick Powell',2,1,85,9.6),('Will Swan',2,0,90,8.8),('Adam Phillips',1,2,82,8.6),('Henry Cartwright',1,1,90,8.3),('Sam Walker',0,0,90,7.0,1)]),
     ('2026-08-08','위건','W',3,0,True,'EFL 컵',False,[('Henry Cartwright',1,1,90,8.0),('Nick Powell',1,0,75,7.7),('Will Swan',1,0,90,7.4),('George Pratt',0,0,90,7.3,1)])]
games = [dict(id=p[0]+'|'+p[1], date=p[0], opp=p[1], res=p[2], gf=p[3], ga=p[4], home=p[5], comp=p[6], league=p[7], multi=False,
              ps=[dict(n=x[0], g=x[1], a=x[2], m=x[3], r=x[4], k=bool(x[5]) if len(x) > 5 else False) for x in p[8]]) for p in P]
json.dump(dict(snap={}, last=games[0]['id'], games=games), open(sys.argv[2].replace('.json', '_perf.json'), 'w', encoding='utf-8'), ensure_ascii=False)
