#!/usr/bin/env python3
"""야고비 패치 노트 도구 (Python 3.8+, 표준 라이브러리만).

원본은 하나: release-notes/changelog.json. 고친 PR마다 release-notes/next/ 에 조각 파일 하나를 넣고,
버전을 낼 때 `cut` 한 번이 아래를 전부 만들어요.

  - release-notes/changelog.json         맨 위에 새 버전 (조각 파일은 지워요)
  - release-notes/vX.Y.Z.md / .title.txt  GitHub 릴리스 본문 · 제목 (release.yml 이 그대로 씀)
  - release-notes/community/vX.Y.Z.txt   커뮤니티 글에 붙일 짧은 글
  - ai|basic/.../live/mod-notes.js       앱 안 패치 노트 데이터 (표시 사이 부분만 바꿔요)
  - 두 csproj <Version> · 두 시작하기.txt 첫 줄 버전

명령
  python3 tools/notes.py add fix "제목" [--icon 🔄] [--text "한두 문장"] [--pr 50] [--issue 32] [--only ai]
  python3 tools/notes.py list                       다음 버전에 들어갈 조각 보기
  python3 tools/notes.py cut 5.19.7 [--title ".."]  [--major] [--no-bump] [--date 2026-12-03]
  python3 tools/notes.py build                      changelog.json 을 고친 뒤 앱 데이터만 다시
  python3 tools/notes.py md 5.19.7                  릴리스 본문 · 커뮤니티 글 다시 만들기
  python3 tools/notes.py check                      PR 검사 (조각 형식, 앱 데이터가 changelog 와 같은지)
"""
import argparse
import datetime
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RN = os.path.join(ROOT, 'release-notes')
NEXT = os.path.join(RN, 'next')
CHANGELOG = os.path.join(RN, 'changelog.json')
COMMUNITY = os.path.join(RN, 'community')
DISCLAIMER = os.path.join(RN, '_disclaimer.md')
LIVE_JS = [os.path.join(ROOT, 'ai', 'SeasonRecapAI', 'live', 'mod-notes.js'),
           os.path.join(ROOT, 'basic', 'SeasonRecap', 'live', 'mod-notes.js')]
CSPROJ = [os.path.join(ROOT, 'ai', 'SeasonRecapAI', 'src', 'SeasonReview', 'SeasonReview.csproj'),
          os.path.join(ROOT, 'basic', 'SeasonRecap', 'src', 'SeasonReview', 'SeasonReview.csproj')]
START_TXT = [os.path.join(ROOT, 'ai', '시작하기.txt'), os.path.join(ROOT, 'basic', '시작하기.txt')]

TYPES = {'new': ('🎁', '새 기능'), 'better': ('✨', '개선'), 'fix': ('🛠️', '수정')}
ORDER = ['new', 'better', 'fix']
KEYS = {'type', 'icon', 'title', 'text', 'pr', 'issue', 'only'}
TITLE_MAX = 32   # one line on the in-app card
TEXT_MAX = 140   # two lines on the in-app card
MARK_A, MARK_B = '/*@notes-data*/', '/*@end-notes-data*/'


def die(msg):
    print('❌ ' + msg, file=sys.stderr)
    sys.exit(1)


def vkey(v):
    p = [int(x) for x in re.findall(r'\d+', str(v))[:3]]
    return tuple(p + [0] * (3 - len(p)))


def read(p):
    with open(p, encoding='utf-8-sig') as f:
        return f.read()


def write(p, s, bom=False):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8-sig' if bom else 'utf-8', newline='\n') as f:
        f.write(s)


def load():
    return json.loads(read(CHANGELOG))


def save(doc):
    write(CHANGELOG, json.dumps(doc, ensure_ascii=False, indent=1) + '\n')


# ── fragments (release-notes/next/*.md) ─────────────────────────────

