# Yagobi Stat patch (.ysp): rebuild a mod simatch.fmf from the user's own stock file plus our small changes.
# Format (little endian): "YSP1", srcSha[32], dstSha[32], u32 dstLen, u32 nOps, ops: 0 u32 off u32 len (copy from stock) | 1 u32 len bytes (literal)
import hashlib,struct,sys
def ops_for(a,b,blk=4096):
    ops=[];i=0;n=len(b)
    idx={}
    for o in range(0,len(a)-blk+1,256): idx.setdefault(a[o:o+64],o)
    lit=bytearray()
    while i<n:
        key=b[i:i+64]; o=idx.get(key) if len(key)==64 else None
        if o is not None and a[o:o+blk]==b[i:i+blk]:
            L=blk
            while i+L<n and o+L<len(a) and a[o+L]==b[i+L]: L+=1
            # extend backwards into pending literal
            while lit and o>0 and a[o-1]==lit[-1]: lit.pop(); o-=1; i-=1; L+=1
            if lit: ops.append((1,bytes(lit))); lit=bytearray()
            ops.append((0,o,L)); i+=L
        else:
            lit.append(b[i]); i+=1
    if lit: ops.append((1,bytes(lit)))
    return ops
def write(a,b,path):
    ops=ops_for(a,b)
    out=bytearray(b'YSP1'+hashlib.sha256(a).digest()+hashlib.sha256(b).digest()+struct.pack('<II',len(b),len(ops)))
    for op in ops:
        if op[0]==0: out+=struct.pack('<BII',0,op[1],op[2])
        else: out+=struct.pack('<BI',1,len(op[1]))+op[1]
    open(path,'wb').write(out); return ops,len(out)
def apply(a,p):
    assert p[:4]==b'YSP1'; src=p[4:36]; dst=p[36:68]; L,n=struct.unpack('<II',p[68:76]); k=76; o=bytearray()
    assert hashlib.sha256(a).digest()==src
    for _ in range(n):
        t=p[k]; k+=1
        if t==0: off,ln=struct.unpack('<II',p[k:k+8]); k+=8; o+=a[off:off+ln]
        else: (ln,)=struct.unpack('<I',p[k:k+4]); k+=4; o+=p[k:k+ln]; k+=ln
    assert len(o)==L and hashlib.sha256(o).digest()==dst; return bytes(o)
if __name__=='__main__':
    a=open('stock.fmf','rb').read()
    for nm in ['salty','base','generous']:
        b=open(f'ystat14_{nm}.fmf','rb').read(); ops,sz=write(a,b,f'ystat14_{nm}.ysp')
        apply(a,open(f'ystat14_{nm}.ysp','rb').read())
        print(nm,'ops',len(ops),'patch bytes',sz,'lits',sum(len(o[1]) for o in ops if o[0]==1))
