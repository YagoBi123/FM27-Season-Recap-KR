# 야고비 perf gate mock server (FM 없이). Based on the fan-chat harness srv3.py.
# usage: python3 srv.py <port> <live folder> <run dir>
#   run dir/ctl.json  {"mode":"live"|"idle"|"done", "t0":epoch, "speed":sec per game minute, "start":minute}
#   run dir/applog.txt  POST /api/log lines (the gate reads errors from here)
import urllib.request
import zlib
import http.server, json, sys, os, time
HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]); LIVE = os.path.abspath(sys.argv[2]); RUN = os.path.abspath(sys.argv[3])
BASE = json.load(open(os.environ.get('MOCK_LIVE') or os.path.join(HERE, '..', '..', 'livetest', 'live_v52.json'), encoding='utf-8'))   # MOCK_LIVE: another live.json (migration test)
BASE.setdefault('liveMatch', {})
def solid_png(rgb, n=16):   # a plain one-colour crest, /img/club/c-RRGGBB (opp-col-v1 tests)
    import struct
    raw = b''.join(b'\x00' + bytes(rgb) * n for _ in range(n)); ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', n, n, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw)) + ch(b'IEND', b'')
# Opt-in case runner. Only an ephemeral listener may use its synthetic art.
CASE = os.environ.get('YAGOBI_CASE_NONCE') if PORT == 0 else None
IMG = {k: (solid_png((66, 110, 168)) if CASE else open(os.path.join(HERE, 'mock_%s.png' % k), 'rb').read()) for k in ('logo', 'face', 'cup')}
CTL = os.path.join(RUN, 'ctl.json'); T0 = time.time(); IDLE_VER = int(T0)
def ctl():
    try: return json.load(open(CTL))
    except Exception: return {}
sq = [p['name'] for p in BASE['squad']][:16]
BASE_SQ = [p['name'] for p in BASE['squad']]
opp = ['아론 밀러', '제이크 포터', '루카 벨', '샘 오코너', '토비 리드', '니코 반스', '에단 콜', '올리 그랜트', '맥스 하틀리', '칼럼 브룩스', '딜런 스톤']
def clock(c):
    t = (time.time() - c.get('t0', T0)) / c.get('speed', 1.0) + c.get('start', 0)
    if t < 45: return t, False
    if t < 57: return 45, True          # half-time: 12 "minutes" of wall time
    return min(t - 12, 93), False
