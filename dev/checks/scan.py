import re,glob,sys,collections
root=sys.argv[1]
for l in ('en','ko','tr'):
    ks=[x.split(' =')[0] for x in open(f'{root}/lang/{l}.txt',encoding='utf-8') if ' =' in x and not x.startswith('#')]
    d=[k for k,c in collections.Counter(ks).items() if c>1]
    if d: print('DUPKEY',l,d[:10])
keys=set(x.split(' =')[0] for x in open(f'{root}/lang/ko.txt',encoding='utf-8') if ' =' in x)
miss=set()
for f in glob.glob(root+'/src/**/*.cs',recursive=True):
    t=open(f,encoding='utf-8-sig').read()
    for k in re.findall(r'(?:_s|strings|s|Strings|_strings)\.(?:Get|Format|Has)\("([\w.]+)"',t):
        if k not in keys and not k.endswith("."): miss.add((f.split('/')[-1],k))
print(sorted(miss)[:40])
