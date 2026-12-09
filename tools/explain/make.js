// ⑮ 설명 그림 틀 (explain-v1, 12-07, Heffem 공부 · Fable 검수): 질문형 제목 + ①②③ + 실제 화면에 번호 표시.
// 쓰는 법: node tools/explain/make.js <spec.json> <out.png>
// 규칙: 화면은 공개된 최신 버전(Latest)의 실제 화면만 · 개인 정보(이름 · 경로 · PC 이름)는 가리고 · docs/images/ 에 둔다.
// spec: { "badge": "최신 v5.25.7 기준", "icon": "🔄", "q": "질문형 제목?", "sub": "한 줄 설명",
//         "steps": [{ "t": "**굵게** 가능", "d": "설명" }],            // 1~3개
//         "shot": { "src": "화면.png", "marks": [{ "n": 1, "x": 0.42, "y": 0.18 }] },   // x·y = 그림 안 비율(0~1)
//         "tips": [{ "t": "✋ 팁 제목", "d": "설명" }] }                 // 0~2개
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [specPath, out] = process.argv.slice(2);
if (!specPath || !out) { console.error('node make.js <spec.json> <out.png>'); process.exit(2); }
const S = JSON.parse(fs.readFileSync(specPath, 'utf8')), base = path.dirname(path.resolve(specPath));
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<em>$1</em>');
const font = ['/mnt/project-files/fm-design/fonts/PretendardVariable.woff2', path.join(__dirname, 'font.woff2')].find(f => fs.existsSync(f));
const img = f => 'data:image/png;base64,' + fs.readFileSync(path.resolve(base, f)).toString('base64');
const steps = (S.steps || []).slice(0, 3), tips = (S.tips || []).slice(0, 2), shot = S.shot;
// A wide screen (strip, top bar) goes full width above the steps, so no empty space sits under it.
const dim = f => { const b = fs.readFileSync(path.resolve(base, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const wide = shot && (([w, h]) => w / h > 2)(dim(shot.src));
function SHOT() { return `<div class="shot"><img src="${img(shot.src)}">${(shot.marks || []).map(m => `<div class="mk" style="left:${m.x * 100}%;top:${m.y * 100}%">${m.n}</div>`).join('')}</div>`; }
const html = `<!doctype html><meta charset="utf-8"><style>
${font ? `@font-face{font-family:P;src:url(data:font/woff2;base64,${fs.readFileSync(font).toString('base64')})}` : ''}
*{box-sizing:border-box;margin:0}body{width:1200px;padding:40px 44px;background:#0d1420;color:#e9eef5;font:17px/1.5 P,'Malgun Gothic',sans-serif}
.badge{display:inline-block;background:#2f6fe4;color:#fff;font-weight:800;border-radius:999px;padding:6px 16px;font-size:15px}
h1{font-size:40px;font-weight:900;margin:16px 0 4px;letter-spacing:-.5px}.sub{color:#9fb0c6;font-size:18px}
.row{display:grid;grid-template-columns:${shot && !wide ? '380px 1fr' : '1fr'};gap:18px;margin-top:26px;align-items:start}
.steps{display:grid;gap:14px${wide || !shot ? ';grid-template-columns:repeat(' + steps.length + ',1fr)' : ''}}.st{background:#141e2d;border:1px solid #26344a;border-radius:16px;padding:16px 18px;display:grid;grid-template-columns:40px 1fr;gap:4px 12px}
.n{width:38px;height:38px;border-radius:50%;background:#e5483b;color:#fff;font-weight:900;font-size:20px;display:grid;place-items:center;grid-row:span 2}
.st b{font-size:19px;font-weight:800}.st span{color:#b9c6d8;font-size:15.5px}em{font-style:normal;color:#ffd34d}
.shot{position:relative;border-radius:14px;overflow:hidden;border:1px solid #26344a}.shot img{display:block;width:100%}
.mk{position:absolute;transform:translate(-50%,-50%);width:36px;height:36px;border-radius:50%;background:#e5483b;color:#fff;font-weight:900;display:grid;place-items:center;border:3px solid #fff;box-shadow:0 0 0 4px rgba(229,72,59,.35)}
.tips{display:grid;grid-template-columns:repeat(${tips.length || 1},1fr);gap:18px;margin-top:18px}.tip{background:#13241b;border:1px solid #24503a;border-radius:16px;padding:14px 18px}.tip:nth-child(2){background:#1c1a2c;border-color:#3b3560}
.tip b{font-size:18px;font-weight:800;display:block}.tip span{color:#b9c6d8;font-size:15.5px}
</style><span class="badge">${esc(S.badge)}</span><h1>${esc(S.icon || '')} ${esc(S.q)}</h1>${S.sub ? `<div class="sub">${esc(S.sub)}</div>` : ''}
<div class="row">${wide ? SHOT() : ''}<div class="steps">${steps.map((s, i) => `<div class="st"><div class="n">${i + 1}</div><b>${md(s.t)}</b><span>${md(s.d)}</span></div>`).join('')}</div>
${shot && !wide ? SHOT() : ''}</div>
${tips.length ? `<div class="tips">${tips.map(t => `<div class="tip"><b>${md(t.t)}</b><span>${md(t.d)}</span></div>`).join('')}</div>` : ''}`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 600 }, deviceScaleFactor: 2 });
  await p.setContent(html); await p.waitForTimeout(300);
  await p.screenshot({ path: out, fullPage: true }); await b.close(); console.log('wrote ' + out);
})();
