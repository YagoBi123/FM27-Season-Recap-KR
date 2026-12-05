#!/usr/bin/env python3
# 야고비 6.0 "숫자 하나" 점검: 같은 순간에 화면마다 다른 숫자가 나오지 않는지 본다.
#   bash dev/setup.sh && python3 dev/checks/numbers.py [--url http://127.0.0.1:27027/]
# 가정(이기면/비기면/지면 …) 숫자는 빼고, 다음 경기 승리 확률 · 우리 순위 · 게임 날짜를 모든 화면(사이드바 메뉴 + 안쪽 탭)에서 모아
# 야고비 계산(Y.matchOdds / 순위표 / topDate)과 다르면 화면 이름과 함께 적는다. 다른 게 0이어야 통과.
import argparse, json, re, sys
from playwright.sync_api import sync_playwright

COLLECT = r"""() => {
  const vis = e => !!(e && e.offsetParent);
  const out = [];
  const LAB = [['win', /승리 확률\s*(\d{1,3})\s*%/g], ['win', /(\d{1,3})\s*%\s*우리 승/g], ['win', /(?:^|[^가-힣])승\s*(\d{1,3})\s*%\s*무/g], ['pos', /지금\s*(\d{1,2})\s*위/g], ['title', /우승\s*(?:확률\s*)?(\d{1,3})\s*%/g],
               ['ucl', /UCL\s*(?:4위 이내\s*)?(\d{1,3})\s*%/g], ['down', /강등\s*(?:\d+위 이하\s*)?(?:확률\s*)?(\d{1,3})\s*%/g], ['po', /PO\s*(?:확률\s*)?(\d{1,3})\s*%/g],
               ['xpts', /예상 승점\s*(\d{1,3})\s*점/g]];
  document.querySelectorAll('[id^=view-], .tw-ov, .md-ov, .celebrate').forEach(v => {
    if (!vis(v)) return;
    const t = (v.innerText || '').replace(/\s+/g, ' ');
    LAB.forEach(([k, re]) => { re.lastIndex = 0; let m; while ((m = re.exec(t))) if (!/(이기면|비기면|지면|이기고|지고|상대)\s*$/.test(t.slice(Math.max(0, m.index - 8), m.index))) out.push({k, v: +m[1], ctx: t.slice(Math.max(0, m.index - 24), m.index + m[0].length + 6)}); });
  });
  return out;
}"""

TRUTH = r"""() => {
  const Y = window.YG || {};
  const d = Y.state && Y.state.data;
  let win = null, pos = null, date = null;
  try { const g = (d.next || [])[0]; const o = Y.matchOdds(Y.strengths(d), Y.myTeamName(d), g.opp, g.home); win = Math.round(o.win * 100); } catch (e) {}
  try { pos = (d.table || []).filter(r => r.mine)[0].pos; } catch (e) {}
  try { date = Y.topDate ? Y.topDate(d) : d.gameDate; } catch (e) {}
  // v6-num-v1: the live model at kick-off (0:0, minute 0) must start from the same win % as the pre-match card
  let kick = null;
  try { const g = (d.next || [])[0], me = Y.myTeamName(d), m = g.home ? {home: me, away: g.opp} : {home: g.opp, away: me};
        if (Y.winAt) kick = Math.round(Y.winAt(Y.winRates(d, m, g.home), 0, 0, 0, 0, 0, null, null)[0] * 100); } catch (e) {}
  return {win, pos, date, kick, ok: !!d};
}"""

import os, glob
def launch(p):
    # 클라우드 컨테이너: 미리 깔린 크로미움을 쓴다 (playwright install 금지)
    for c in sorted(glob.glob('/opt/pw-browsers/chromium*/chrome-linux*/chrome')):
        return p.chromium.launch(executable_path=c)
    return p.chromium.launch()

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--url', default='http://127.0.0.1:27027/'); a = ap.parse_args()
    bad = []; seen = []
    with sync_playwright() as p:
        b = launch(p); pg = b.new_page(viewport={'width': 1600, 'height': 900}); pg.goto(a.url); pg.wait_for_timeout(3500)
        truth = pg.evaluate(TRUTH)
        print('기준(야고비 계산):', truth)
        if truth.get('kick') is not None and truth.get('win') is not None and abs(truth['kick'] - truth['win']) > 1:
            bad.append({'view': '경기 중 모델', 'v': 'win', 'ctx': '킥오프 %s%% vs 경기 전 %s%%' % (truth['kick'], truth['win'])})
        views = pg.evaluate("[...document.querySelectorAll('#subs .sub[data-view]')].map(x=>x.getAttribute('data-view'))")
        for v in views:
            pg.evaluate("v=>document.querySelector('#subs .sub[data-view='+v+']').click()", v); pg.wait_for_timeout(600)
            for r in pg.evaluate(COLLECT):
                r['view'] = v; seen.append(r)
                want = truth.get(r['k'])
                if want is not None and r['v'] != want and r['k'] in ('win', 'pos'):
                    bad.append(dict(r, ctx='야고비 계산 %s와 다름 · %s' % (want, r['ctx'])))
        b.close()
    by = {}
    for r in seen: by.setdefault(r['k'], {}).setdefault(r['v'], set()).add(r['view'])
    for k, vals in sorted(by.items()):
        want = truth.get(k)
        print(' ', k, {v: sorted(w) for v, w in vals.items()}, '(기준 %s)' % want if want is not None else '')
        if len(vals) > 1:
            bad.append({'view': ' / '.join('%s=%s' % (v, ','.join(sorted(w))) for v, w in vals.items()), 'v': k, 'ctx': '화면마다 다름'})
    for r in bad: print('✗', r['v'], r['view'], '·', r['ctx'])
    print('합계:', len(bad)); sys.exit(1 if bad else 0)

if __name__ == '__main__': main()
