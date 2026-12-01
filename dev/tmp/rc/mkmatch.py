# Practice data for the match centre: a live match (liveMatch.match), a finished one (lastMatch).
# usage: mkmatch.py [live|done|none]   -> edits /home/claude/work/livetest/live.json
import json, sys, random
P='/home/claude/work/livetest/live.json'; d=json.load(open(P)); mode=sys.argv[1] if len(sys.argv)>1 else 'live'
club=d['club']
def men(names, seed, gk='선방'):
    r=random.Random(seed); out=[]
    for i,n in enumerate(names):
        out.append({'name':n,'no':[1,2,5,6,3,8,14,10,7,11,9,17,20,23][i],'rating':round(r.uniform(6.0,8.6),1),'goals':1 if i in (10,8) else 0,'assists':1 if i==7 else 0,'shots':r.randint(0,4) if i>4 else 0,
          'onTarget':r.randint(0,2),'passes':r.randint(18,64),'passesOk':0,'keyPasses':r.randint(0,4) if i>4 else 0,'dribbles':r.randint(0,3),'tackles':r.randint(0,6),'interceptions':r.randint(0,5),'lost':r.randint(2,14),
          'fouls':r.randint(0,3),'saves':4 if i==0 else 0,'xg':round(r.uniform(0,1.1),2),'xa':round(r.uniform(0,.4),2),'km':round(r.uniform(6,10.5),1),'yellow':i==5,'red':False,'cond':[96,88,91,74,69,83,63,78,71,86,90,99,99,99][i] if seed==1 else None})
        out[-1]['passesOk']=int(out[-1]['passes']*r.uniform(.72,.94))
    return out
mine=[p['name'] for p in d.get('squad',[])[:11]] or ['선수%d'%i for i in range(11)]
opp=['Vicario','Porro','Romero','Van de Ven','Udogie','Bissouma','Sarr','Maddison','Kulusevski','Son','Solanke']
def match(live):
    return {'home':club,'away':'Spurs','hs':'2','as':'2' if live else '1','time':"71'" if live else None,'comp':'프리미어 리그','stage':None,'date':'2028-10-28','scorers':None if live else '김민수 23, 박지훈 58; Son 40',
      'potm':None if live else mine[8],'potmRating':None if live else 8.4,'homeLogo':103,'awayLogo':100,'live':live,'done':not live,'mineHome':True,'att':None if live else 9271,
      'hStats':{'TotalPossession':54,'TotalShots':13,'ShotsOnTarget':6,'ExpectedGoals':1.84,'PassCompletionPercentage':86,'ChancesCreated':9,'Corners':6,'FoulsMade':8,'Offsides':2,'TackleCompleted':14},
      'aStats':{'TotalPossession':46,'TotalShots':9,'ShotsOnTarget':4,'ExpectedGoals':1.12,'PassCompletionPercentage':81,'ChancesCreated':5,'Corners':3,'FoulsMade':12,'Offsides':1,'TackleCompleted':11},
      'hMen':men(mine,1),'aMen':men(opp,2)}
lm=d.setdefault('liveMatch',{})
lm.pop('match',None); d.pop('lastMatch',None)
if mode=='live': lm['match']=match(True)
elif mode=='done': d['lastMatch']=match(False)
d['version']=int(d.get('version',1))+1
json.dump(d,open(P,'w'),ensure_ascii=False)
print(mode,'version',d['version'])
