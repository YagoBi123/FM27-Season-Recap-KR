# v5.15.0 patch-note screenshots with every person name swapped for a made-up one.
import json, re, itertools, subprocess
from playwright.sync_api import sync_playwright
base=json.load(open('/tmp/live_keep.json'))
FIRST=['Alfie','Ben','Cody','Danny','Eli','Finn','Gus','Harry','Isaac','Jack','Kian','Leo','Milo','Nate','Ollie','Rhys','Sam','Toby','Will','Zac','Ari','Bo','Cal','Dex']
LAST=['Ashdown','Brannock','Corlett','Dunmore','Elsby','Fennick','Garside','Haskett','Iredale','Jessop','Kearsley','Lathom','Marlow','Norcott','Oakden','Pellow','Quarby','Rendle','Selwood','Tamsett','Upcott','Varley','Wetherall','Yeadon','Ambler','Bexley','Cardew','Dorling','Edgley','Fairhurst','Gillam','Hebden','Ingram','Jolley','Kitson','Lockett','Mosedale','Nuttall','Orrell','Pickles','Rawcliffe','Shorrock','Thwaite','Unwin','Vickers','Wolstenholme','Yarwood','Allsop','Birtles','Cawthorne','Daintith','Eckersley','Fogg','Grundy','Hargreaves','Isherwood','Jowett','Kenworthy','Leadbetter','Mellor','Nightingale','Ormerod','Platt','Ramsbottom','Sutcliffe','Tattersall','Uttley','Whitworth']
PAT=re.compile(r"^[A-Z][A-Za-z'À-ſ\-]+(?: (?:van |de |da |El |Al )?[A-Z][A-Za-z'À-ſ\-]+)+$")
names=set()
KEYS={'name','player','scorer','assist','pid','who','captain','top','mvp','by','p','n','star','motm','manager'}
def walk(x,k=None):
    if isinstance(x,dict):
        for kk,v in x.items(): walk(v,kk)
    elif isinstance(x,list):
        for v in x: walk(v,k)
    elif isinstance(x,str) and PAT.match(x.strip()) and len(x)<40:
        if k in KEYS or k is None or 'name' in str(k).lower() or 'player' in str(k).lower(): names.add(x.strip())
walk(base)
clubs=set()
def walkc(x,k=None):
    if isinstance(x,dict):
        for kk,v in x.items():
            if kk in ('club','team','opp','home','away','from','to','clubName') and isinstance(v,str): clubs.add(v)
            walkc(v,kk)
    elif isinstance(x,list):
        for v in x: walkc(v,k)
walkc(base); names-=clubs
extra=['Jadon Sancho','Max Sinclair','Josh Keeley','Rob Happe','Kobbie Mainoo','Tyler Perkins','Dane Scarlett','Noah Pike']
names|=set(extra)
combos=[f+' '+l for l,f in zip(LAST*3, itertools.cycle(FIRST))]
full={}; lastmap={}
for i,n in enumerate(sorted(names, key=len, reverse=True)):
    fk=FIRST[i%len(FIRST)]+' '+LAST[i%len(LAST)] if i<len(LAST) else FIRST[i%len(FIRST)]+' '+LAST[(i*7)%len(LAST)]
    full[n]=fk; lastmap.setdefault(n.split(' ')[-1], fk.split(' ')[-1])
def scrub(s):
    for n in sorted(full,key=len,reverse=True): s=s.replace(n,full[n])
    for l in sorted(lastmap,key=len,reverse=True):
        if len(l)>=4 and l not in ' '.join(clubs): s=re.sub(r'(?<![A-Za-z])'+re.escape(l)+r'(?![a-z])', lastmap[l], s)
    return s
print(len(names),'names')
def S(d): return json.loads(scrub(json.dumps(d,ensure_ascii=False)))
if __name__=='__main__':
    import sys
    json.dump({'full':full,'last':lastmap},open('/tmp/claude-0/pn/map.json','w'),ensure_ascii=False,indent=0)
