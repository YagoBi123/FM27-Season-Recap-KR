#!/usr/bin/env python3
"""Deterministic parser budget for the supported WebView entries, no WebView or game required."""
import argparse
import json
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ROUTES = json.loads((HERE / 'entry_routes.json').read_text(encoding='utf-8'))
DEFAULT = HERE / 'baseline' / 'entry-v7.2.0.json'


def read_budget(path):
    # Historical snapshots contain six retired URLs. Preserve the archived files and
    # every byte/request limit on surviving routes. Unknown routes still fail compare().
    data = json.loads(path.read_text(encoding='utf-8'))
    for key in ('cap', 'goal', 'info', 'scorer', 'pp', 'rep'):
        name = 'overlay.' + key
        if name not in ROUTES:
            data['entries'].pop(name, None)
            data['routes'].pop(name, None)
    return data


def check(ok, why):
    if not ok:
        raise ValueError(why)


class Markup(HTMLParser):
    """Count literal dependencies. document.write selectors are checked separately."""
    def __init__(self):
        super().__init__()
        self.assets = []
        self.scripts = []
        self.inline = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.inline = tag == 'script' and 'src' not in a
        key = 'href' if tag == 'link' and a.get('rel') in (
            'stylesheet', 'preload', 'modulepreload', 'prefetch') else 'src'
        if tag not in ('script', 'img', 'link', 'iframe', 'audio', 'video', 'source'):
            return
        src = a.get(key) or ''
        if src and not src.startswith(('about:', 'data:')):
            path = src.split('?')[0].split('#')[0].lstrip('/')
            check(re.fullmatch(r'[\w.-]+', path), 'unexpected literal resource ' + src)
            self.assets.append(path)

    def handle_endtag(self, tag):
        if tag == 'script':
            self.inline = False

    def handle_data(self, data):
        if self.inline:
            self.scripts.append(data)


def check_host(host):
    # No fake blank navigation for recapOnly. Verify its native guard *before* the listener/auto-open.
    source = (host / 'SeasonReview' / 'LiveServer.cs').read_text(encoding='utf-8-sig')
    code = re.sub(r'//[^\n]*|/\*.*?\*/', '', source, flags=re.S)
    body = code.split('public static void Start()', 1)[-1].split('private static void AutoOpen()', 1)[0]
    check(body != code and 'public static void Start()' in code, 'LiveServer.Start not found')
    guard = re.search(r'if\s*\(\s*Plugin\.RecapOnly\s*\)\s*return\s*;', body)
    begin = re.search(r'new\s+TcpListener\s*\(|_listener\.Start\s*\(|\bAutoOpen\s*\(', body)
    check(guard and begin and guard.start() < begin.start(), 'RecapOnly guard missing or too late')
    program = (host / 'Yagobi' / 'Program.cs').read_text(encoding='utf-8-sig')
    found = {'/' + q for q in re.findall(r'OvNew\(\s*_home\s*\+\s*"(\?overlay=[^"]+)"', program)}
    check(found, 'Overlay URLs not found')
    check(not (found - set(ROUTES.values())), 'Untracked overlay entry: ' + str(found - set(ROUTES.values())))
    check(ROUTES.get('recapOnly', True) is None, 'RecapOnly must have no web route')


def collect(live, host):
    check_host(host)
    markup = Markup()
    markup.feed((live / 'index.html').read_text(encoding='utf-8-sig'))
    inline = '\n'.join(markup.scripts)
    # min.cjs shortens this script: other names and quotes, the same two choices. V = a name, Q = any quote.
    V, Q = r"[\w$]+", r"[\"'`]"
    selected = re.search(rf"window\.__ygEntry\s*=\s*{V}\s*\?\s*{Q}/([\w.-]+){Q}\s*:\s*{V}\s*\?\s*{Q}/([\w.-]+){Q}\s*:\s*{Q}/([\w.-]+){Q}", inline)
    styles = re.search(rf"""document\.write\(\s*{V}\s*\?\s*{Q}<link[^>]*?href="/([^"]+)".*?:\s*{Q}<link[^>]*?href="/([^"]+)""", inline, re.S)
    check(selected and styles and inline.count('document.write(') == 3 and
          re.search(rf"""{Q}\s*\+\s*window\.__ygEntry\s*\+\s*{Q}|\${{window\.__ygEntry}}""", inline), 'unknown entry selector: update parser budget')
    files = {f.name: f.stat().st_size for f in sorted(live.iterdir()) if f.is_file()}
    groups = {}
    for name, url in ROUTES.items():
        rows = {}
        if url is not None:
            ov = 'overlay=1' in url
            js = selected.group(1 if ov else 2 if 'mini=1' in url else 3)
            css = styles.group(1 if ov else 2)
            for file, requests in Counter(['index.html', css, js] + markup.assets).items():
                check(files.get(file, 0) > 0, name + ': missing or empty ' + file)
                rows[file] = [files[file] * requests, requests]
        groups[name] = rows
    return {'schema': 1, 'scope': 'parser', 'columns': ['decoded_bytes', 'requests'],
            'routes': ROUTES, 'entries': groups, 'disk_bytes': files,
            'recap_guard': 'LiveServer.Start / Plugin.RecapOnly / before listener and AutoOpen'}


