# Adds practice data for the scouting desk to /tmp/live_keep.json: a shortlist (d.scouting), all visible
# attributes and the position group for our squad, and every attribute for the youth players. Deterministic.
import json, random
R = random.Random(27)
NAMES = ["Acceleration","Pace","Finishing","LongShots","Composure","Movement","Passing","Vision","Crossing","Dribbling","FirstTouch","Technique","Agility","Balance","Tackling","Marking","Positioning","Anticipation","Heading","Strength","Stamina","JumpingReach","Aggression","Decisions","WorkRate","Reflexes","Handling","OneOnOnes","CommandOfArea","Kicking","Throwing","AerialReach","Concentration","Bravery","Teamwork","Determination","Flair","Leadership","Corners","FreeKicks","PenaltyTaking","LongThrows","NaturalFitness","Communication","Eccentricity","RushingOut","TendencyToPunch"]
GK = ["Reflexes","Handling","OneOnOnes","CommandOfArea","Kicking","Throwing","AerialReach","Communication","Eccentricity","RushingOut","TendencyToPunch"]
STRONG = {"GK": GK, "CB": ["Tackling","Marking","Positioning","Heading","JumpingReach","Strength","Anticipation","Concentration","Bravery"],
  "FB": ["Pace","Acceleration","Stamina","Crossing","Tackling","WorkRate","Teamwork"], "DM": ["Tackling","Positioning","Anticipation","Passing","Stamina","Decisions","Teamwork","Concentration"],
  "CM": ["Passing","Vision","Stamina","WorkRate","Technique","FirstTouch","Decisions","Teamwork"], "AM": ["Vision","Passing","Technique","FirstTouch","Dribbling","Composure","Flair","Movement"],
  "W": ["Pace","Acceleration","Dribbling","Crossing","Technique","Agility","Flair","Movement"], "ST": ["Finishing","Movement","Composure","Anticipation","Pace","Acceleration","Heading","Strength"]}
def attrs(group, level, seed):
    r = random.Random(seed); out = {}
    for n in NAMES:
        base = level - 4 + r.randint(-2, 2)
        if n in STRONG[group]: base = level + r.randint(-1, 3)
        if (n in GK) != (group == "GK") and n in GK: base = r.randint(1, 4)
        if group == "GK" and n in ("Finishing","Dribbling","Crossing","Tackling","Marking","LongShots","Heading"): base = r.randint(2, 7)
        out[n] = max(1, min(20, base))
    return out
POS2G = {"GK":"GK","CB":"CB","RB":"FB","LB":"FB","DMCL":"CB","CDM":"DM","CM":"CM","CAM":"AM","LW":"W","RW":"W","ST":"ST"}
d = json.load(open('/tmp/live_keep.json'))
for i, p in enumerate(d['squad']):
    g = POS2G.get(p['pos'], 'CM'); p['group'] = g
    p['attrs'] = attrs(g, 11 + (p.get('card') or 60 - 50) % 4, 100 + i)
    p.setdefault('valueMin', '£%dK' % (300 + i * 90)); p.setdefault('valueMax', '£%.1fM' % (0.6 + i * 0.12))
for i, y in enumerate(d['youth']['players']):
    a = attrs(y.get('group') or 'CM', 10, 500 + i); a.update(y.get('attrs') or {}); y['all'] = a
CLUBS = [("Ajax","Netherlands","Eredivisie"),("Benfica","Portugal","Liga Portugal"),("Lille","France","Ligue 1"),("Genk","Belgium","Pro League"),("Red Bull Salzburg","Austria","Bundesliga"),("Coventry","England","Sky Bet Championship"),("Rosenborg","Norway","Eliteserien"),("Velez","Argentina","Liga Profesional"),("Suwon FC","대한민국","K리그1"),("Hajduk Split","Croatia","HNL")]
PL = [("Jorrel Hato","CB","D (C)",20,14),("Tiago Santos","FB","D/WB (R)",22,13),("Kim Min-su","W","AM (RL)",19,13),("Lucas Chevalier","GK","GK",23,14),("Arne Engels","CM","M (C)",21,14),("Mika Godts","W","AM (L)",20,14),("Oscar Gloukh","AM","AM (C)",21,15),("Ellis Simms","ST","ST (C)",25,13),("Sverre Nypan","CM","M/AM (C)",18,13),("Valentin Barco","FB","D/WB (L)",21,14),("Yang Min-hyeok","W","AM (R)",20,13),("Rokas Pukstas","DM","DM",22,13),("Benjamin Sesko","ST","ST (C)",23,16),("Leny Yoro","CB","D (C)",20,15),("Bilal El Khannouss","AM","AM (C)",22,14),("Tom Bischof","DM","DM, M (C)",21,14),("Haji Wright","ST","ST (C)",28,14),("Ben Sheaf","CM","M (C)",29,13),("Milan van Ewijk","FB","D/WB (R)",26,13),("Karlo Letica","GK","GK",31,13),("Josh Eccles","CM","M (C)",26,12),("Ante Crnac","ST","ST (C)",22,13),("Ole Selnaes","DM","DM",33,13),("Tomas Suslov","W","AM (RL)",24,14)]
out = []
for i, (n, g, pos, age, lvl) in enumerate(PL):
    c = CLUBS[i % len(CLUBS)]; mins = [1850, 2210, 640, 1980, 1420, 90, 2300, 1705][i % 8]
    apps = max(1, mins // 78); att = g in ("ST", "W", "AM")
    val = lvl * lvl * (0.02 if age > 28 else 0.045) * (1 + (i % 3) * 0.3)
    out.append({"name": n, "id": None, "club": c[0], "clubId": None, "nation": c[1], "division": c[2], "pos": pos, "group": g, "role": None, "height": "%d cm" % (172 + i % 20),
      "age": age, "apps": apps, "starts": int(apps * .8), "goals": (i * 5) % 14 if att else i % 3, "assists": (i * 3) % 9 if g != "GK" else 0, "minutes": mins,
      "rating": round(6.55 + ((i * 37) % 90) / 100.0, 2), "contract": ["2029-06-30","2027-06-30","2029-01-31","2030-06-30","2029-12-31","2031-06-30"][i % 6], "wage": 6000 + i * 1900, "wageText": "£%s p/w" % format(6000 + i * 1900, ","),
      "valueMin": "£%.1fM" % (val * .8), "valueMax": "£%.1fM" % (val * 1.3), "scoutBest": ["빠른 발","공중볼","패스 범위","결정력"][i % 4], "scoutWorst": ["수비 가담","왼발","체력","집중력"][i % 4],
      "homeGrown": None, "ovr": 25 + int(lvl * 3.6), "attrs": attrs(g, lvl, 900 + i)})
out[5]["attrs"] = None  # not scouted yet: no attributes
d['scouting'] = out
json.dump(d, open('/tmp/live_keep.json', 'w'), ensure_ascii=False)
print('scouting', len(out))
