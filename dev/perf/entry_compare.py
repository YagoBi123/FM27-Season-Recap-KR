"""Build the B4 tables without changing legacy compare.py JSON input."""
import json
from pathlib import Path

from entry_weight import DEFAULT, ROUTES, check, compare, report, totals


def compare_entries(folder, old, new, required=False):
    folder = Path(folder)
    files = [folder / (label + suffix) for label, suffix in
             ((old, '.entry.json'), (new, '.entry.json'), (new, '.parser.json'))]
    if not required and not any(f.exists() for f in files):
        return [], [], []  # archived results from the previous gate
    try:
        before, after, parser = [json.loads(p.read_text(encoding='utf-8')) for p in files]
        check(len(before) == len(after) == 2, 'both cold windows are required')
        fails, static = report(json.loads(DEFAULT.read_text(encoding='utf-8')), parser)
        lines = ['', '## B4 · 파서 예산 (%s 기준)' % DEFAULT.stem.replace('entry-', ''), ''] + static.splitlines()[2:]
        warns = []
        for left, right, seconds in zip(before, after, (3, 30)):
            errors, rows = compare(left, right, 'cold-' + str(seconds * 1000))
            fails.extend(errors)
            lines += ['', '## B4 · 브라우저 첫 %d초 (비교한 두 빌드)' % seconds, '',
                      '새 브라우저 컨텍스트에서 요청을 시작한 시각별 집계다. 캐시를 끄고 응답 본문 바이트를 더한다.',
                      '결산만은 네이티브 반환 조건으로 검사한다. API 폴링 비용은 아래 별도 표에 둔다.', ''] + rows
            lines += ['', '### API 참고값', '',
                      '| 진입 | 이전 B | 이후 B | 이전 요청 | 이후 요청 |', '|---|---:|---:|---:|---:|']
            for entry, route in ROUTES.items():
                if route is None:
                    check(all(not side['api'].get(entry) and not side['errors'].get(entry)
                              for side in (left, right)), 'unexpected recap traffic')
                    continue
                for err in sorted(set(right['errors'][entry]) - set(left['errors'][entry])):
                    fails.append('B4 %s: %s' % (entry, err))
                b, br = totals(left['api'][entry])
                a, ar = totals(right['api'][entry])
                lines.append('| %s | %d | %d | %d | %d |' % (entry, b, a, br, ar))
                for endpoint, (size, count) in right['api'][entry].items():
                    prev = left['api'][entry].get(endpoint)
                    if not prev:
                        # the 3 s window is the start; later API calls depend on mock timing (warn only)
                        (fails if seconds == 3 else warns).append('B4 %ds %s: new endpoint %s' % (seconds, entry, endpoint))
                    elif count > prev[1] or size > prev[0]:
                        warns.append('B4 %ds %s %s: API %+d B, %+d requests' %
                                     (seconds, entry, endpoint, size-prev[0], count-prev[1]))
        return fails, warns, lines
    except (OSError, KeyError, ValueError, TypeError, IndexError, AttributeError) as error:
        return ['B4 entries: ' + str(error)], [], []