def parse_fragment(path):
    """---\\nkey: value ...\\n---\\nbody  → item dict. Errors name the file."""
    s = read(path).replace('\r\n', '\n').strip()
    name = os.path.relpath(path, ROOT)
    m = re.match(r'^---\n(.*?)\n---\n?(.*)$', s, re.S)
    if not m:
        raise ValueError(name + ': 맨 위에 --- 로 감싼 type/title 줄이 필요해요 (release-notes/README.md)')
    item = {}
    for line in m.group(1).split('\n'):
        line = re.sub(r'\s{2,}#.*$', '', line).rstrip()  # '   # 설명' comments (two or more spaces before #)
        if not line.strip():
            continue
        if ':' not in line:
            raise ValueError(name + ': "key: value" 형식이 아닌 줄: ' + line)
        k, v = line.split(':', 1)
        k, v = k.strip(), v.strip()
        if k not in KEYS:
            raise ValueError(name + ': 모르는 키 "' + k + '" (쓸 수 있는 키: ' + ', '.join(sorted(KEYS)) + ')')
        if v:
            item[k] = v
    body = ' '.join(x.strip() for x in m.group(2).strip().split('\n') if x.strip())
    if body and 'text' not in item:
        item['text'] = body
    return clean_item(item, name)


def clean_item(item, name):
    t = item.get('type', '')
    if t not in TYPES:
        raise ValueError(name + ': type 은 new · better · fix 중 하나 (지금: "' + t + '")')
    if not item.get('title'):
        raise ValueError(name + ': title 이 비었어요')
    if len(item['title']) > TITLE_MAX:
        raise ValueError(name + ': title 은 %d자 이내 (지금 %d자) — 자세한 건 본문에' % (TITLE_MAX, len(item['title'])))
    if len(item.get('text', '')) > TEXT_MAX:
        raise ValueError(name + ': 본문은 %d자 이내 (지금 %d자) — 앱에서 두 줄이에요' % (TEXT_MAX, len(item['text'])))
    out = {'type': t, 'icon': item.get('icon') or TYPES[t][0], 'title': item['title']}
    if item.get('text'):
        out['text'] = item['text']
    for k in ('pr', 'issue'):
        if item.get(k):
            v = str(item[k]).lstrip('#')
            if not v.isdigit():
                raise ValueError(name + ': ' + k + ' 는 번호만 (예: 50)')
            out[k] = int(v)
    if item.get('only'):
        if item['only'] not in ('ai', 'basic'):
            raise ValueError(name + ': only 는 ai 또는 basic')
        out['only'] = item['only']
    return out


def fragments():
    if not os.path.isdir(NEXT):
        return []
    out = []
    for f in sorted(os.listdir(NEXT)):
        if f.endswith('.md') and f.lower() != 'readme.md':
            out.append((os.path.join(NEXT, f), parse_fragment(os.path.join(NEXT, f))))
    return out


def sort_items(items):
    return sorted(items, key=lambda x: ORDER.index(x['type']))  # stable: keeps the order inside a type


# ── outputs ─────────────────────────────────────────────────────────

def counts(items):
    return {t: sum(1 for x in items if x['type'] == t) for t in ORDER}


def badges_md(items):
    c = counts(items)
    return ' '.join('`%s %s %d`' % (TYPES[t][0], TYPES[t][1], c[t]) for t in ORDER if c[t])


def ref(x):
    r = []
    if x.get('issue'):
        r.append('#%d' % x['issue'])
    if x.get('pr') and x.get('pr') != x.get('issue'):
        r.append('#%d' % x['pr'])
    return (' (' + ' · '.join(r) + ')') if r else ''


def only_tag(x):
    return ' · AI판' if x.get('only') == 'ai' else (' · 기본판' if x.get('only') == 'basic' else '')


def item_md(x, short=False):
    head = '**%s %s**' % (x['icon'], x['title'])
    if short or not x.get('text'):
        return '- %s%s%s' % (head, only_tag(x), ref(x))
    return '- %s: %s%s%s' % (head, x['text'], only_tag(x), ref(x))


def title_of(ver):
    # jacob 2026-12-03: bug-fix patches are called Hotfix
    if ver['kind'] == 'major':
        return '🚀 v%s · %s' % (ver['v'], ver['title'])
    return '🩹 v%s Hotfix · %s' % (ver['v'], ver['title'])


