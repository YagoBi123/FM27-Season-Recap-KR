# Checks that every {placeholder} in a string is given by the code that formats it.
import re,glob,sys
root=sys.argv[1]
lang={}
for l in ('ko','en','tr'):
    lang[l]=dict(x.rstrip('\n').split(' = ',1) for x in open(f'{root}/lang/{l}.txt',encoding='utf-8') if ' = ' in x and not x.startswith('#'))
def call_args(src,start):
    depth=0; i=start
    while i<len(src):
        c=src[i]
        if c=='"':
            j=i+1
            while src[j]!='"' or src[j-1]=='\\': j+=1
            i=j+1; continue
        if c=='(': depth+=1
        elif c==')':
            depth-=1
            if depth==0: return src[start:i+1]
        i+=1
    return ''
problems=0
checked=[0]
def check(key,given,where):
    global problems
    checked[0]+=1
    for l in ('ko','en','tr'):
        if key not in lang[l]: continue
        need=set(re.findall(r'\{(\w+)\}',lang[l][key]))
        miss=need-given
        if miss: print(f'{where}: {l} {key} needs {sorted(miss)} given {sorted(given)}'); problems+=1
for f in glob.glob(root+'/src/**/*.cs',recursive=True):
    src=open(f,encoding='utf-8-sig').read(); name=f.split('/')[-1]
    for m in re.finditer(r'\.Format\(\s*"([\w.]+)"',src):
        args=call_args(src,m.start()+len('.Format'))
        given=set(re.findall(r'\(\s*"(\w+)"\s*,',args))
        check(m.group(1),given,name)
    # badge helpers: Add("id", tier, args...) / add("id", ...) / Tiers("id", value, steps, args)
    for m in re.finditer(r'\b(Add|add|Tiers|tiers)\(\s*"(\w+)"\s*,',src):
        key='badge.'+m.group(2)+'.text'
        if key not in lang['ko']: continue
        args=call_args(src,m.start()+len(m.group(1)))
        given=set(re.findall(r'\(\s*"(\w+)"\s*,',args))
        check(key,given,name+' badge')
    for m in re.finditer(r'\bSlide\(\s*"(\w+)"',src):
        args=call_args(src,m.start()+len('Slide'))
        given=set(re.findall(r'\(\s*"(\w+)"\s*,',args))
        for part in ('title','sub'): check(f'wrap.{m.group(1)}.{part}',given,name+' slide')
        if 'Slide(_d.SeasonComplete' in src[m.start():m.start()+40]: pass
    for m in re.finditer(r'\bShow\(\s*"(\w+)"',src):
        args=call_args(src,m.start()+len('Show'))
        given=set(re.findall(r'\(\s*"(\w+)"\s*,',args))
        check(f'museum.{m.group(1)}.caption',given,name+' museum')
print('placeholder checks:',checked[0],'problems:',problems)
