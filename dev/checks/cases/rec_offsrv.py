# rec_test helper: Yagobi.exe off-view-v1 stand-in (FM off). Serves the live folder + one kept /api/live snapshot, /api/version says offline, other /api 503, /img 404.
# usage: python3 rec_offsrv.py <live dir> <live json> <port>
import http.server, sys, os, json, re
LIVE = sys.argv[1]; DATA = open(sys.argv[2],'rb').read(); PORT=int(sys.argv[3])
class H(http.server.BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def send(self,code,typ,body):
        self.send_response(code); self.send_header('Content-Type',typ); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_POST(self): self.send(503,'application/json',b'{"offline":true}')
    def do_GET(self):
        p=self.path.split('?')[0]
        if p in('/','/index.html'): p='/index.html'
        if p=='/api/version': return self.send(200,'application/json',b'{"version":1,"offline":"2029-04-21"}')
        if p=='/api/live': return self.send(200,'application/json; charset=utf-8',DATA)
        if p.startswith('/api/') or p=='/report': return self.send(503,'application/json',b'{"offline":true}')
        if p.startswith('/img/'): return self.send(404,'text/plain',b'nf')
        f=os.path.join(LIVE,p[1:])
        if not re.match(r'^/[A-Za-z0-9][A-Za-z0-9._/-]{0,80}$',p) or not os.path.isfile(f): return self.send(404,'text/plain',b'nf')
        ext=os.path.splitext(f)[1]; typ={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.png':'image/png','.woff2':'font/woff2'}.get(ext,'application/octet-stream')
        self.send(200,typ,open(f,'rb').read())
http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever()
