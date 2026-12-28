#!/usr/bin/env python3
"""자주 묻는 질문 한 곳에서 고치기 (docs/faq/faq.json → 야고비 ❓ 도움말 + FAQ.md).

  python3 tools/faq.py          # mod-help.js (기본판 · AI판)와 FAQ.md를 다시 만든다
  python3 tools/faq.py --check  # 셋이 faq.json과 같은지만 본다 (다르면 종료 코드 1)

답은 공개된 최신 버전(latest) 기준으로만 쓴다. 아직 안 나온 기능은 넣지 않는다.
"""
import json, os, re, sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(R, 'docs', 'faq', 'faq.json')
MODS = [os.path.join(R, 'ai', 'SeasonRecapAI', 'live', 'mod-help.js'), os.path.join(R, 'basic', 'SeasonRecap', 'live', 'mod-help.js')]
MD = os.path.join(R, 'FAQ.md')
ACT_MD = {'del': '⚙️ 설정 → 도움과 관리 → 🗑 야고비 삭제', 'update': '위쪽 ⋯ → 버전 표시', 'feedback': '위쪽 ⋯ → 🐞 오류 신고', 'backup': '⚙️ 설정 → 도움과 관리 → 💾 기록 백업',
          'keys': '? 단축키 창', 'ai': '⚙️ 설정 → 기능 켜고 끄기 → AI 고르기', 'face': '⚙️ 설정 → 도움과 관리 → 🖼️ 얼굴 팩 폴더'}


def load():
    with open(SRC, encoding='utf-8') as f:
        d = json.load(f)
    ids = set()
    for it in d['items']:
        assert it['id'] not in ids and re.fullmatch(r'[a-z0-9-]+', it['id']), it['id']
        ids.add(it['id'])
        assert it['cat'] in [c[0] for c in d['cats']], it['id']
    for it in d['items']:
        for ref in re.findall(r'\[\[([a-z0-9-]+)\]\]', ' '.join(it['a'])):
            assert ref in ids, (it['id'], ref)
    return d


def js_data(d):
    keep = {'latest': d['latest'], 'cats': d['cats'],
            'items': [{k: it[k] for k in ('id', 'cat', 'top', 'since', 'q', 'kw', 'a', 'act') if k in it} for it in d['items']]}
    return '  var FAQ = ' + json.dumps(keep, ensure_ascii=False, separators=(',', ':')) + ';\n'


def mod_text(old, d):
    a, b = old.index('/*FAQ-DATA*/') + len('/*FAQ-DATA*/\n'), old.index('  /*END-FAQ-DATA*/')
    return old[:a] + js_data(d) + old[b:]


def md_inline(t, d):
    qs = {it['id']: it['q'] for it in d['items']}
    t = re.sub(r'\[\[([a-z0-9-]+)\]\]', lambda m: '[%s](#%s)' % (qs[m.group(1)], m.group(1)), t)
    return t.replace('{latest}', d['latest'])


def md_text(d):
    L = ['# ❓ 야고비 자주 묻는 질문', '',
         '> 최신 버전 **v%s** 기준이에요. 야고비 안에서도 위쪽 **❓ 도움말**에서 같은 내용을 찾을 수 있어요.' % d['latest'],
         '> 찾는 답이 없으면 [Issues → New issue](../../issues/new/choose)로 물어봐 주세요.', '',
         '[← 메인 페이지로](README.md)', '']
    for c in d['cats']:
        its = [it for it in d['items'] if it['cat'] == c[0]]
        if not its:
            continue
        L.append('**%s %s** · ' % (c[1], c[2]) + ' · '.join('[%s](#%s)' % (it['q'], it['id']) for it in its))
        L.append('')
    for c in d['cats']:
        its = [it for it in d['items'] if it['cat'] == c[0]]
        if not its:
            continue
        L += ['---', '', '## %s %s' % (c[1], c[2]), '']
        for it in its:
            L.append('<a id="%s"></a>' % it['id'])
            L.append('### %s' % it['q'])
            L.append('')
            prev = ''
            for line in it['a']:
                kind = 'ol' if re.match(r'^\d+\.\s', line) else 'ul' if line.startswith('- ') else 'p'
                if kind == 'p' or (prev and prev != kind) or (prev == 'p'):
                    if L[-1] != '':
                        L.append('')
                L.append(md_inline(line, d))
                prev = kind
            L.append('')
            if it.get('img'):
                L += ['![%s](%s)' % (it['q'], it['img']), '']
            L.append('<sub>v%s 기준%s</sub>' % (d['latest'], ' · v%s부터' % it['since'] if it.get('since') else ''))
            L.append('')
    L += ['---', '', '이 문서는 `docs/faq/faq.json`에서 만들어져요 (`python3 tools/faq.py`). 야고비 안의 ❓ 도움말과 내용이 같아요.', '']
    return '\n'.join(L)


def main():
    d = load()
    check = '--check' in sys.argv
    bad = []
    with open(MODS[0], encoding='utf-8') as f:
        base = f.read()
    want_mod = mod_text(base, d)
    outs = [(p, want_mod) for p in MODS] + [(MD, md_text(d))]
    for p, want in outs:
        cur = open(p, encoding='utf-8').read() if os.path.exists(p) else None
        if cur != want:
            if check:
                bad.append(os.path.relpath(p, R))
            else:
                with open(p, 'w', encoding='utf-8', newline='\n') as f:
                    f.write(want)
                print('wrote', os.path.relpath(p, R))
    if check:
        print('FAQ: OK' if not bad else 'FAQ: 다시 만들어야 해요 (python3 tools/faq.py): ' + ', '.join(bad))
        sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
