# Practice data for v5.16: legends (club history) + departed players with their news.  usage: mklegend.py [none]
import json, sys, random
P='/home/claude/work/livetest/live.json'; d=json.load(open(P))
if len(sys.argv)>1 and sys.argv[1]=='none':
    d.pop('legends',None); d.pop('gone',None)
else:
    r=random.Random(7); sq=d['squad']
    L=[]
    def leg(name,pid,seasons,cur):
        lst=[]
        for s,a,g,x,rt in seasons: lst.append({'s':s,'a':a,'g':g,'x':x,'r':rt})
        L.append({'id':pid,'name':name,'list':lst,'current':cur})
    for p in sq:
        past=[]
        if p['id'] % 3 != 0: past.append(('2026/27', r.randint(18,44), r.randint(0,14) if p['pos']!='GK' else 0, r.randint(0,9), round(r.uniform(6.6,7.5),2)))
        if p['id'] % 2 == 0: past.append(('2027/28', r.randint(20,46), r.randint(0,18) if p['pos']!='GK' else 0, r.randint(0,10), round(r.uniform(6.7,7.6),2)))
        cur=[('2028/29',p['apps'],p['goals'],p['assists'],p['rating'] if p['apps'] else 0)] if p['apps'] else []
        if past or cur: leg(p['name'],p['id'],past+cur,True)
    leg('Kieran Dowell',2001,[('2026/27',44,16,9,7.31),('2027/28',46,21,11,7.52),('2028/29',1,0,0,6.9)],False)
    leg('Ruel Sotona',2002,[('2026/27',38,12,4,7.02),('2027/28',30,7,3,6.88)],False)
    leg('Marcus Reid',2003,[('2026/27',46,4,6,7.21),('2027/28',45,3,7,7.33)],False)
    leg('Danny Holt',2004,[('2026/27',41,2,1,7.05)],False)
    leg('Jack Simpson',2005,[('2027/28',22,1,0,6.81)],False)
    d['legends']=L
    d['gone']=[
      {'id':2001,'name':'Kieran Dowell','date':'2027-08-20','to':'노리치','toId':8,'fee':'£7M','amount':7e6,'loan':False,'free':False,'nowClub':'노리치','nowClubId':8,'nowDiv':'EFL 챔피언십','nowPos':'AM RC','nowAge':31,'nowApps':12,'nowGoals':6,'nowAssists':3,'nowRating':7.38,'nowVmin':'£6M','nowVmax':'£8.5M'},
      {'id':2002,'name':'Ruel Sotona','date':'2028-07-20','to':'포츠머스','toId':300,'fee':'£4.2M','amount':4.2e6,'loan':False,'free':False,'nowClub':'포츠머스','nowClubId':300,'nowDiv':'EFL 챔피언십','nowPos':'ST C','nowAge':25,'nowApps':3,'nowGoals':0,'nowAssists':0,'nowRating':6.52,'nowVmin':'£1.8M','nowVmax':'£2.6M'},
      {'id':2005,'name':'Jack Simpson','date':'2028-08-30','to':'찰턴','toId':9,'fee':None,'amount':0,'loan':True,'free':False,'nowClub':'찰턴','nowClubId':9,'nowDiv':'EFL 리그 원','nowPos':'D C','nowAge':21,'nowApps':2,'nowGoals':0,'nowAssists':0,'nowRating':6.7},
      {'id':2003,'name':'Marcus Reid','date':'2028-06-30','to':'토트넘','toId':100,'fee':'£18.5M','amount':1.85e7,'loan':False,'free':False,'nowClub':'토트넘','nowClubId':100,'nowDiv':'프리미어 리그','nowPos':'DM','nowAge':26,'nowApps':10,'nowGoals':1,'nowAssists':2,'nowRating':7.12,'nowVmin':'£32M','nowVmax':'£40M'},
      {'id':2004,'name':'Danny Holt','date':'2027-07-01','to':'에버턴','toId':5,'fee':None,'amount':0,'loan':False,'free':True,'nowClub':'에버턴','nowClubId':5,'nowDiv':'프리미어 리그','nowPos':'D RL','nowAge':29,'nowApps':9,'nowGoals':0,'nowAssists':1,'nowRating':6.94,'nowVmin':'£3M','nowVmax':'£4M'},
      {'id':2006,'name':'Ben Carter','date':'2027-01-15','to':'볼턴','toId':None,'fee':'£450K','amount':4.5e5,'loan':False,'free':False,'nowClub':None,'nowApps':None},
    ]
    lm=d.get('lastMatch')
    if lm and lm.get('aMen'): lm['aMen'][10]['name']='Marcus Reid'; lm['aMen'][10]['goals']=1; lm['scorers']='김민수 23, 박지훈 58; Reid 40'
d['version']=int(d.get('version',1))+1
json.dump(d,open(P,'w'),ensure_ascii=False); print('ok',d['version'])
