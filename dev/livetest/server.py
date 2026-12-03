AI={'edition':True,'pieces':True,'state':'idle','engine':'Claude','ready':True,'error':None,'seconds':0,'t0':None}
import http.server,json,sys,os
PHASE=sys.argv[2] if len(sys.argv)>2 else 'season'
AVAIL=(sys.argv[3]=='new') if len(sys.argv)>3 else True
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        if self.path.startswith('/api/ai'):
            import time
            st=AI.copy()
            if st.get('t0'):
                el=time.time()-st['t0']; st['seconds']=int(el)
                if el>5: st['state']='done'; AI.update(state='done',t0=None)
            if AI.get('asking') and time.time()-AI['ask_t0']>4:
                b=AI['ask_body']
                if b['kind']=='piece':
                    fam=b['id'].split('.')[0]; raw=open('ai_samples/'+fam+'.json',encoding='utf-8').read() if os.path.exists('ai_samples/'+fam+'.json') else '{}'
                    AI.setdefault('answers',{})[AI['asking']]={'kind':'piece','id':b['id'],'title':None,'text':None,'points':[],'at':'2028-10-22','engine':'Claude','data':raw}
                    open('/tmp/last_piece.txt','w').write(b.get('task','')+'\n=====\n'+b.get('text',''))
                    AI['asking']=None
                    st={k:v for k,v in AI.items() if not k.startswith('ask_') and k!='t0'}
                    return self.j(st)
                AI.setdefault('answers',{})[AI['asking']]={'kind':b['kind'],'id':b['id'],'title':{'diary':'첫 승리의 밤, 그리고 다음 계단','note':'센터백은 22~26세, 빠른 발이 우선','scout':'에버턴전 플랜: 측면 뒷공간을 노려라'}[b['kind']],'text':'첫 문단입니다. 요청 자료 '+str(len(b['text']))+'자를 받았어요.\n\n두 번째 문단입니다.','points':['포인트 하나','포인트 둘','포인트 셋'],'at':'2028-10-27','engine':'Claude'}
                AI['asking']=None
            st={k:v for k,v in AI.items() if not k.startswith('ask_') and k!='t0'}
            if st.get('asking'): st['askSeconds']=int(time.time()-AI['ask_t0'])
            return self.j(st)
        p=self.path.split('?')[0]
        if p=='/api/version': return self.j({'version':json.load(open('live.json'))['version'],'report':True})
        if p=='/api/live':
            d=json.load(open('live.json')); d['phase']=PHASE; d['seasonComplete']=PHASE=='review'; return self.j(d)
        if p=='/api/update': return self.j({'edition':'AI판','checkedAt':'2026-11-29T09:20:00Z','checking':False,'current':'4.11.0','latest':'4.11.0' if AVAIL else '4.11.0','available':AVAIL,'notes':'## v4.6\n- **MOTTA Live**: 실시간 대시보드\n- 원클릭 업데이트\n- 버그 수정','size':5200000,'state':'idle','progress':0})
        if p.startswith('/img/club/') or p.startswith('/img/crest'): return self.raw(open('mock_logo.png','rb').read(),'image/png')
        if p.startswith('/img/face/') and __import__('os').path.exists('/tmp/noface'): return self.send_error(404)
        if p.startswith('/img/face/'): return self.raw(open('mock_face.png','rb').read(),'image/png')
        if p.startswith('/img/comp/'): return self.raw(open('mock_cup.png','rb').read(),'image/png')
        if p=='/report': return self.raw(open('/home/claude/work/livetest/preview_now.html','rb').read(),'text/html; charset=utf-8')
        if p=='/img/crest' or p.startswith('/img/'): return self.send_error(404)
        if p=='/': self.path='/index.html'
        return super().do_GET()
    def do_POST(self):
        if self.path in ('/api/diag/feedback','/api/diag/feedback/open'):   # fb-v1
            n=int(self.headers.get('Content-Length') or 0); body=self.rfile.read(n).decode('utf-8')
            open('/tmp/diag_feedback.txt','a').write(body+'\n---\n')
            import json as _j
            try: shot=bool(_j.loads(body).get('shot'))
            except Exception: shot=False
            return self.j({'ok':True,'name':'야고비_피드백_1204_0412_버그.zip','shot':shot,'folder':'C:\\...\\BepInEx\\SeasonRecap-logs\\feedback'} if self.path.endswith('feedback') else {'ok':True})
        if self.path in ('/api/log','/api/diag/bundle'):
            n=int(self.headers.get('Content-Length') or 0); body=self.rfile.read(n).decode('utf-8')
            open('/tmp/diag_'+self.path.split('/')[-1]+'.txt','a').write(body+'\n---\n')
            return self.j({'ok':True,'name':'야고비_오류보고_1130_0230.zip','folder':'%USERPROFILE%\\Desktop'} if 'bundle' in self.path else {'ok':True})
        if self.path.startswith('/api/ai/ask'):
            import time
            n=int(self.headers.get('Content-Length') or 0); body=json.loads(self.rfile.read(n).decode('utf-8'))
            AI['asking']=body['kind']+':'+body['id']; AI['ask_t0']=time.time(); AI['ask_body']=body
            st={k:v for k,v in AI.items() if not k.startswith('ask_') and k!='t0'}; st['askSeconds']=0; return self.j(st)
        if self.path.startswith('/api/ai/write'):
            import time
            AI.update(state='running',t0=time.time()); st=AI.copy(); st.pop('t0',None); return self.j(st)
        p=self.path.split('?')[0]
        if p=='/api/update/check': return self.j({'edition':'AI판','checkedAt':'2026-11-29T09:28:00Z','checking':True,'current':'4.11.0','latest':'4.11.0','available':False,'state':'idle'})
        return self.j({'ok':True})
    def j(self,o): self.raw(json.dumps(o,ensure_ascii=False).encode(),'application/json')
    def raw(self,b,t):
        self.send_response(200); self.send_header('Content-Type',t); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
