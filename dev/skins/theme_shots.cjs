#!/usr/bin/env node
/* 테마 고르기 미리보기 그림 (th-shot-v1) — 테마마다 진짜 홈(첫 페이지)을 연습용 기록으로 찍어
 *   live/v6-art-theme-dark.css · v6-art-theme-light.css 두 파일(두 판 같은 파일)로 만든다.
 *
 *   node dev/skins/theme_shots.cjs                 전부 다시 찍기 (약 2분). 테마 모양이나 홈을 바꾼 뒤 한 번 돌린다.
 *   node dev/skins/theme_shots.cjs --only claude-docu   한 테마만 다시 찍고 나머지 그림은 그대로 둔다
 *   node dev/skins/theme_shots.cjs --out /tmp/x    찍은 그림을 .webp 로도 남긴다 (눈으로 볼 때)
 *   node dev/skins/theme_shots.cjs --check         모든 테마의 그림이 있는지만 본다 (찍지 않음)
 *
 * 연습용 기록 = dev/skins/theme_shots.json (지어낸 구단 · 선수). 엠블럼은 색 방패, 얼굴은 그림자: 실제 로고 · 얼굴이 들어가지 않는다.
 * 앱은 설정 › 테마를 열 때, 고른 밝기에 맞는 파일 하나만 읽는다. 블랙은 다크 그림을 같이 쓰고, 화면 색이 하나인 테마는 두 파일에 다 들어간다. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..', '..');
const LIVES = ['basic/SeasonRecap/live', 'ai/SeasonRecapAI/live'].map(p => path.join(ROOT, p));
const W = 1440, H = 720, OUT_W = 720, QUALITY = 0.6, MAX_FILE = 540 * 1024;
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1] || ''; };
const skins = fs.readdirSync(path.join(ROOT, 'skins')).filter(d => /^[a-z]/.test(d) && fs.existsSync(path.join(ROOT, 'skins', d, 'skin.json')))
  .map(d => JSON.parse(fs.readFileSync(path.join(ROOT, 'skins', d, 'skin.json'), 'utf8')));
// ink-v1: 먹빛 색 (skins/<id>/inks.json) 도 한 장씩. 이름은 claude-classic-sky 처럼.
for (const s of skins.slice()) { const f = path.join(ROOT, 'skins', s.id, 'inks.json'); if (fs.existsSync(f)) for (const k of JSON.parse(fs.readFileSync(f, 'utf8'))) skins.push({ id: s.id + '-' + k.id, skin: s.id, ink: k.id }); }
const modesOf = s => s.only ? [s.only] : ['dark', 'light'];
const fileOf = m => 'v6-art-theme-' + m + '.css';

function check() {
  const bad = [];
  for (const live of LIVES) for (const m of ['dark', 'light']) {
    const f = path.join(live, fileOf(m)), css = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    for (const s of skins) if (!css.includes('--ths-' + s.id + '-' + (s.only || m)[0] + ':url(')) bad.push(path.relative(ROOT, f) + ' : ' + s.id);
  }
  console.log(bad.length ? '❌ 그림이 없는 테마:\n' + bad.join('\n') + '\n→ node dev/skins/theme_shots.cjs' : '✅ 테마 ' + skins.length + '개 그림 있음');
  process.exit(bad.length ? 1 : 0);
}
if (process.argv.includes('--check')) check();

const shield = n => { const h = (n * 67) % 360; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M6 5h36v20c0 10-8 16-18 20C14 41 6 35 6 25z" fill="hsl(${h} 55% 42%)" stroke="#fff" stroke-width="2"/><path d="M${n % 2 ? '20 5h8v38l-4 2-4-2z' : '6 17h36v9H6z'}" fill="hsl(${(h + 150) % 360} 60% 82%)"/></svg>`; };
const FACE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" fill="#8b95a3"/><circle cx="24" cy="18" r="9" fill="#d5dbe3"/><path d="M6 48c1-13 8-18 18-18s17 5 18 18z" fill="#d5dbe3"/></svg>';
const TYPE = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
function serve(live) {
  const data = fs.readFileSync(path.join(__dirname, 'theme_shots.json'), 'utf8'), ver = JSON.parse(data).version;
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      const p = decodeURIComponent(q.url.split('?')[0]), send = (t, b, c) => { r.writeHead(c || 200, { 'Content-Type': t }); r.end(b); };
      if (p === '/api/version') return send('application/json', JSON.stringify({ version: ver, report: false }));
      if (p === '/api/live') return send('application/json', data);
      if (p === '/api/ai') return send('application/json', '{"edition":false}');
      if (p.startsWith('/api/')) return send('application/json', '{"ok":true}');
      if (p === '/img/crest') return send('image/svg+xml', shield(102));
      if (p.startsWith('/img/club/')) return send('image/svg+xml', shield(+p.replace(/\D/g, '') || 1));
      if (p.startsWith('/img/face/') || p.startsWith('/img/pface/')) return send('image/svg+xml', FACE);
      const f = path.join(live, p === '/' ? 'index.html' : path.basename(p));
      if (!fs.existsSync(f)) return send('text/plain', 'not found', 404);
      send(TYPE[path.extname(f)] || 'application/octet-stream', fs.readFileSync(f));
    }).listen(0, '127.0.0.1', () => ok(s));
  });
}

(async () => {
  const { chromium } = require('playwright');
  const srv = await serve(LIVES[0]), url = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch(), got = { dark: {}, light: {} }, out = arg('--out'), only = arg('--only');
  if (only) for (const m of ['dark', 'light']) { const old = fs.readFileSync(path.join(LIVES[0], fileOf(m)), 'utf8'); for (const s of skins) { const k = s.only || m, x = new RegExp('--ths-' + s.id + '-' + k[0] + ':url\\("([^"]+)"').exec(old); if (x) got[k][s.id] = x[1]; } }
  if (out) fs.mkdirSync(out, { recursive: true });
  const jobs = []; for (const s of skins) if (!only || s.id === only) for (const m of modesOf(s)) jobs.push([s.id, m, s.skin || s.id, s.ink || '']);
  const conv = await b.newPage();
  const one = async ([id, m, skin, ink]) => {
    const cx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' });
    await cx.addInitScript(([id, m, ink]) => { try { localStorage.setItem('yagobi.uiskin', id); localStorage.setItem('yagobi.uiink', ink); localStorage.setItem('yagobi.theme', m); localStorage.setItem('yagobi.whatsnew', '99.9.9'); localStorage.setItem('yagobi.zoom', '100'); } catch (e) { } }, [skin, m, ink]);
    const p = await cx.newPage(); await p.goto(url);
    await p.waitForFunction(([id, ink]) => document.documentElement.getAttribute('data-uiskin') === id && (document.documentElement.getAttribute('data-uiink') || '') === ink, [skin, ink], { timeout: 30000 });
    await p.waitForTimeout(7000);
    for (let i = 0; i < 4; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(120); }
    await p.addStyleTag({ content: '#toasts,.toast,#v6how{display:none!important}*{caret-color:transparent!important}' });
    await p.evaluate(() => { document.activeElement && document.activeElement.blur(); scrollTo(0, 0); });
    await p.waitForTimeout(400);
    const png = await p.screenshot(); await cx.close();
    const setW = /^claude-(term|docu)$/.test(id) ? 440 : (skins.filter(s => s.id === id)[0] || {}).set || /nova|isle/.test(id) ? 560 : OUT_W;   // 대회 세트는 여러 장이 한꺼번에 들어와서 조금 작게
    got[m][id] = await conv.evaluate(async ([src, w, h, q]) => {
      const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, w, h); return c.toDataURL('image/webp', q);
    }, ['data:image/png;base64,' + png.toString('base64'), setW, Math.round(setW * H / W), setW < OUT_W ? .45 : QUALITY]);
    if (out) fs.writeFileSync(path.join(out, id + '-' + m + '.webp'), Buffer.from(got[m][id].split(',')[1], 'base64'));
    console.log('찍음', id, m, Math.round(got[m][id].length / 1024) + ' KB');
  };
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await one(jobs.shift()); }));
  await b.close(); srv.close();
  for (const m of ['dark', 'light']) {
    const css = '/* th-shot-v1 · node dev/skins/theme_shots.cjs 가 만든 파일 · 손으로 고치지 않는다 (연습용 기록) */\n:root{\n' + skins.map(s => { const k = s.only || m; return '--ths-' + s.id + '-' + k[0] + ':url("' + got[k][s.id] + '");'; }).join('\n') + '\n}\n';
    if (css.length > MAX_FILE) { console.error('❌ ' + fileOf(m) + ' 이 너무 커요: ' + css.length); process.exit(1); }
    for (const live of LIVES) fs.writeFileSync(path.join(live, fileOf(m)), css);
    console.log(fileOf(m), Math.round(css.length / 1024) + ' KB');
  }
})().catch(e => { console.error(e); process.exit(1); });
