from cur import n
FEATS=['g','a','xg','xa','sot','shots','kp','cc','dr','tk','ktk','it','pw','cl','ae','aeL','bl','prg','f3','cr','crA','pacc','pvol','lost','fouls','fa','sv','held','sf','gc','cs','win','gd','yel','red','err','wood','cccm']
def feats(p,conc,scored):
  x=p.get('x') or {}; g=lambda k: n(x.get(k))
  pas=n(p.get('passes')); ok=n(p.get('passesOk'))
  return dict(g=n(p.get('goals')),a=n(p.get('assists')),xg=n(p.get('xg')),xa=n(p.get('xa')),sot=n(p.get('onTarget')),shots=n(p.get('shots')),
    kp=n(p.get('keyPasses')),cc=g('ChancesCreated'),dr=n(p.get('dribbles')),tk=n(p.get('tackles')),ktk=g('KeyTackles'),it=n(p.get('interceptions')),
    pw=g('PossessionWon'),cl=g('Clearances'),ae=g('AerialDuelsCompleted'),aeL=g('AerialDuelsAttempted')-g('AerialDuelsCompleted'),bl=g('ShotsBlockedDefending'),
    prg=g('ProgressivePasses'),f3=g('OpenPlayFinalThirdPasses'),cr=g('CrossesCompleted'),crA=g('CrossAttempts'),
    pacc=((ok/pas)-0.8)*10 if pas>=10 else 0, pvol=pas, lost=n(p.get('lost')),fouls=n(p.get('fouls')),fa=g('FoulsAgainst'),
    sv=n(p.get('saves')),held=g('SavesHeld'),sf=g('ShotsFaced'),gc=conc,cs=1.0 if conc==0 else 0.0,win=(scored>conc)-(scored<conc),gd=max(-3,min(3,scored-conc)),
    yel=1.0 if p.get('yellow') and not p.get('red') else 0, red=1.0 if p.get('red') else 0, err=g('GoalMistakes'), wood=g('ShotHitWoodwork'), cccm=g('ClearCutChances'))