def download_md(v, repo=''):
    # jacob 2026-12-03: people landing on the release page did not know which of the 6 files to take.
    # latest-link-v1 (12-07, Heffem 공부 ⑤-가): Yagobi-Setup.exe is the same file without the number, so one link
    # (…/releases/latest/download/Yagobi-Setup.exe) always gives the newest. The updaters only take the numbered name.
    fixed = '%s/releases/latest/download/Yagobi-Setup.exe' % repo if repo else ''
    return ['> ### 👉 받을 파일: **`Yagobi-Setup-v%s.exe`** 하나만' % v,
            '> 아래 **Assets**에서 `Yagobi-Setup-v%s.exe`를 받아 실행하면 끝이에요. 이미 쓰고 있다면 받을 필요 없이 야고비 위쪽 **업데이트** 버튼을 누르세요.' % v,
            '>',
            '> 나머지는 받지 않아도 돼요: `Yagobi-Setup.exe`는 번호만 뺀 같은 파일(항상 최신 링크용)%s, zip 2개(`…-AI-v%s.zip` · `…-Basic-v%s.zip`)는 야고비 안 업데이트가 쓰는 파일이고, Source code는 개발용이에요.' % (' · ' + fixed if fixed else '', v, v),
            '>',
            '> 🎯 **게임 안 시즌 결산만** 쓰려면 `Yagobi-Setup-v%s.exe`에서 \'게임 안 시즌 결산만\'을 고르거나, `…-RecapOnly-v%s.zip`(작은 결산만 설치 파일)을 풀고 `Install_FM27.cmd`를 실행하세요. 결산만 설치의 자동 업데이트도 이 zip을 써요.' % (v, v),
            '']


def news_of(ver):
    """latest-link-v1: the one-line news = the version's 'news' if set, else its first fragment (new → better → fix)."""
    if ver.get('news'):
        return ver['news']
    for t in ORDER:
        for x in ver['items']:
            if x['type'] == t:
                return ('%s %s' % (x.get('icon', ''), x['title'])).strip()
    return ''


def release_md(doc, v):
    vers = doc['versions']
    i = next((k for k, x in enumerate(vers) if x['v'] == v), None)
    if i is None:
        die('changelog.json 에 v%s 가 없어요' % v)
    ver, repo = vers[i], doc.get('repo', '').rstrip('/')
    L = download_md(v, repo) + ['## %s' % title_of(ver), '']
    if news_of(ver):
        L += ['📣 **한 줄 소식** · %s' % news_of(ver), '']
    if ver.get('intro'):
        L += [ver['intro'], '']
    L += [badges_md(ver['items']), '']
    for t in ORDER:
        its = [x for x in ver['items'] if x['type'] == t]
        if its:
            L += ['### %s %s' % TYPES[t], ''] + [item_md(x) for x in its] + ['']
    L += ['### 📦 설치 · 업데이트', '',
          '- 쓰던 분은 야고비 위쪽 **업데이트** 버튼으로, 처음이면 아래 `Yagobi-Setup-v%s.exe`로 설치하면 돼요.' % v,
          '- 야고비 안 **📋 패치 노트**에서 지난 버전 이후 바뀐 것만 모아 볼 수 있어요.', '']
    # Earlier patches of this line, newest first, down to (and linking) the last major.
    older = []
    for x in vers[i + 1:]:
        older.append(x)
        if x['kind'] == 'major':
            break
    if older and ver['kind'] != 'major':
        major = older[-1] if older[-1]['kind'] == 'major' else None
        L += ['<details><summary>지난 패치 %d개 (v%s 이후)</summary>' % (len(older) - (1 if major else 0) or 0, older[-1]['v']), '']
        for x in older:
            if x is major:
                continue
            L += ['#### %s  %s' % (title_of(x), badges_md(x['items'])), ''] + [item_md(y, short=True) for y in x['items']] + ['']
        L += ['</details>', '']
        if major and repo:
            L += ['📖 [%s 전체 패치 노트](%s/releases/tag/v%s)' % (title_of(major), repo, major['v']), '']
    if os.path.exists(DISCLAIMER):
        L += [read(DISCLAIMER).strip(), '']
    return '\n'.join(L)


