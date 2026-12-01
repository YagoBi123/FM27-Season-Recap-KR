from load import *; from feat import *; from cur import score
import numpy as np, statistics as st
LINE={'GK':'GK','CB':'D','FB':'D','WB':'D','DM':'M','CM':'M','WM':'M','AM':'M','W':'A','ST':'A'}
# prior weights per full match (knowledge-based, Sofascore/WhoScored-style action values)
P={
 'A':dict(g=0.9,a=0.6,xg=0.3,xa=0.4,sot=0.1,kp=0.08,cc=0.08,dr=0.05,cr=0.05,f3=0.01,pw=0.02,tk=0.05,fa=0.03,lost=-0.02,wood=0.1,cccm=-0.05,win=0.12,err=-0.8,yel=-0.1,red=-1.2),
 'M':dict(g=0.8,a=0.6,xa=0.4,kp=0.07,cc=0.07,dr=0.05,cr=0.05,prg=0.02,f3=0.01,pacc=0.08,tk=0.07,ktk=0.15,it=0.07,pw=0.02,fa=0.03,lost=-0.02,win=0.12,gc=-0.05,err=-0.8,yel=-0.1,red=-1.2),
 'D':dict(g=0.7,a=0.5,xa=0.4,kp=0.05,cr=0.05,prg=0.02,pacc=0.08,tk=0.07,ktk=0.15,it=0.08,pw=0.02,cl=0.04,bl=0.1,ae=0.05,aeL=-0.03,cs=0.4,gc=-0.12,win=0.12,err=-0.9,yel=-0.1,red=-1.2),
 'GK':dict(sv=0.15,held=0.02,cs=0.5,gc=-0.25,pacc=0.04,win=0.1,err=-1.0,red=-1.2,a=0.5)}
CAP=dict(g=4,a=3,xg=2,xa=1.5,sot=6,kp=6,cc=6,dr=8,cr=6,f3=40,pw=20,tk=8,ktk=3,it=8,cl=15,bl=5,ae=10,aeL=10,prg=20,fa=6,lost=30,sv=10,held=10,gc=5,pacc=1.5,wood=2,cccm=4)
def fx(x,grp):
  f=feats(x['p'],x['conc'],x['scored']); out=[]
  for k in P[grp]:
    v=f[k]; c=CAP.get(k)
    if c: v=max(-c,min(v,c))
    out.append(v)
  return out
def fit(S,grp,lam):
  K=list(P[grp]); w0=np.array([P[grp][k] for k in K])
  X=np.array([fx(x,grp) for x in S]); y=np.array([x['p']['rating'] for x in S])
  sd=X.std(0); sd[sd==0]=1
  # minimise |y-c-Xw|^2 + lam*sum(((w-w0)*sd)^2)  (penalty in standardized units)
  Xc=np.hstack([np.ones((len(S),1)),X]); D=np.diag(np.r_[0,lam*sd**2]); w0c=np.r_[0,w0]
  b=np.linalg.solve(Xc.T@Xc+D,Xc.T@y+D@w0c)
  return K,b
def pred(K,b,x,grp): return b[0]+np.dot(b[1:],fx(x,grp))
