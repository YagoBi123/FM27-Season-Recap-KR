# Yagobi Stat 1.6 for FM 27.2: our 1.5.2 presets (27.1) ported onto the real 27.2 original, plus FM 27.2's new
# "90min Adjuster" starting points on the 27.2 block only (delta = stock272 block4 - stock272 block3, per role).
# usage: python3 build272.py <stock271.fmf> <stock272.fmf> <ysp dir with ystat153_*.ysp> <out dir>
import sys,hashlib,os,struct,subprocess; sys.path.insert(0,'/home/user/b'); sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fmf import load,parse_tree,walk,blobs_of,dz,zc,build
from jsbt import dec,enc,get,plain,setint
import port272, mkysp
PR='simatch/player_ratings_data.jsb'
def apply_ysp(st,p):
    ln,n=struct.unpack_from('<ii',p,68);k=76;o=bytearray()
    for i in range(n):
        t=p[k];k+=1
        if t==0: off,l=struct.unpack_from('<ii',p,k);k+=8;o+=st[off:off+l]
        else: l=struct.unpack_from('<i',p,k)[0];k+=4;o+=p[k:k+l];k+=l
    assert len(o)==ln and hashlib.sha256(o).digest()==p[36:68]; return bytes(o)
def adj_fix(path,stock272,out):
    # set block-4 adjuster = ours(block4, copied from 27.1 by role bits) + (stock272 b4 - stock272 b3 of the same role)
    def tree(p):
        b=open(p,'rb').read(); _,_,_,i=load(p); t=parse_tree(i); return b,i,t,blobs_of(b,t)
    _,_,_,sbl=tree(stock272); S=dec(dz(sbl[PR])); SV=get(S,'values')[1]
    ob,oi,ot,obl=tree(path); R=dec(dz(obl[PR])); RV=get(R,'values')[1]
    assert len(SV)==len(RV)==5
    def look(blk):
        m={}
        for e in plain(get(blk,'role_lookup_data')): m[port272.rk(e)]=e['index']
        return m
    L3,L4=look(SV[3]),look(SV[4])
    def adj(blk,ri):
        for c in get(get(blk,'role_data')[1][ri],'coefficients')[1]:
            if plain(get(c,'name'))=='90min Adjuster': return c
    log=[]; done=set()
    for role,r4 in L4.items():
        if r4 in done: continue
        r3=L3.get(role)
        if r3 is None: continue
        d=plain(get(adj(SV[4],r4),'value'))-plain(get(adj(SV[3],r3),'value'))
        done.add(r4)
        if d:
            c=adj(RV[4],r4); v=plain(get(c,'value')); setint(get(c,'value'),int(v+d)); log.append((r4,role,v,v+d))
    new=enc(R); t2=parse_tree(oi); F2=dict(walk(t2)); F2[PR]['rs']=len(new); bl2=dict(obl); bl2[PR]=zc(new,19)
    open(out,'wb').write(build(t2,bl2,2)); return log
def main(s271,s272,yspdir,outdir):
    os.makedirs(outdir,exist_ok=True)
    a=open(s271,'rb').read(); b=open(s272,'rb').read()
    print('stock271',hashlib.sha256(a).hexdigest().upper()); print('stock272',hashlib.sha256(b).hexdigest().upper())
    for k in ['salty','base','generous']:
        mod=os.path.join(outdir,f'ys153_{k}_271.fmf'); open(mod,'wb').write(apply_ysp(a,open(os.path.join(yspdir,f'ystat153_{k}.ysp'),'rb').read()))
        ported=os.path.join(outdir,f'ys153_{k}_272_port.fmf'); port272.main(mod,s272,ported)
        final=os.path.join(outdir,f'ys16_{k}_272.fmf'); log=adj_fix(ported,s272,final)
        if k=='generous': print('adjuster changes (row, role, ours, new):',log)
        fb=open(final,'rb').read(); sha=hashlib.sha256(fb).hexdigest().upper()
        ops,n=mkysp.write(b,fb,os.path.join(outdir,f'YStat-272-{k}.ysp')); assert apply_ysp(b,open(os.path.join(outdir,f'YStat-272-{k}.ysp'),'rb').read())==fb
        print(k,sha,'ysp',n,'bytes')
if __name__=='__main__': main(*sys.argv[1:5])
