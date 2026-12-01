from fit import *
import numpy as np
def mins_of(p):
  x=p.get('x') or {}; mt=x.get('MatchTime')
  if p.get('off') is not None: return max(1,min(90,p['off']))
  if p.get('on') is not None: return max(1,90-p['on'])
  if mt is None: return 90
  return max(1,min(90,mt)) if x.get('Position') else max(1,90-mt)
TEAM={'cs','gc','win'}
def stat_part(x,W):
  grp=LINE[x['role']]; K,b=W[grp]; v=fx(x,grp); sh=min(1,mins_of(x['p'])/90)
  s=b[0]
  for k,w,val in zip(K,b[1:],v): s+=w*val*(sh if k in TEAM else 1)
  return s
def fitW(R,lam=30):
  W={}
  for grp in P:
    S=[x for x in R if LINE[x['role']]==grp]; W[grp]=fit(S,grp,lam)
  return W
