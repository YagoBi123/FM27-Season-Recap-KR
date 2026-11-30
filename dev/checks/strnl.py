# Finds regular (non-verbatim, non-raw) C# string/char literals that contain a raw newline.
import sys, os
def scan(path):
    s=open(path,encoding='utf-8-sig').read(); i=0; n=len(s); bad=[]
    line=lambda k: s.count('\n',0,k)+1
    while i<n:
        c=s[i]
        if s.startswith('//',i): i=s.find('\n',i); i=n if i<0 else i; continue
        if s.startswith('/*',i): j=s.find('*/',i+2); i=n if j<0 else j+2; continue
        if s.startswith('"""',i):  # raw string literal
            j=s.find('"""',i+3); i=n if j<0 else j+3; continue
        if c=='"' or c=="'":
            # look back for @ or $ prefixes
            k=i-1; verb=False
            while k>=0 and s[k] in '@$': 
                if s[k]=='@': verb=True
                k-=1
            j=i+1; start=i
            if verb and c=='"':
                while j<n:
                    if s[j]=='"':
                        if j+1<n and s[j+1]=='"': j+=2; continue
                        break
                    j+=1
                i=j+1; continue
            depth=0
            while j<n:
                ch=s[j]
                if ch=='\\': j+=2; continue
                if ch=='\n': bad.append(line(start)); break
                if ch==c and depth==0: break
                if c=='"' and k>=0 and s[k+1:i].count('$') and ch=='{':
                    if j+1<n and s[j+1]=='{': j+=2; continue
                    depth+=1
                elif ch=='}' and depth>0: depth-=1
                j+=1
            i=j+1; continue
        i+=1
    return bad
tot=0
for root,_,fs in os.walk(sys.argv[1]):
    if '/bin' in root or '/obj' in root: continue
    for f in fs:
        if f.endswith('.cs'):
            b=scan(os.path.join(root,f))
            if b: print(os.path.join(root,f), b[:20]); tot+=len(b)
print('newline-in-string:', tot)
