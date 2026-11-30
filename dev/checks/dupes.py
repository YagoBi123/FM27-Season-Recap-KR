# Finds duplicate type declarations and duplicate members (same name + same parameter types) across partial classes.
import re,glob,sys,collections
root=sys.argv[1]
files=[f for f in glob.glob(root+'/src/**/*.cs',recursive=True) if '/obj/' not in f and '/bin/' not in f]
types=collections.Counter(); members=collections.defaultdict(list)
for f in files:
    t=open(f,encoding='utf-8-sig').read()
    t=re.sub(r'@"(?:[^"]|"")*"','""',t); t=re.sub(r'"(?:\\.|[^"\\\n])*"','""',t); t=re.sub(r'//[^\n]*','',t)
    proj=f.split('/src/')[1].split('/')[0]
    for m in re.finditer(r'^\s{4}(?:internal|public)\s+(?:static\s+|sealed\s+|abstract\s+)*(?:partial\s+)?(class|record|struct|enum)\s+(\w+)',t,re.M):
        partial='partial' in m.group(0)
        if not partial: types[(proj,m.group(2))]+=1
    # members: 8-space indent method declarations inside a class
    cls=None
    for line in t.split('\n'):
        mc=re.match(r'^\s{4}\S.*\b(?:class|record|struct)\s+(\w+)',line)
        if mc: cls=mc.group(1); continue
        mm=re.match(r'^\s{8}(?:private|public|internal|protected)\s+(?:static\s+|override\s+|readonly\s+)*[\w<>\[\]\(\),\.\? ]+?\s+(\w+)\s*\(([^)]*)\)',line)
        if mm and cls:
            params=tuple(re.sub(r'\s+\w+(\s*=.*)?$','',p.strip()) for p in mm.group(2).split(',') if p.strip())
            members[(proj,cls,mm.group(1),params)].append(f.split('/')[-1])
bad=0
for k,c in types.items():
    if c>1: print('DUP TYPE',k,c); bad+=1
for k,v in members.items():
    if len(v)>1: print('DUP MEMBER',k[1]+'.'+k[2],k[3],v); bad+=1
print('dupes:',bad)
