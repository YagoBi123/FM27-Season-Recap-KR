/* 야고비 화면 스킨 · 색 칸(slot) 계산 (ui-skin-v1). tokenize.js 가 씀. tools/skins.py 의 slot() 과 같은 규칙. */
'use strict';
function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function oklab(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.sqrt(a * a + bb * bb); let h = Math.atan2(bb, a) * 180 / Math.PI; if (h < 0) h += 360;
  return { L, C, h };
}
// slot name for an sRGB colour, or null for pure white/black (kept as is in every skin)
function slot(r, g, b) {
  if ((r === 255 && g === 255 && b === 255) || (r === 0 && g === 0 && b === 0)) return null;
  const o = oklab(r, g, b);
  if (o.C < 0.06) return 'n' + Math.round(o.L * 40);
  const fam = Math.round(o.h / 30) % 12, lb = Math.round(o.L * 20), cb = o.C < 0.08 ? 0 : o.C < 0.16 ? 1 : 2;
  return 'c' + fam + '_' + lb + '_' + cb;
}
function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); }
module.exports = { oklab, slot, hexRgb };
