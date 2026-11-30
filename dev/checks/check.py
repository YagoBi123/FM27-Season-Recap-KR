import sys,re,glob,os
root=sys.argv[1]
bad=0
for f in glob.glob(root+'/src/**/*.cs',recursive=True):
    if '/obj/' in f or '/bin/' in f: continue
    t=open(f,encoding='utf-8-sig').read()
    t=re.sub(r'@"(?:[^"]|"")*"','""',t)
    t=re.sub(r'\$"(?:\\.|[^"\\\n])*"','""',t)
    t=re.sub(r'"(?:\\.|[^"\\\n])*"','""',t)
    t=re.sub(r"'(?:\\.|[^'\\])'","''",t)
    t=re.sub(r'//[^\n]*','',t); t=re.sub(r'/\*.*?\*/','',t,flags=re.S)
    d=(t.count('{')-t.count('}'),t.count('(')-t.count(')'),t.count('[')-t.count(']'))
    if d!=(0,0,0): print('BRACE',f,d); bad+=1
keys={}
for l in ('en','ko','tr'):
    keys[l]=set(x.split(' =')[0] for x in open(f'{root}/lang/{l}.txt',encoding='utf-8') if ' =' in x and not x.startswith('#'))
an=open(root+'/src/SeasonReview.Core/ReportBuilder.Analysis.cs',encoding='utf-8').read()
cat=re.findall(r'\("(\w+)", "(\w+)"\)',an[an.index('BadgeCatalog ='):an.index('private static string CategoryOf')])
ids=[i for i,_ in cat]
print('catalog',len(ids),'dups',[i for i in set(ids) if ids.count(i)>1])
for i in ids:
    for suf in ('','.text','.how'):
        for l in ('en','ko','tr'):
            if 'badge.'+i+suf not in keys[l]: print('MISSING',l,'badge.'+i+suf); bad+=1
ins=re.findall(r'"(\w+)"',an[an.index('InSeasonBadges ='):an.index('};',an.index('InSeasonBadges ='))])
print('inseason not in catalog',[i for i in ins if i not in ids][:10])
steps=re.findall(r'\["(\w+)"\] = new double',an)
for s in steps:
    for l in ('en','ko','tr'):
        if 'badge.'+s+'.unit' not in keys[l] and s in ('midweekwins',): print('NOUNIT',l,s)
new='triple7 numbergod rainfall midweekwins autumn spring yearend firstofmonth coldblood weekthree revival'.split()
for i in new:
    if not os.path.exists(f'{root}/assets/badge-{i}.png'): print('NOICON',i); bad+=1
    if i not in ids: print('NOTCAT',i)
# all keys used in Fun builder present
fun=open(root+'/src/SeasonReview.Core/ReportBuilder.Fun.cs',encoding='utf-8').read()
for k in set(re.findall(r'_s\.(?:Get|Format)\("([\w.]+)"',fun)):
    for l in ('en','ko','tr'):
        if k not in keys[l]: print('KEY',l,k); bad+=1
print('parity', len(keys['en']^keys['ko']), 'bad',bad)