def community_txt(doc, v):
    ver = next(x for x in doc['versions'] if x['v'] == v)
    c, repo = counts(ver['items']), doc.get('repo', '').rstrip('/')
    L = ['⚽ 야고비 v%s 업데이트 — %s' % (v, ver['title']),
         ' · '.join('%s %s %d' % (TYPES[t][0], TYPES[t][1], c[t]) for t in ORDER if c[t]), '']
    for t in ORDER:
        its = [x for x in ver['items'] if x['type'] == t]
        if its:
            L.append('[%s %s]' % TYPES[t])
            L += ['• %s %s%s' % (x['icon'], x['title'], only_tag(x)) for x in its]
    L += ['', '👉 쓰던 분: 야고비 위쪽 \'업데이트\' 버튼 (패치 노트는 📋 버튼)']
    if repo:
        L.append('👉 처음이면: %s/releases/latest' % repo)
    return '\n'.join(L) + '\n'


def app_data(doc):
    """Compact data for mod-notes.js: v, d(ate), k(ind), t(itle), i(ntro), c(ards), n(otes)=[type,icon,title,text,pr,issue,only]."""
    out = []
    for x in doc['versions']:
        e = {'v': x['v'], 'd': x.get('date', ''), 'k': x['kind'], 't': x['title']}
        if x.get('intro'):
            e['i'] = x['intro']
        if x.get('cards'):
            e['c'] = [[c['id'], c['title'], c.get('sub', ''), c.get('go', ''), c.get('tab', ''), c.get('more', [])] for c in x['cards']]
        e['n'] = [[y['type'], y['icon'], y['title'], y.get('text', ''), y.get('pr', 0), y.get('issue', 0), y.get('only', '')] for y in x['items']]
        out.append(e)
    return MARK_A + ' var DATA = ' + json.dumps({'versions': out}, ensure_ascii=False, separators=(',', ':')) + '; ' + MARK_B


def live_with_data(path, doc):
    s = read(path)
    a, b = s.find(MARK_A), s.find(MARK_B)
    if a < 0 or b < 0:
        die(os.path.relpath(path, ROOT) + ': ' + MARK_A + ' 표시를 못 찾았어요')
    return s[:a] + app_data(doc) + s[b + len(MARK_B):]


def build(doc, quiet=False):
    for p in LIVE_JS:
        write(p, live_with_data(p, doc))
        if not quiet:
            print('✅ ' + os.path.relpath(p, ROOT))


def write_release(doc, v, force_md=False):
    ver = next(x for x in doc['versions'] if x['v'] == v)
    md = os.path.join(RN, 'v%s.md' % v)
    if os.path.exists(md) and not force_md and ver['kind'] == 'major':
        print('ℹ️ %s 이(가) 이미 있어 그대로 둬요 (대규모 업데이트 본문은 손으로 쓴 것을 존중)' % os.path.relpath(md, ROOT))
    else:
        write(md, release_md(doc, v))
        print('✅ ' + os.path.relpath(md, ROOT))
    write(os.path.join(RN, 'v%s.title.txt' % v), title_of(ver) + '\n')
    write(os.path.join(COMMUNITY, 'v%s.txt' % v), community_txt(doc, v))
    print('✅ release-notes/v%s.title.txt · community/v%s.txt' % (v, v))


def bump(v):
    for p in CSPROJ:
        s = read(p)
        s2, n = re.subn(r'<Version>[^<]+</Version>', '<Version>%s</Version>' % v, s, count=1)
        if not n:
            die(p + ': <Version> 없음')
        write(p, s2, bom=read_has_bom(p))
    for p in START_TXT:
        if not os.path.exists(p):
            continue
        lines = read(p).split('\n')
        lines[0] = re.sub(r'v\d+\.\d+\.\d+', 'v' + v, lines[0], count=1)
        write(p, '\n'.join(lines), bom=read_has_bom(p))
    print('✅ 버전 %s (csproj 2개 · 시작하기.txt 2개)' % v)


