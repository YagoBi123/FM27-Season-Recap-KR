import json
M=json.load(open('/tmp/claude-0/matches.json'))
BITS=[(1,'GK'),(2,'SW'),(4,'RB'),(8,'LB'),(16,'CB'),(32,'RWB'),(64,'LWB'),(128,'CDM'),(256,'RM'),(512,'LM'),(1024,'CM'),(2048,'RW'),(4096,'LW'),(8192,'CAM'),(16384,'ST')]
ROLE={'GK':'GK','SW':'CB','CB':'CB','LB':'FB','RB':'FB','LWB':'WB','RWB':'WB','CDM':'DM','CM':'CM','LM':'WM','RM':'WM','CAM':'AM','LW':'W','RW':'W','ST':'ST'}
def bitpos(p):
  n=(p.get('x') or {}).get('Position') or 0
  n=int(n)%32768
  for b,nm in BITS:
    if n&b: return nm
  return ''
def rows():
  out=[]
  for k,v in M.items():
    for mi,r in enumerate(v['list']):
      mid=k[:20]+str(mi)
      for side in ('hMen','aMen'):
        home=side=='hMen'
        conc=int(r['as'] if home else r['hs']); scored=int(r['hs'] if home else r['as'])
        for p in r.get(side) or []:
          pos=bitpos(p)
          out.append(dict(p=p,role=ROLE.get(pos),pos=pos,conc=conc,scored=scored,mid=mid,home=home,potm=r.get('potm')==p['name']))
  return out