def match(c):
    t, ht = clock(c); mn = int(t)
    aw = False   # ctl 'away' (we play away): main's swap block at the end of match() turns the sides (one swap only)
    if c.get('ev') is not None:   # cases: [[minute, 'us'|'them', scorer]] → the final score the case wants
        ev = [(e[0], ('h' if (e[1] == 'us') != aw else 'a'), 'goal', e[2] if len(e) > 2 else (sq[9] if e[1] == 'us' else opp[9]), None) for e in c['ev']]
    else:
        ev = [(12, 'h', 'goal', sq[9], sq[7]), (31, 'a', 'goal', opp[9], None), (71, 'h', 'goal', sq[10], sq[9])]
    usS = 'a' if aw else 'h'
    hs = sum(1 for e in ev if e[0] <= mn and e[1] == 'h'); as_ = sum(1 for e in ev if e[0] <= mn and e[1] == 'a')
    men = []
    for i, n in enumerate(sq):
        r = 6.6 + ((i * 7) % 10) / 10
        if i == 9 and mn >= 12: r = 8.1
        if i == 4 and mn >= 50: r = 5.8
        p = {'name': n, 'rating': round(r, 1) if mn >= 3 else None, 'goals': sum(1 for e in ev if e[0] <= mn and e[3] == n and e[1] == usS),
             'assists': sum(1 for e in ev if e[0] <= mn and e[4] == n), 'cond': 90 - mn // 3}
        if i == 6 and mn >= 38: p['yellow'] = True
        if c.get('more') and mn >= 3: p.update(shots=(i * 3 + mn // 20) % 4 if i > 4 else 0, passes=20 + (i * 7 + mn) % 30, passesOk=16 + (i * 5 + mn) % 22, keyPasses=(i + mn // 30) % 3, tackles=(i * 2 + mn // 15) % 5, saves=(mn // 25) if i == 0 else 0)
        if c.get('subs'):   # ctl 'subs' (mtc-rep-v1): 10 off at 62 for 11; 11 off at 78 for 12 (a sub taken off); 3 off at 70 for 13
            if i == 10 and mn >= 62: p['off'] = 62
            if i == 11 and mn >= 78: p['off'] = 78
            if i == 3 and mn >= 70: p['off'] = 70
            if (i == 12 and mn < 78) or (i == 13 and mn < 70) or i > 13: continue
            if i == 12: p['on'] = 78
            if i == 13: p['on'] = 70
        if i >= 11 and not (i == 11 and mn >= 62) and not (c.get('subs') and i in (12, 13)): continue
        if i == 11: p['on'] = 62
        men.append(p)
    them = [{'name': n, 'rating': 6.8, 'goals': sum(1 for e in ev if e[0] <= mn and e[3] == n and e[1] != usS), 'yellow': (n == opp[3] and mn >= 23), 'red': (n == opp[5] and mn >= 84)} for n in opp]
    xg = 0.08 * mn / 10 + (0.45 if mn >= 12 else 0) + (0.35 if mn >= 40 else 0) + (0.5 if mn >= 71 else 0)
    oxg = 0.05 * mn / 10 + (0.38 if mn >= 31 else 0) + (0.4 if mn >= 66 else 0)
    if c.get('flip'): xg, oxg = xg * 0.4, oxg * 2.2   # ctl 'flip': the other side dominates (half-time advice checks)
    oname = c.get('opp', '밀월')
    r = {'home': oname if aw else BASE['club'], 'away': BASE['club'] if aw else oname, 'hs': str(hs), 'as': str(as_), 'time': '%d:%02d' % (mn, int((t % 1) * 60)), 'comp': c.get('comp', '프리미어 리그'),
            'date': c.get('date', '2027-10-20'), 'live': True, 'done': mn >= 93 or bool(c.get('fakedone')), 'mineHome': not aw,   # fakedone: FM's stale HasResult at kick-off (done-gate-v1)
            'overview': 'True' if ht else 'False', 'playing': 'False' if (ht or c.get('stop')) else 'True', 'highlight': 'True',
            'hStats': {'ExpectedGoals': round(xg, 2), 'TotalShots': (mn // 9 if c.get('flip') else mn // 6), 'TotalPossession': (38 if c.get('flip') else 57)}, 'aStats': {'ExpectedGoals': round(oxg, 2), 'TotalShots': (mn // 3 if c.get('flip') else mn // 9), 'TotalPossession': (62 if c.get('flip') else 43)},
            'hMen': them if aw else men, 'aMen': men if aw else them, 'hInc': [{'type': '1', 'time': str(e[0]), 'p': e[3], 'p2': e[4]} for e in ev if e[0] <= mn and e[1] == 'h'],
            'aInc': [{'type': '1', 'time': str(e[0]), 'p': e[3]} for e in ev if e[0] <= mn and e[1] == 'a']}
    if aw: r['hStats'], r['aStats'] = r['aStats'], r['hStats']
    if CASE and c.get('comp'): r['comp'] = c['comp']
    if CASE and c.get('run'): r['gcRun'] = c['run']
    if CASE and mn >= 93 and c.get('whistle'): r['period'] = 'FullTime'
    if c.get('period'): r['period'] = c['period']   # pp-sub tests: FM's period text (FirstHalf · SecondHalf · HalfTime …)
    if c.get('bench'):   # ctl 'bench' (desk8-v1 ⑥): FM's bench list during play — men 11+ of the squad, fresh legs
        r['hBench'] = [{'name': n, 'cond': 97 - i * 3} for i, n in enumerate(BASE_SQ[11:18]) if not any(p['name'] == n for p in men)]
    if c.get('more'):   # ctl 'more': the rest of FM's team stats (경기 기록 rows) for screen captures
        r['hStats'].update({'PassCompletionPercentage': 84, 'ChancesCreated': mn // 9, 'Corners': mn // 14, 'FoulsMade': mn // 11, 'Offsides': 1, 'TackleCompleted': mn // 5})
        r['aStats'].update({'PassCompletionPercentage': 78, 'ChancesCreated': mn // 13, 'Corners': mn // 20, 'FoulsMade': mn // 8, 'Offsides': 2, 'TackleCompleted': mn // 4})
    if c.get('logos'): r['homeLogo'], r['awayLogo'] = c['logos']   # ctl 'logos': [home id, away id], e.g. 'c-da291c' = a plain red crest
    if c.get('menfile'):   # ctl 'menfile': our men exactly as FM sent them (a saved /api/live), e.g. x.Position bitmasks and no pos text
        r['hMen'] = json.load(open(c['menfile'], encoding='utf-8'))
    if c.get('away'):   # ctl 'away': we are the away side (mineHome False), so the away-side paths get exercised
        r.update(home=r['away'], away=r['home'], hs=r['as'], **{'as': r['hs']}, mineHome=False, hStats=r['aStats'], aStats=r['hStats'], hMen=r['aMen'], aMen=r['hMen'], hInc=r['aInc'], aInc=r['hInc'])
        for k in ('hBench',):
            if k in r: r['aBench'] = r.pop(k)
    return r
def merge(a, b):   # cases harness: ctl 'dpatch'/'lpatch'/'mpatch' deep-merge into the data (lists and None replace; '__del__' removes a key)
    for k, v in b.items():
        if v == '__del__': a.pop(k, None)
        elif isinstance(v, dict) and isinstance(a.get(k), dict): merge(a[k], v)
        else: a[k] = v
    return a
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=LIVE, **k)
    def log_message(self, *a): pass
    def ver(self, c): return IDLE_VER + sum(map(ord, c.get('career', ''))) + 7 * len(c.get('season', '')) + sum(map(ord, c.get('season', ''))) + sum(map(ord, c.get('club', ''))) + int(c.get('bump', 0)) if c.get('mode', 'live') != 'live' else int(time.time() * 2)
    def fv(self, c): return zlib.crc32(json.dumps({k: v for k, v in c.items() if k not in ('t0', 'speed', 'start')}, sort_keys=True).encode())   # live-part-v1: moves with everything but the match clock
    def office(self, c, body):
        try: return self.j(json.loads(urllib.request.urlopen(urllib.request.Request(c['office'] + '/control', data=None if body is None else body.encode()), timeout=5).read()))
        except Exception: return self.send_error(502)
    def do_GET(self):
        p = self.path.split('?')[0]; c = ctl()
        # Opt-in loopback contract for the old and new main-window producers.
        if p == '/api/infm' and c.get('infmWord') in ('board', 'info'):
            return self.j(dict(on=True, words=[c['infmWord'], 'cap']))
        if CASE and p.startswith('/pt-') and p.endswith('.webp') and not os.path.isfile(os.path.join(LIVE, p[1:])):
            return self.raw(IMG['logo'], 'image/png')  # art is omitted from the source bundle
        if CASE and p == '/__case': return self.j({'nonce': CASE, 'pid': os.getpid()})
        if p == '/api/version':
            v = {'version': self.ver(c), 'report': True, 'fv': self.fv(c)}
            if 'flags' in c: v['flags'] = dict({'n': int(time.time() * 5), 'p': 1, 'o': 0}, **c['flags'])   # pp-sub-v1 tests: FM's fast flags (p 0 = paused while 'playing' still says True)
            return self.j(v)
        if p == '/api/live':
            d = json.loads(json.dumps(BASE)); d['version'] = self.ver(c); d['phase'] = 'season'; d['gameDate'] = c.get('date', '2027-10-20'); d['formation'] = c.get('formation', '4-2-3-1')
            if c.get('career'): d['career'] = c['career']   # park-v1 tests: FM loads another save
            if c.get('season'): d['season'] = c['season']
            if c.get('club'): d['club'] = c['club']   # migration test: a new career of another club
            if c.get('gdate'): d['gameDate'] = c['gdate']
            if c.get('patch'): d.update(c['patch'])   # wf-case test: market / squad of a case
            m = c.get('mode', 'live')
            d['liveMatch']['match'] = c.get('match') or (match(c) if m in ('live', 'done') else {'live': False})   # ctl 'match': the match exactly as given (ft_full_test: over, but FM's date a day behind)
            if c.get('hist') is not None:   # cases: FM's recent results = what this career really played (newest first), then the old ones
                d['recent'] = [{'date': x['date'], 'comp': x.get('comp', '프리미어 리그'), 'opp': x['opp'], 'home': not x.get('away'), 'league': x.get('comp', '프리미어 리그') == '프리미어 리그',
                                'res': 'W' if x['gf'] > x['ga'] else 'L' if x['gf'] < x['ga'] else 'D', 'gf': x['gf'], 'ga': x['ga'], 'logo': 5} for x in c['hist']] + d['recent']
            if c.get('infmWord') in ('board', 'info'): d['liveMatch']['infm'] = True
            if c.get('others') and m == 'live':   # ov-up6 tests: the other grounds move (goals at set minutes) — team names from the table
                t, _ = clock(c); T = [r['team'] for r in d.get('table', []) if not r.get('mine')]
                G = [(T[0], T[6], [(58, 'a'), (77, 'h')]), (T[1], T[9], [(64, 'h')]), (T[2], T[11], [(20, 'a'), (70, 'a')])] if len(T) >= 12 else []
                d['liveMatch']['scores'] = [{'home': h, 'away': a, 'hs': str(sum(1 for (mn, s) in g if s == 'h' and mn <= t)), 'as': str(sum(1 for (mn, s) in g if s == 'a' and mn <= t)), 'time': "%d'" % min(int(t), 90), 'live': t < 92, 'done': t >= 92, 'mine': False} for (h, a, g) in G] + [{'home': d['club'], 'away': c.get('opp', '밀월'), 'hs': '0', 'as': '0', 'live': True, 'done': False, 'mine': True}]
            if c.get('res'):   # finished match shows up in recent results (what FM gives after full time)
                gf, ga = c['res']
                if c.get('hist') is None: d['recent'] = [{'date': c.get('date', '2027-10-20'), 'comp': c.get('comp', '프리미어 리그'), 'opp': c.get('opp', '밀월'), 'home': not c.get('away'), 'league': c.get('comp', '프리미어 리그') == '프리미어 리그',
                                'res': 'W' if gf > ga else 'L' if gf < ga else 'D', 'gf': gf, 'ga': ga, 'logo': 5}] + d['recent']
                lm = match(dict(c, t0=0, speed=1e9, start=105)); lm.update(live=False, done=True, hs=str(ga if c.get('away') else gf), **{'as': str(gf if c.get('away') else ga)}, scorers=sq[9] + ' 12, ' + sq[10] + ' 71', potm=sq[9], potmRating=8.1, att=21543)
                d['lastMatch'] = lm
                if c.get('rpatch'): d['recent'][0].update(c['rpatch'])   # cases: penalties, cup, away…
                if c.get('lpatch'): merge(lm, c['lpatch'])
            if c.get('mpatch') and isinstance(d['liveMatch'].get('match'), dict) and d['liveMatch']['match'].get('live'): merge(d['liveMatch']['match'], c['mpatch'])
            if c.get('dpatch'): merge(d, json.loads(json.dumps(c['dpatch'])))   # cases: deep merge (ctl 'patch' above replaces whole keys)
            if '?m=1' in self.path: return self.j({'version': d['version'], 'fv': self.fv(c), 'liveMatch': d['liveMatch'], 'vizFm': d.get('vizFm'), 'fmDay': d.get('fmDay')})   # live-part-v1
            return self.j(d)
        if p == '/api/tactics/files':   # tsc-v1: saved tactic names (run dir/tactics.json, else four example names)
            try: return self.j(json.load(open(os.path.join(RUN, 'tactics.json'), encoding='utf-8')))
            except Exception: return self.j({'ok': True, 'files': [{'n': 'Yagobi_Central_9', 't': '2026-12-09T00:42:00', 'kb': 2}, {'n': 'Yagobi_Central Twik', 't': '2026-12-09T00:29:00', 'kb': 2}, {'n': 'Yagobi_Central_9_v2_1', 't': '2026-12-08T23:28:00', 'kb': 2}, {'n': 'Yagobi_V2_Central_9', 't': '2026-12-08T21:18:00', 'kb': 2}]})
        if p == '/api/tactics/mine':   # my-tac-v1: the tactic in use (run dir/tac_mine.json; none = not read yet)
            try: return self.j(json.load(open(os.path.join(RUN, 'tac_mine.json'), encoding='utf-8')))
            except Exception: return self.j({'ok': False, 'why': 'notyet'})
        if p == '/api/match/sub':   # pp-sub-v1: the last POST answered as FM holding it for the next stoppage
            try: return self.j(dict(json.load(open(os.path.join(RUN, 'sub.json'), encoding='utf-8')), state='pending', lines=['남은 교체 4 · 기회 3']))
            except Exception: return self.j({'state': 'idle'})
        if p == '/api/preview':   # prv-fm-v1: last season's table + media prediction + roll of honour (run dir/preview.json; none = not read yet)
            try: return self.j(json.load(open(os.path.join(RUN, 'preview.json'), encoding='utf-8')))
            except Exception: return self.j({'ok': False, 'why': 'notyet'})
        if p == '/api/scout/world': return self.j(self.world('players=1' in self.path))   # world-v1 🌍 (run dir/world.json)
        if p == '/api/club':   # nc-test: ctl 'noclub' = the plugin found no league season and no club (sacked)
            return self.j(dict({'noClub': True, 'team': None, 'date': c.get('gdate')}, **({'n': c['ncn'] if c['ncn'] >= 0 else int(time.time() * 5)} if 'ncn' in c else {})) if c.get('noclub') else {'noClub': False})
        if p == '/api/office/control' and c.get('office'): return self.office(c, None)   # office-v1: dev/office/host answers as the plugin
        if p == '/api/inbox':   # office-v1: FM's inbox (run dir/inbox.json; none = not read yet)
            try: return self.j(json.load(open(os.path.join(RUN, 'inbox.json'), encoding='utf-8')))
            except Exception: return self.j({'state': 'empty'})
        if p.startswith('/api/'): return self.j({})
        if p.startswith('/img/club/c-'): return self.raw(solid_png(bytes.fromhex(p[12:18])), 'image/png')
        if p.startswith('/img/club') or p.startswith('/img/crest'): return self.raw(IMG['logo'], 'image/png')
        if p.startswith('/img/face'): return self.raw(IMG['face'], 'image/png')
        if p.startswith(('/img/comp', '/img/trophy/')): return self.raw(IMG['cup'], 'image/png')
        if p.startswith('/img/'): return self.send_error(404)
        if p == '/': self.path = '/index.html'
        return super().do_GET()
    def do_POST(self):
        n = int(self.headers.get('Content-Length') or 0); b = self.rfile.read(n).decode('utf-8', 'replace')
        if self.path == '/api/office/control' and ctl().get('office'): return self.office(ctl(), b)
        if self.path.startswith('/api/inbox'): return self.j({'ok': True, 'state': 'pending'})
        if self.path.startswith('/api/scout/world'):   # world-v1: go → scan, stop → stop (the test writes the rest into world.json)
            w = self.world(False, True)
            if 'go=1' in self.path: w.update(state='scan', why=None, pct=w.get('pct') or 0)
            if 'stop=1' in self.path: w.update(state='stop', why='user')
            json.dump(w, open(os.path.join(RUN, 'world.json'), 'w'), ensure_ascii=False)
            return self.j(self.world(False))
        if self.path.startswith('/api/tactics/book'):   # tsc-v1: what the recap line would get
            with open(os.path.join(RUN, 'tactic-book.json'), 'w', encoding='utf-8') as f: f.write(b)
        if self.path.startswith('/api/preview/book'):   # prv-book-v1: what the recap line would get
            with open(os.path.join(RUN, 'preview-book.json'), 'w', encoding='utf-8') as f: f.write(b)
        if self.path.startswith('/api/match/sub'):   # pp-sub-v1
            with open(os.path.join(RUN, 'sub.json'), 'w', encoding='utf-8') as f: f.write(b)
            with open(os.path.join(RUN, 'sub.log'), 'a', encoding='utf-8') as f: f.write(b + '\n')   # one line per POST (tests count them)
            return self.j({'ok': True, 'state': 'queued'})
        if self.path.startswith('/api/log'):
            with open(os.path.join(RUN, 'applog.txt'), 'a', encoding='utf-8') as f: f.write(b + '\n')
        if self.path.startswith('/api/cast'):   # laliga-cast-v1: everything on, nothing shown yet
            return self.j({'ok': True, 'on': 'long,dir,path,film,xi,flip,tower,race,duel,point,sky,tail', 'n': 0, 'kind': '', 'w': []})
        return self.j({'ok': True})
    def world(self, players, raw=False):
        try: w = json.load(open(os.path.join(RUN, 'world.json'), encoding='utf-8'))
        except Exception: w = {'state': 'idle', 'why': None, 'pct': 0, 'leagues': 0, 'kept': 0, 'seen': 0, 'at': 0}
        if raw: return w
        if not players: w.pop('players', None)
        else: w.setdefault('players', [])
        return w
    def j(self, o): self.raw(json.dumps(o, ensure_ascii=False).encode(), 'application/json')
    def raw(self, b, t):
        self.send_response(200); self.send_header('Content-Type', t); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
with http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H) as server:
    if CASE:
        import threading
        # If the parent is killed even without a finally block, the pipe closes.
        def parent_done():
            try: sys.stdin.buffer.read()
            finally: server.shutdown()
        threading.Thread(target=parent_done, daemon=True).start()
        print(server.server_port, flush=True)
    server.serve_forever()