def read_has_bom(p):
    with open(p, 'rb') as f:
        return f.read(3) == b'\xef\xbb\xbf'


def latest_public():
    p = os.path.join(RN, 'latest.txt')
    return read(p).strip().lstrip('v') if os.path.exists(p) else ''


# ── commands ────────────────────────────────────────────────────────

def cmd_add(a):
    item = clean_item({'type': a.type, 'title': a.title, 'icon': a.icon, 'text': a.text,
                       'pr': a.pr, 'issue': a.issue, 'only': a.only}, 'add')
    slug = re.sub(r'[^a-z0-9]+', '-', (a.slug or '').lower()).strip('-')
    stamp = datetime.datetime.now().strftime('%m%d-%H%M%S')
    path = os.path.join(NEXT, '%s-%s%s.md' % (stamp, item['type'], ('-' + slug) if slug else ''))
    L = ['---', 'type: ' + item['type'], 'icon: ' + item['icon'], 'title: ' + item['title']]
    for k in ('pr', 'issue', 'only'):
        if item.get(k):
            L.append('%s: %s' % (k, item[k]))
    L += ['---', item.get('text', '')]
    write(path, '\n'.join(L).rstrip() + '\n')
    print('✅ ' + os.path.relpath(path, ROOT))


def cmd_list(a):
    fr = fragments()
    if not fr:
        print('다음 버전에 들어갈 조각이 없어요 (release-notes/next/).')
    for p, x in sort_items_pairs(fr):
        print('%s %s %s%s%s  ← %s' % (TYPES[x['type']][0], x['icon'], x['title'], only_tag(x), ref(x), os.path.basename(p)))


def sort_items_pairs(fr):
    return sorted(fr, key=lambda px: ORDER.index(px[1]['type']))


def faq_latest(v):
    """faq-latest-v1 (screens-up ④): 도움말 said '최신 v6.0.0' on 6.0.5 because docs/faq/faq.json latest was kept by hand.
    A cut now writes the new version there and rebuilds mod-help.js + FAQ.md."""
    fp = os.path.join(ROOT, 'docs', 'faq', 'faq.json')
    if not os.path.exists(fp):
        return
    with open(fp, encoding='utf-8') as f:
        txt = f.read()
    new = re.sub(r'"latest"\s*:\s*"[^"]*"', '"latest": "%s"' % v, txt, count=1)
    if new != txt:
        with open(fp, 'w', encoding='utf-8') as f:
            f.write(new)
    import subprocess, sys
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'faq.py')], check=False)
    print('✅ FAQ 최신 버전 ← v%s' % v)


def cmd_cut(a):
    v = a.version.lstrip('v')
    if not re.match(r'^\d+\.\d+\.\d+$', v):
        die('버전은 5.19.7 처럼')
    doc = load()
    vers = doc['versions']
    if any(x['v'] == v for x in vers):
        die('v%s 는 이미 changelog.json 에 있어요 (고치려면 changelog.json 을 직접 고치고 build · md)' % v)
    if vers and vkey(v) <= vkey(vers[0]['v']):
        die('v%s 가 지난 버전 v%s 보다 높아야 해요' % (v, vers[0]['v']))
    fr = fragments()
    items = [x for _, x in fr]
    # Only versions people actually got stay in the history: a cut that never became Latest folds into this one.
    pub, folded = latest_public(), []
    if pub:
        while vers and vkey(vers[0]['v']) > vkey(pub) and vers[0]['kind'] != 'major':
            old = vers.pop(0)
            folded.append(old['v'])
            items = items + old['items']
    if not items:
        die('release-notes/next/ 에 조각이 없어요. python3 tools/notes.py add ... 로 먼저 넣어요')
    items = sort_items(items)
    title = a.title or ' · '.join(x['title'] for x in items[:3])
    entry = {'v': v, 'date': a.date or datetime.date.today().isoformat(), 'kind': 'major' if a.major else 'patch',
             'title': title, 'items': items}
    if a.intro:
        entry['intro'] = a.intro
    vers.insert(0, entry)
    save(doc)
    for p, _ in fr:
        os.remove(p)
    print('✅ changelog.json ← v%s (%d개%s)' % (v, len(items), ', 접어 넣은 버전: ' + ', '.join(folded) if folded else ''))
    if not a.no_bump:
        bump(v)
    build(doc)
    write_release(doc, v)
    faq_latest(v)
    print('\n다음: 이 변경을 커밋 → main 으로 PR. 머지되면 release.yml 이 pre-release 를 만들고, latest.txt 로 Latest.')


