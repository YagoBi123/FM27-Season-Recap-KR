# Practice data for the v5.19 scouting pool: a game search list (scoutSearch) and scouting-centre players (scouted),
# overlapping the shortlist on purpose (one player in all three, a few in two). Deterministic.
import json, random, copy, sys
R = random.Random(19)
path = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/work/livetest/live.json'
d = json.load(open(path))
sl = d.get('scouting') or []
base = sl[0] if sl else None
assert base, 'run mkscout.py first'
NAMES = [("Arda Güler","AM","AM (C)",21,"Real Madrid","Spain","LALIGA EA SPORTS"),("Savinho","W","AM (RL)",22,"Man City","England","Premier League"),("Kenan Yıldız","W","AM (L), ST (C)",20,"Juventus","Italy","Serie A"),
 ("Warren Zaïre-Emery","CM","DM, M (C)",19,"PSG","France","Ligue 1"),("Pau Cubarsí","CB","D (C)",19,"Barcelona","Spain","LALIGA EA SPORTS"),("Lamine Camara","DM","DM, M (C)",21,"Monaco","France","Ligue 1"),
 ("Jhon Durán","ST","ST (C)",22,"Aston Villa","England","Premier League"),("Ousmane Diomande","CB","D (C)",21,"Sporting CP","Portugal","Liga Portugal"),("Johan Bakayoko","W","AM (R)",22,"PSV","Netherlands","Eredivisie"),
 ("Dodi Lukébakio","W","AM (R)",27,"Sevilla","Spain","LALIGA EA SPORTS"),("Yan Couto","FB","D/WB (R)",22,"Dortmund","Germany","Bundesliga"),("Mikkel Damsgaard","AM","AM (C)",24,"Brentford","England","Premier League"),
 ("Nathan Collins","CB","D (C)",23,"Brentford","England","Premier League"),("Bart Verbruggen","GK","GK",22,"Brighton","England","Premier League"),("Jarrad Branthwaite","CB","D (C)",22,"Everton","England","Premier League"),
 ("Archie Gray","DM","DM, M (C)",18,"Tottenham","England","Premier League"),("Carney Chukwuemeka","CM","M (C)",21,"Chelsea","England","Premier League"),("Samu Omorodion","ST","ST (C)",20,"Porto","Portugal","Liga Portugal")]
RECS = ["당장 1군에서 통할 선수입니다", "몇 년 뒤 핵심이 될 재능", "우리 수준에 딱 맞는 보강", "몸값이 아깝지 않은 선수", "지켜볼 가치가 있음", "지금은 아쉬운 수준"]
def mk(n, i, srcbias):
    p = copy.deepcopy(base); name, g, pos, age, club, nat, div = n
    p.update(name=name, id=900000 + i, group=g, pos=pos, age=age, club=club, nation=nat, division=div, clubId=None,
             minutes=R.randint(300, 2600), apps=R.randint(5, 30), goals=R.randint(0, 12), assists=R.randint(0, 8), rating=round(R.uniform(6.5, 7.6), 2),
             contract='20%d-06-30' % R.choice([29, 29, 30, 31, 32]) if i % 7 else '2029-01-31', wage=R.choice([20000, 45000, 80000, 120000]),
             valueMin='£%.1fM' % R.uniform(8, 30), valueMax='£%.1fM' % R.uniform(30, 70))
    a = p.get('attrs') or {}
    for k in a: a[k] = max(1, min(20, a[k] + R.randint(-2, 3)))
    if srcbias == 'scouted': p['rec'] = RECS[i % len(RECS)]; p['onIt'] = i % 3 == 0
    return p
search = [mk(n, i, 'search') for i, n in enumerate(NAMES[:14])]
scouted = [mk(n, i, 'scouted') for i, n in enumerate(NAMES[10:], start=10)]
# Overlaps: two shortlisted players also appear in search, one also in scouted (with a scout line).
for p in sl[:2]: search.append(dict(p))
x = dict(sl[2]); x['rec'] = '우리 팀 측면에 바로 쓸 수 있어요'; x['onIt'] = True; scouted.append(x); search.append(dict(sl[2]))
d['scoutSearch'] = search; d['scouted'] = scouted
json.dump(d, open(path, 'w'), ensure_ascii=False)
print('search', len(search), 'scouted', len(scouted), 'shortlist', len(sl))