def totals(rows):
    for k, pair in rows.items():
        check(isinstance(pair, list) and len(pair) == 2 and all(type(v) is int and v >= 0 for v in pair)
              and pair[1] > 0, 'invalid module counters: ' + k)
    return tuple(sum(v[i] for v in rows.values()) for i in (0, 1))


def compare(base, after, scope='parser'):
    """All cold entries and their individual modules are hard caps. No tradeoffs between windows."""
    for data in (base, after):
        check(data.get('schema') == 1 and data.get('scope') == scope and data.get('routes') == ROUTES,
              'incompatible ' + scope + ' baseline')
        check(set(data['entries']) == set(ROUTES), 'incomplete ' + scope + ' entries')
        check(data['entries']['recapOnly'] == {}, 'recapOnly must have 0 bytes and 0 requests')
        for name, rows in data['entries'].items():
            check(ROUTES[name] is None or (rows.get('index.html', [0])[0] > 0 and
                  any(f.endswith('.js') and n[0] > 0 for f, n in rows.items())), 'empty entry ' + name)
    fails = []
    summary = ['| 진입 | 이전 B | 이후 B | 증감 B | 이전 요청 | 이후 요청 | 판정 |',
               '|---|---:|---:|---:|---:|---:|---|']
    modules = ['| 진입 | 모듈 또는 리소스 | 이전 B | 이후 B | 증감 B | 요청 전 → 후 |',
               '|---|---|---:|---:|---:|---:|']
    for name in ROUTES:
        left, right = (obj['entries'][name] for obj in (base, after))
        b, br = totals(left)
        a, ar = totals(right)
        failed = False
        for key in sorted(set(left) | set(right)):
            ob, oc = left.get(key, (0, 0))
            nb, nc = right.get(key, (0, 0))
            if nb > ob or nc > oc:
                failed = True
                fails.append('%s %s %s (%+d B, %+d requests)' % (scope, name, key, nb-ob, nc-oc))
            modules.append('| %s | %s | %d | %d | %+d | %d → %d |' % (name, key, ob, nb, nb-ob, oc, nc))
        summary.append('| %s | %d | %d | %+d | %d | %d | %s |' %
                       (name, b, a, a-b, br, ar, 'FAIL' if failed else 'PASS'))
    return fails, summary + ['', '### 진입별 모듈 비용', ''] + modules


def report(base, after):
    fails, tables = compare(base, after)
    old, new = base['disk_bytes'], after['disk_bytes']
    diffs = [k for k in sorted(set(old) | set(new)) if old.get(k) != new.get(k)]
    lines = ['# B4 · 시작 파일 예산 · ' + ('FAIL' if fails else 'PASS'), '',
             'HTML 파서가 선택하는 파일의 압축 전 바이트와 요청 슬롯 수다. 캐시·압축·오류 복구는 제외한다.',
             '결산만 0건은 서버 시작 전 반환을 소스에서 확인한 값이다. 호스트를 구동해 확인한 수치가 아니다.',
             '동적 모듈·이미지·유휴 구간은 별도 브라우저 비교가 필요하다. 이 표만으로 실사용 통과를 판정하지 않는다.', '',
             '## 디스크 크기가 바뀐 파일', '', '| 파일 | 이전 B | 이후 B | 증감 B |', '|---|---:|---:|---:|']
    if not diffs:
        lines += ['| 변경 없음 | 0 | 0 | 0 |']
    for k in diffs:
        b, a = old.get(k, 0), new.get(k, 0)
        lines.append('| %s | %d | %d | %+d |' % (k, b, a, a-b))
    return fails, '\n'.join(lines + ['', '## 진입별 합계', ''] + tables) + '\n'


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--live', type=Path, default=ROOT / 'ai/SeasonRecapAI/live')
    p.add_argument('--host', type=Path, help='edition src directory (default: sibling of live)')
    p.add_argument('--baseline', type=Path, default=DEFAULT)
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--report', type=Path)
    p.add_argument('--record', action='store_true', help='snapshot only; no pass/fail claim')
    args = p.parse_args()
    if not args.record and args.out.resolve() == args.baseline.resolve():
        p.error('do not overwrite baseline')
    data = collect(args.live, args.host or args.live.parent / 'src')
    args.out.write_bytes((json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode('utf-8'))
    if args.record:
        return 0
    base = read_budget(args.baseline)
    fails, doc = report(base, data)
    if args.report:
        args.report.write_bytes(doc.encode('utf-8'))
    print('B4 parser: ' + ('FAIL\n' + '\n'.join(fails) if fails else 'PASS'))
    return int(bool(fails))


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, KeyError, ValueError, IndexError, TypeError) as exc:
        sys.exit('B4 input error: ' + str(exc))
