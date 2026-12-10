/* 야고비 화면 스킨 · 색 이름표 붙이기 (ui-skin-v1, 개발 도구 · 배포 안 됨)
 *   node tools/uiskin/tokenize.js <live 폴더> [--dry]
 * 화면 CSS(app.css · v6-*.css)와 mod-*.js / app.js 안의 CSS 글자에 직접 적힌 색(#hex · rgb() · rgba())을
 *   var(--ui<칸>, 원래 색)  /  rgba(var(--ui<칸>r, r, g, b), a)
 * 로 바꾼다. 스킨이 없으면 원래 색이 그대로 쓰이므로 기본 모양은 1px 도 바뀌지 않는다. 스킨은 --ui<칸> 만 정하면
 * 앱 전체의 같은 계열 색이 한꺼번에 바뀐다 (tools/skins.py build). 이미 바꾼 곳은 건너뛰므로 몇 번 돌려도 같다.
 * 수집품(상점 스킨 · 스코어보드 · 선수 카드 · 골 연출 · 신문 지면)은 그 물건의 모양이라 건드리지 않는다 (EXEMPT).
 */
'use strict';
const fs = require('fs'), path = require('path');
const NM = path.join(__dirname, '../../dev/v6/node_modules');
const postcss = require(path.join(NM, 'postcss')), acorn = require(path.join(NM, 'acorn')), walk = require(path.join(NM, 'acorn-walk'));
const { slot, hexRgb } = require('./color');
// 수집품 · 물건 모양: 스킨이 바꾸지 않는다. dev/checks/skincover.py 도 같은 목록을 쓴다 (EXEMPT_SEL).
const EXEMPT = /(^|[\s,>+~(])[.#]?(?:\.)?(ysk-|sbx|bxv?-|bx\b|sk-|ycard|yc-|yflip|gw-|np-|pp-|paper|sh-sbst|sh-emos|sh-qm|cv-|rc-|ovgoal|goalfx|tier-|rar-)/;
function exemptSel(sel) { return /\.(ysk-|sbx|bxv?-|bx\b|sk-|ycard|yc-|yflip|gw-|np-|pp-|paper|sh-sbst|sh-emos|sh-qm|cv |cv-|rc-|tier-|rar-)|#(ovgoal|gw)/.test(sel || ''); }
const EXEMPT_FILES = /^mod-(fanchat|ovuni|shoplv|shopx|poster|cardrec)\.js$/;   // 상점 · 카드 · 포스터 모듈: 선택자가 없는 인라인 색은 건드리지 않음
let stat = { hex: 0, rgb: 0, skip: 0 };
// value → value with colours wrapped. Masks url(...), quoted text and existing var(--ui…) first.
function tv(v, light) {
  if (!v || !/#[0-9a-fA-F]{3}|rgba?\(/.test(v)) return v;
  const keep = []; const mask = s => { keep.push(s); return '\u0001' + (keep.length - 1) + '\u0002'; };
  let x = v.replace(/url\((?:[^()]|\([^()]*\))*\)/gi, mask).replace(/"[^"]*"|'[^']*'/g, mask);
  // existing var(--ui…, …) (balanced one level)
  x = x.replace(/var\(--ui[a-z0-9_]+r?,(?:[^()]|\([^()]*\))*\)/g, mask);
  x = x.replace(/\brgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([\d.]+%?)\s*)?\)/g, (m, r, g, b, a) => {
    const s = slot(+r, +g, +b); if (!s) { stat.skip++; return m; }
    stat.rgb++;
    if (a == null) return mask('var(--ui' + s + ', ' + m + ')');
    return mask('rgba(var(--ui' + s + 'r, ' + r + ', ' + g + ', ' + b + '), ' + a + ')');
  });
  x = x.replace(/(^|[^\w&\u0001\u0002-])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g, (m, pre, h) => {
    const [r, g, b] = hexRgb(h); let s = slot(r, g, b);
    if (!s && light && r === 255 && g === 255 && b === 255) s = 'n40';   // 화이트 테마 규칙의 흰 바탕 = 그 테마의 패널 색 → 스킨이 바꿀 수 있게
    if (!s) { stat.skip++; return m; }
    stat.hex++; return pre + mask('var(--ui' + s + ', #' + h + ')');
  });
  for (let i = 0; i < 3; i++) x = x.replace(/\u0001(\d+)\u0002/g, (m, i2) => keep[+i2]);
  return x;
}
function doCss(src) {
  const root = postcss.parse(src);
  root.walkDecls(d => {
    const r = d.parent; let sel = '';
    for (let p = r; p && p.type !== 'root'; p = p.parent) if (p.type === 'rule') { sel = p.selector; break; } else if (p.type === 'atrule' && /keyframes/i.test(p.name)) { sel = ''; }
    if (exemptSel(sel)) return;
    if (r && r.type === 'atrule' && /font-face/i.test(r.name)) return;
    const nv = tv(d.value, /data-theme="light"|data-theme='light'/.test(sel)); if (nv !== d.value) d.value = nv;
  });
  return root.toString();
}
// a CSS fragment inside a JS string: 'sel{a:b}', 'a:b;c:d' or HTML with style="…"
const DECL = /(^|[;{\s"'`(])(--[\w-]+|-?[a-z][a-z-]*)\s*:\s*([^;{}<>"'`]*)/g;
// SVG 그림의 fill="#…" · stroke="#…" · stop-color="#…" 속성은 var() 를 못 받는다 → 같은 뜻의 style="…" 로 (그 태그에 style 이 없을 때만)
function doSvgAttr(s) {
  return s.replace(/<[a-zA-Z][\w:-]*(?:\s[^<>]*?)?\/?>/g, tag => {
    if (/\sstyle=/.test(tag)) return tag;
    const parts = []; let q0 = null;
    const t2 = tag.replace(/\s(fill|stroke|stop-color)=(\\?["'])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\2/g, (m, prop, q, h) => {
      const [r, g, b] = hexRgb(h), sl = slot(r, g, b); if (!sl) return m;
      q0 = q0 || q; parts.push(prop + ':var(--ui' + sl + ', #' + h + ')'); stat.hex++; return '';
    });
    if (!parts.length) return tag;
    return t2.replace(/(\s*\/?>)$/, ' style=' + q0 + parts.join(';') + q0 + '$1');
  });
}
// 수집품 HTML 조각 (class="ycard …" 처럼 물건 이름이 들어 있는 글자): 인라인 색을 건드리지 않는다
const EXEMPT_HTML = /class=\\?["'][^"']*\b(ysk-|sbx|bxv?-|sk-|ycard|yc-|yflip|gw-|np-|pp-|paper|rc-|tier-|rar-|cv-)/;
function doFrag(s, inlineOk) {
  if (!/#[0-9a-fA-F]{3}|rgba?\(/.test(s)) return s;
  if (EXEMPT_HTML.test(s)) inlineOk = false;
  if (inlineOk && /<[a-z]/i.test(s)) s = doSvgAttr(s);
  return s.replace(DECL, (m, pre, prop, val, off) => {
    if (!/#[0-9a-fA-F]{3}|rgba?\(/.test(val)) return m;
    if (/^(src|href|content|d|points|font|font-family|transform|transition|animation|grid-template-areas)$/.test(prop)) return m;
    const before = s.slice(0, off + pre.length), ob = before.lastIndexOf('{'), cb = before.lastIndexOf('}');
    if (ob > cb) { const sel = before.slice(Math.max(cb, before.lastIndexOf("'", ob)) + 1, ob); if (exemptSel(sel)) return m; }
    else if (!inlineOk) return m;
    const nv = tv(val); return nv === val ? m : pre + prop + ':' + (m.slice(pre.length + prop.length + 1).match(/^\s*/)[0]) + nv;
  });
}
function doJs(src, file) {
  const ast = acorn.parse(src, { ecmaVersion: 2022, sourceType: 'script', allowHashBang: true });
  const edits = [], inlineOk = !EXEMPT_FILES.test(path.basename(file));
  walk.full(ast, n => {
    if (n.type === 'Literal' && typeof n.value === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(n.value)) {
      // 'background:' + (a ? '#3fbf7f' : '#e5604f') + … — 색만 든 글자가 바로 앞의 CSS 칸 이름에 이어 붙는 경우 (캔버스 · 계산용 색은 그대로)
      if (!inlineOk) return;
      const back = src.slice(Math.max(0, n.start - 200), n.start).replace(/(['"])#[0-9a-fA-F]{3,6}\1/g, 'C');
      const m = back.match(/[\s;{"'`(]((?:background|color|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow)\s*:[^'";{}]*)(['"])(\s*\+\s*\(?[^'";{}]*)$/);
      if (!m || /(^|[^=!<>])=(?!=)/.test(m[3]) || /Style\b|getContext|parseInt|\.substr|\.slice\(/.test(back.slice(back.lastIndexOf(m[1])))) return;
      const [r, g, b] = hexRgb(n.value), sl = slot(r, g, b); if (!sl) return;
      const q = src[n.start]; stat.hex++; edits.push([n.start, n.end, q + 'var(--ui' + sl + ', ' + n.value + ')' + q]); return;
    }
    if (n.type === 'Literal' && typeof n.value === 'string') {
      const raw = src.slice(n.start + 1, n.end - 1), nr = doFrag(raw, inlineOk);
      if (nr !== raw) edits.push([n.start + 1, n.end - 1, nr]);
    } else if (n.type === 'TemplateElement') {
      const raw = src.slice(n.start, n.end), nr = doFrag(raw, inlineOk);
      if (nr !== raw) edits.push([n.start, n.end, nr]);
    }
  });
  edits.sort((a, b) => b[0] - a[0]);
  let out = src; for (const [s, e, t] of edits) out = out.slice(0, s) + t + out.slice(e);
  acorn.parse(out, { ecmaVersion: 2022, sourceType: 'script', allowHashBang: true });   // still valid JS
  return out;
}
if (require.main === module) {
  const dir = process.argv[2], dry = process.argv.includes('--dry');
  if (!dir) { console.error('node tools/uiskin/tokenize.js <live 폴더> [--dry]'); process.exit(2); }
  let changed = 0;
  for (const f of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, f); let src, out;
    if (/^(app|v6-(base|lite))\.css$/.test(f)) { src = fs.readFileSync(p, 'utf8'); out = doCss(src); }
    else if (/^(app|mod-[a-z0-9-]+)\.js$/.test(f) && f !== 'mod-uiskin.js') { src = fs.readFileSync(p, 'utf8'); out = doJs(src, f); }
    else continue;
    if (out !== src) { changed++; if (!dry) fs.writeFileSync(p, out); console.log((dry ? '(dry) ' : '') + f + ' ' + src.length + ' → ' + out.length); }
  }
  console.log('hex ' + stat.hex + ' · rgb ' + stat.rgb + ' · 흰/검 그대로 ' + stat.skip + ' · 파일 ' + changed);
}
module.exports = { tv, doCss, doJs, doFrag, exemptSel };
