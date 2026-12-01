MR_W = {
 'ST': [['g',1.0,4,'골'],['a',0.5,3,'도움'],['xg',0.4,1.5,None],['sot',0.12,5,'x'],['kp',0.1,4,'x'],['dr',0.08,5,'x'],['ae',0.05,6,'x'],['lost',-0.02,20,None]],
 'W': [['g',0.9,4,'x'],['a',0.6,3,'x'],['xg',0.3,1.5,None],['xa',0.5,1.2,None],['kp',0.15,5,'x'],['dr',0.12,6,'x'],['cr',0.1,5,'x'],['sot',0.08,4,'x'],['lost',-0.02,20,None]],
 'AM': [['g',0.85,4,'x'],['a',0.65,3,'x'],['xa',0.6,1.2,'x'],['kp',0.18,6,'x'],['cc',0.1,5,'x'],['dr',0.08,5,'x'],['prg',0.03,12,'x'],['pp',0.2,1.5,'x']],
 'CM': [['g',0.7,3,'x'],['a',0.6,3,'x'],['kp',0.16,6,'x'],['xa',0.5,1.2,'x'],['prg',0.04,14,'x'],['pp',0.35,1.5,'x'],['tk',0.1,6,'x'],['it',0.1,6,'x'],['pw',0.04,12,'x']],
 'WM': [['g',0.8,3,'x'],['a',0.6,3,'x'],['kp',0.15,5,'x'],['cr',0.12,5,'x'],['dr',0.1,5,'x'],['tk',0.07,5,'x'],['pw',0.03,12,'x'],['pp',0.2,1.5,'x']],
 'DM': [['g',0.6,3,'x'],['a',0.5,3,'x'],['tk',0.14,7,'x'],['it',0.14,7,'x'],['pw',0.06,14,'x'],['pp',0.4,1.5,'x'],['prg',0.04,12,'x'],['kp',0.1,4,'x'],['cl',0.04,8,'x'],['cs',0.3,1,'x']],
 'WB': [['g',0.7,3,'x'],['a',0.65,3,'x'],['cr',0.14,5,'x'],['kp',0.14,5,'x'],['dr',0.08,5,'x'],['tk',0.1,6,'x'],['it',0.1,6,'x'],['pw',0.04,12,'x'],['pp',0.2,1.5,'x'],['cs',0.35,1,'x']],
 'FB': [['g',0.7,3,'x'],['a',0.6,3,'x'],['cr',0.1,5,'x'],['kp',0.1,4,'x'],['tk',0.13,7,'x'],['it',0.13,7,'x'],['cl',0.05,8,'x'],['pw',0.04,12,'x'],['pp',0.25,1.5,'x'],['cs',0.45,1,'x']],
 'CB': [['g',0.7,3,'x'],['a',0.5,3,'x'],['tk',0.13,7,'x'],['it',0.14,7,'x'],['cl',0.07,10,'x'],['ae',0.07,8,'x'],['bl',0.12,4,'x'],['pw',0.04,12,'x'],['pp',0.3,1.5,'x'],['cs',0.6,1,'x'],['gc',-0.15,4,None]],
 'GK': [['sv',0.22,10,'x'],['cs',0.8,1,'x'],['pp',0.15,1.5,'x'],['held',0.03,8,None],['gc',-0.2,5,None],['a',0.6,2,'x'],['g',1.5,1,'x']]}
def n(v):
  try: return float(v) if v is not None else 0.0
  except: return 0.0
def stat(p,k,conc):
  x=p.get('x') or {}
  m={'g':'goals','a':'assists','xg':'xg','xa':'xa','sot':'onTarget','kp':'keyPasses','dr':'dribbles','tk':'tackles','it':'interceptions','lost':'lost','sv':'saves'}
  if k in m: return n(p.get(m[k]))
  mx={'cl':'Clearances','ae':'AerialDuelsCompleted','bl':'ShotsBlockedDefending','pw':'PossessionWon','prg':'ProgressivePasses','cr':'CrossesCompleted','cc':'ChancesCreated','held':'SavesHeld'}
  if k in mx: return n(x.get(mx[k]))
  if k=='pp': return max(-1.5,(n(p.get('passesOk'))/n(p.get('passes'))*100-80)/10) if n(p.get('passes'))>=15 else 0
  if k=='cs': return 1 if conc==0 else 0
  if k=='gc': return max(0,conc-1)
def score(p,role,conc,blend=True):
  s=6.0
  for k,w,cap,_ in MR_W[role]:
    v=stat(p,k,conc); s+=w*min(v,cap)
  x=p.get('x') or {}
  s-=0.8*n(x.get('GoalMistakes'))
  if p.get('red'): s-=1
  elif p.get('yellow'): s-=0.1
  raw=s
  r=p.get('rating')
  if blend and r: s=s*0.55+r*0.45
  return max(4,min(10,round(s,1))),raw
