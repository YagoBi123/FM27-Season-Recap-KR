// node dev/checks/big9_layout.cjs [source root]   (playwright, no server or saved profile)
// Real lazy modules; synthetic career, with no API access. Full-page tests live in screens.py.
'use strict';
const path = require('node:path');
const { chromium } = require('playwright');
const base = process.argv[2] || path.resolve(__dirname, '..', '..');
async function check(browser, edition) {
  const pg = await browser.newPage({ viewport: { width: 320, height: 820 }, offline: true });
  const errors = [];
  pg.on('pageerror', e => errors.push(e.message));
  try {
    await pg.setContent('<!doctype html><html lang="ko"><style>body{margin:0;--panel:#171717;--ink:white;--muted:#bbb;--line:#555}</style><main id="main"><section id="view-mini"></section></main></html>');
    await pg.evaluate(() => {
      const data = { club: '별숲', career: '가상', season: '2032/33', division: '별빛 리그',
        gameDate: '2033-04-12', archive: true, squad: [], table: [], next: [], status: {} };
      const S = Array.from({ length: 15 }, (_, i) => ({ y: 2031 - i, div: data.division, club: data.club,
        T: ['별숲', '이슬', '다온', '새봄'].map((team, j) => [team, j + 1, 6, 5-j, 0, 1+j, 8, 4, 15-j*3, '', +!j]) }));
      window.YG = { mods: { htrx: {} }, state: {data}, data: () => data, loadMod() {}, esc: String,
        careerKey: (d, k) => k, loadJson: k => k === 'lgbook' ? { S } : null,
        matchOn: () => false, sideOpen() {}, recordMatches: () => [], cleanName: String, lastName: String,
        jos: (s, a) => s + a, mcStore: () => ({list:[]}), sched: {check: () => []} };
    });
    for (const name of ['sidewin', 'sidepaper', 'fmlink', 'lgbook', 'learn'])
      await pg.addScriptTag({ path: path.resolve(base, edition, 'live', 'mod-' + name + '.js') });
    const side = await pg.evaluate(() => {
      const H = { ...YG, $: id => document.getElementById(id), hhRows: () => [], coachDayTips: () => [],
        sideCfg: () => ({size:'full', place:'right'}), sideAsk() {}, fm: () => null,
        topDate: d => d.gameDate, matchOnNow: () => false, cdItems: () => [],
        xiNow: d => d, formNow: () => '', formLabel: x => x };
      const panel = YG.mods.sidewin(H);
      panel.draw(YG.data());
      const fits = document.querySelector('.sd').getBoundingClientRect().right <= innerWidth;
      document.querySelector('[data-sd=paper]').click();
      return { '320px panel fits': fits,
        'empty paper keeps guidance': /급한 일이 없어요/.test(document.querySelector('.sp').innerText) };
    });
    await pg.setViewportSize({ width: 420, height: 900 });
    const main = await pg.evaluate(() => {
      const q = s => document.querySelector(s), count = () => document.querySelectorAll('[data-lgby]').length;
      q('#main').innerHTML = YG.mods.lgbook.html(YG.data()) + YG.mods.learn.html(YG.data());
      const n = count(), all = q('[data-lgball]');
      if (all) all.click();
      const full = count();
      q('[data-lgby]').click();
      const detail = !!q('.lgk-tb');
      if (all) q('[data-lgball]').click();
      q('[data-lnk=sub]').click();
      YG.mods.fmlink.show({ k: 'p', id: 7, n: '미등록' });
      const a = q('[data-fml=side]').getBoundingClientRect(), b = q('[data-fml=x]').getBoundingClientRect();
      return { 'fold and reopen seasons': n < 15 && full === 15 && detail && count() === n && !q('.lgk-tb'),
        'recommendation time, not substitution time': /추천 뒤 15분/.test(q('.ln-e').innerText),
        'follow and close do not overlap': a.width > 0 && b.width > 0 &&
          (a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top) };
    });
    for (const [name, ok] of Object.entries({...side, ...main})) {
      console.log(ok ? 'PASS' : 'FAIL', edition, name);
      if (!ok) process.exitCode = 1;
    }
    if (errors.length) throw new Error(errors.join('\n'));
  } finally { await pg.close(); }
}
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.YAGOBI_CHROME,
    args: ['--noerrdialogs', '--disable-breakpad', '--disable-crash-reporter'] });
  try { for (const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']) await check(browser, edition); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