def cmd_build(a):
    build(load())


def cmd_md(a):
    write_release(load(), a.version.lstrip('v'), force_md=a.force)


def cmd_check(a):
    bad = []
    try:
        fr = fragments()
    except ValueError as e:
        bad.append(str(e))
        fr = []
    doc = load()
    seen = set()
    for x in doc['versions']:
        if x['v'] in seen:
            bad.append('changelog.json: v%s 가 두 번' % x['v'])
        seen.add(x['v'])
        if x.get('kind') not in ('major', 'patch'):
            bad.append('changelog.json: v%s kind 는 major/patch' % x['v'])
        for y in x.get('items', []):
            try:
                clean_item(dict(y), 'changelog.json v' + x['v'])
            except ValueError as e:
                bad.append(str(e))
    ks = [vkey(x['v']) for x in doc['versions']]
    if ks != sorted(ks, reverse=True):
        bad.append('changelog.json: 버전은 최신이 맨 위')
    for p in LIVE_JS:
        if os.path.exists(p) and read(p) != live_with_data(p, doc):
            bad.append(os.path.relpath(p, ROOT) + ': changelog.json 과 달라요 → python3 tools/notes.py build')
    if len(LIVE_JS) == 2 and all(os.path.exists(p) for p in LIVE_JS) and read(LIVE_JS[0]) != read(LIVE_JS[1]):
        bad.append('mod-notes.js: AI판과 기본판이 달라요')
    top = doc['versions'][0]['v'] if doc['versions'] else ''
    if top and not os.path.exists(os.path.join(RN, 'v%s.md' % top)):
        bad.append('release-notes/v%s.md 가 없어요 → python3 tools/notes.py md %s' % (top, top))
    if bad:
        for b in bad:
            print('❌ ' + b)
        sys.exit(1)
    print('✅ 패치 노트 OK — 다음 버전 조각 %d개, 기록 %d개 버전 (맨 위 v%s)' % (len(fr), len(doc['versions']), top))


def main():
    ap = argparse.ArgumentParser(description='야고비 패치 노트')
    sp = ap.add_subparsers(dest='cmd', required=True)
    p = sp.add_parser('add', help='다음 버전에 한 줄 넣기')
    p.add_argument('type', choices=ORDER)
    p.add_argument('title')
    p.add_argument('--icon', default='')
    p.add_argument('--text', default='')
    p.add_argument('--pr', default='')
    p.add_argument('--issue', default='')
    p.add_argument('--only', default='')
    p.add_argument('--slug', default='', help='파일 이름에 붙일 영문 (선택)')
    p.set_defaults(fn=cmd_add)
    sp.add_parser('list', help='다음 버전 조각 보기').set_defaults(fn=cmd_list)
    p = sp.add_parser('cut', help='버전 내기')
    p.add_argument('version')
    p.add_argument('--title', default='')
    p.add_argument('--intro', default='')
    p.add_argument('--date', default='')
    p.add_argument('--major', action='store_true')
    p.add_argument('--no-bump', action='store_true')
    p.set_defaults(fn=cmd_cut)
    sp.add_parser('build', help='앱 데이터 다시').set_defaults(fn=cmd_build)
    p = sp.add_parser('md', help='릴리스 본문 다시')
    p.add_argument('version')
    p.add_argument('--force', action='store_true')
    p.set_defaults(fn=cmd_md)
    sp.add_parser('check', help='PR 검사').set_defaults(fn=cmd_check)
    a = ap.parse_args()
    try:
        a.fn(a)
    except ValueError as e:
        die(str(e))


if __name__ == '__main__':
    main()
