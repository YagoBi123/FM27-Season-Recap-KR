/* Yagobi: three pages that get better as the years go by (tide-v1, jacob 12-31 "셋 다 만들기").
   young  스카우팅 › 찾기 › 유망주 50        fifty men of 21 or under, kept every December and opened again years later
   duel   이적 장부 › 라이벌 대결 · 이적시장 결산   our window against a rival's, judged on the last day and once more when the season ends
   index  이적 장부 › 팀 주가지수            the squad's shown values as one line, 100 on the day it began
   app.js wakes it only on a day something is due (careerKey 'tide' {n: next day, c: club, e: season judged, g: last day}), never during a match.
   Only values FM shows anybody. Nothing is sent to FM.
   Stores: careerKey 'young50' {l:[…]} (6 lists) · 'winduel' {w:[…]} (8 windows) · 'sqindex.<club>' (one row a week, one a month after two years). */
(function () {
'use strict';
const Y = window.YG; if (!Y || !window.YG_LG || Y.mods.tide) return;
const H = window.YG_LG(), esc = H.esc, cn = H.cleanName, ln = H.lastName;
const UI = { yr: null, man: null, all: false, win: null, riv: null, part: null, rg: 'season' };
const DAY = 864e5, day = t => String(t || '').slice(0, 10), days = (a, b) => Math.round((Date.parse(day(b)) - Date.parse(day(a))) / DAY), plus = (t, n) => new Date(Date.parse(day(t)) + n * DAY).toISOString().slice(0, 10);
const md = t => +day(t).slice(5, 7) + '월 ' + +day(t).slice(8, 10) + '일';
const bat = s => { const c = String(s).charCodeAt(String(s).length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0; };
const jo = (s, a, b) => s + (bat(s) ? a : b);
const mid = p => { const a = Y.parseMoney(p.valueMin), b = Y.parseMoney(p.valueMax), v = a != null && b != null ? (a + b) / 2 : a ?? b; return v > 0 ? v : null; };
// The money the values are written in. A switch from pounds to won is not a rise.
const unit = p => String(p.valueMax || p.valueMin || '').replace(/[\d.,\s~+-]|[KMB](?![a-z])|천|만|억|조/gi, '');
const pk = p => p.id != null ? 'i' + p.id : 'n' + cn(p.name || p.player || '');
const $v = v => v > 0 ? Y.moneyShown(v) : '모름';
const posT = p => { try { return p ? (Y.fm642 ? Y.fm642(p) : p) : ''; } catch (e) { return p || ''; } };

// One nest under three ids: some themes restyle every button and small text of the page with an id of their own.
const CSS = `
.ti{--ti-gold:#f7c859;--ti-goldi:#201709;--ti-blue:#7fb1ff;--ti-red:#ff9c8f;--ti-green:#6fdca4;--ti-fill:#4fc58a;--ti-line:var(--lay-line,var(--line));--ti-bd:color-mix(in srgb,var(--ink) 24%,transparent);
 container-type:inline-size;color:var(--ink);font-size:14px;line-height:1.5;word-break:keep-all;overflow-wrap:anywhere}
html[data-theme="light"] .ti{--ti-gold:#8a5a00;--ti-goldi:#fff;--ti-blue:#1c5cb8;--ti-red:#a93425;--ti-green:#14653d;--ti-fill:#2f9465}
:is(.ti,#ti#ti#ti){
small{font-size:13px!important}
:is(h3,h4,p){margin:0}h3{font-size:19px;line-height:1.35}h4{font-size:23px;line-height:1.3}
.ti-sub{font-size:13px;color:var(--muted)}
.ti-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;margin-bottom:12px}
.ti-note{font-size:13px;color:var(--muted);margin-top:14px!important;max-width:90ch}.ti-empty{padding:18px 0;color:var(--muted);max-width:60ch}
.ti-say{border-left:4px solid var(--ti-gold);padding:8px 14px;margin-top:16px!important;font-size:15px;font-weight:650;background:var(--soft)}
.red{color:var(--ti-red)}.blue{color:var(--ti-blue)}.green{color:var(--ti-green)}.gold{color:var(--ti-gold)}
.ti-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:16px}.ti-chips>span{margin-left:auto;font-size:13px;color:var(--muted)}
.ti-chips :is(button,select){font:inherit;font-size:13px;font-weight:700;padding:6px 11px;min-height:34px;border-radius:8px;border:1px solid var(--ti-bd);background:var(--soft);color:var(--ink);cursor:pointer;max-width:100%}
.ti-chips button.on{border-color:var(--ti-gold);box-shadow:inset 0 0 0 1px var(--ti-gold)}.ti-chips button[disabled]{opacity:.7;cursor:default}
:is(button,select,summary):focus-visible{outline:2px solid var(--ti-blue);outline-offset:2px}
.ti-two{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(260px,1fr);gap:28px;align-items:start;max-width:1180px}
.ti-kv{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-bottom:1px solid var(--ti-line)}.ti-kv span{color:var(--muted)}.ti-kv b{font-size:16px;text-align:right;font-variant-numeric:tabular-nums}
.ti-tag{font-size:13px;font-weight:700}
.ti-3{display:flex;flex-wrap:wrap;gap:6px 28px;margin-top:16px;padding:12px 14px;border-radius:8px;background:var(--soft)}.ti-3 b{display:block;font-size:24px;line-height:1.2}.ti-3 small{font-size:13px;color:var(--muted)}
.ti-slope{display:grid;grid-template-columns:minmax(0,1fr) minmax(60px,1fr) minmax(0,1.15fr);gap:0 8px}.ti-slope>small{font-size:13px;color:var(--muted);padding-bottom:4px}.ti-slope>small:last-of-type{text-align:right}
.ti-slope svg{width:100%;height:100%;display:block;overflow:visible}
.ti-m{display:flex;align-items:center;gap:9px;width:100%;height:40px;min-height:0;padding:0 6px;border:0;border-radius:6px;background:none;color:var(--ink);font:inherit;font-size:15px;text-align:left;cursor:pointer;box-shadow:none}
.ti-m:hover,.ti-m.on{background:var(--soft)}.ti-m i{font-style:normal;font-weight:800;min-width:24px;text-align:right;font-variant-numeric:tabular-nums}.ti-m b{font-weight:500;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}.ti-m:is(.gold,.red) b{font-weight:800}.ti-m small{font-size:13px;color:var(--muted);white-space:nowrap}
.ti-m.gold{color:var(--ti-gold)}.ti-m.red{color:var(--ti-red)}
.ti-two:has(.ti-50)>aside{position:sticky;top:128px}
.ti-50{columns:2;column-gap:28px}.ti-50 .ti-m{break-inside:avoid;height:46px;border-bottom:1px solid var(--ti-line);border-radius:0}.ti-50 .ti-m>span{flex:1;min-width:0}.ti-50 .ti-m>span :is(b,small){display:block;overflow:hidden;text-overflow:ellipsis;line-height:1.35}.ti-50 .ti-m>em{font-style:normal;text-align:right;font-weight:700;font-size:14px;white-space:nowrap}.ti-50 .ti-m>em small{display:block;font-weight:400}
.ti-lm{max-width:860px;margin:14px 0 20px}.ti-lm .ti-say{margin:0 0 12px!important}.ti-lr{display:grid;grid-template-columns:minmax(84px,150px) minmax(0,1fr) 78px;gap:12px;align-items:center;min-height:28px}.ti-lr>b{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ti-lr>small{color:var(--muted);white-space:nowrap}.ti-lr>div{position:relative;height:28px}.ti-lr i{position:absolute;left:0;top:9px;height:10px;border-radius:5px;background:color-mix(in srgb,var(--ink) 38%,transparent)}.ti-lr i.in{background:var(--ti-fill)}.ti-lr s{position:absolute;top:0;bottom:0;width:1px;background:var(--ti-line)}.ti-lr.hot i{background:var(--ti-gold)}.ti-lr.hot>b{font-weight:800;color:var(--ti-gold)}.ti-lr.ax{min-height:18px}.ti-lr.ax>div{height:18px}.ti-lr.ax>div small{position:absolute;transform:translateX(-50%);color:var(--muted)}
& details>summary{cursor:pointer;font-weight:700;padding:12px 0}
.ti-vs{max-width:900px}.ti-score{display:grid;grid-template-columns:1fr auto 1fr;gap:24px;align-items:center;text-align:center;padding:4px 0 14px}.ti-score b{display:block;font-size:24px;line-height:1.3}.ti-big{font-size:48px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap}.ti-big em{font-style:normal;font-size:20px;font-weight:700;color:var(--muted);margin:0 10px}
.ti-r{display:grid;grid-template-columns:1fr minmax(96px,150px) 1fr;gap:16px;align-items:center;padding:10px 0;border-top:1px solid var(--ti-line);font-size:18px;font-variant-numeric:tabular-nums}.ti-r>div:first-child{text-align:right}.ti-r>em{font-style:normal;font-size:13px;color:var(--muted);text-align:center}.ti-r>div{color:var(--muted);font-weight:600;min-width:0}.ti-r small{display:block;font-size:13px;font-weight:400;color:var(--muted)}.ti-r>.w{font-weight:850}.ti-r>.w.a{color:var(--ti-blue)}.ti-r>.w.b{color:var(--ti-red)}
&.ti-box{margin-top:12px;padding:12px 14px;background:var(--soft);border-radius:3px}&.ti-box .ti-score{padding:0 0 8px}&.ti-box .ti-score b{font-size:18px}&.ti-box .ti-big{font-size:32px}&.ti-box .ti-r{padding:6px 0;font-size:15px}&.ti-box .ti-vs{max-width:none}&.ti-box .ti-say{background:none;padding:2px 12px;margin-top:8px!important;font-size:14px}&.ti-box .ti-chips{margin-bottom:8px}
.ti-now{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px}.ti-now>b{font-size:46px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}.ti-now>span{font-size:18px;font-weight:750}.ti-now>div{margin:0 0 0 auto}
.ti-ch{position:relative;height:320px;margin:26px 0 30px 40px}.ti-ch svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.ti-ch>small{position:absolute;font-size:12px;color:var(--muted);white-space:nowrap}
.ti-ev{position:absolute;transform:translate(-50%,-50%);width:16px;height:16px;min-height:0;padding:0;border-radius:50%;border:3px solid var(--ti-gold);background:var(--panel,#15191d);box-shadow:none}button.ti-ev{cursor:pointer}
.ti-lb{position:absolute;font-size:13px;font-weight:700;white-space:nowrap;transform:translateX(-50%)}.ti-lb.r{transform:translateX(-100%)}.ti-lb.l{transform:none}.ti-lb.u{transform:translateX(-98%)}
@container (max-width:820px){.ti-two{grid-template-columns:minmax(0,1fr)}}
@container (max-width:560px){.ti-50{columns:1}.ti-score{gap:10px}.ti-score b{font-size:17px}.ti-big{font-size:34px}.ti-r{font-size:15px;gap:8px}.ti-ch{height:230px}}
}
`;
function css() { if (document.getElementById('ti-css')) return; const s = document.createElement('style'); s.id = 'ti-css'; s.textContent = CSS; document.head.appendChild(s); }
const wrap = (id, h) => { css(); return `<section class="ti" id="ti-${id}">${h}</section>`; };
const head = (t, s) => `<div class="ti-head"><h3>${t}</h3><span class="ti-sub">${s}</span></div>`;
const chip = (k, v, t, on, more) => `<button type="button" data-ti${k}="${esc(v)}" aria-pressed="${!!on}" class="${on ? 'on' : ''}"${more || ''}>${t}</button>`;

// Everybody whose value we can see, newest reading first. Older than about half a year is not "now".
function seen(d) {
  const M = new Map(), now = day(d.gameDate), add = (p, at, ours) => {
    if (!p || !(p.name || p.player)) return; const k = pk(p), v = mid(p); if (v == null && !ours || M.has(k)) return;
    if (!ours && (!at || days(at, now) > 200 || days(at, now) < 0)) return;
    M.set(k, { k, id: p.id, n: cn(p.name || p.player), age: +p.age || null, pos: p.bestPos || p.pos || '', c: ours ? d.club : p.club || p.nowClub || '', v, r: +p.rating > 0 ? +p.rating : null, m: p.minutes > 0 ? p.minutes : (p.apps || 0) * 70, a: +p.apps || 0, l: p.lvl || 1, u: unit(p), ours: !!ours });
  };
  (d.squad || []).forEach(p => add(p, now, !loanIn(p)));
  [d.scouting, d.scouted, d.scoutSearch, d.gone].forEach(L => (L || []).forEach(p => add(p, now)));
  const wm = Y.scWorldMeta && Y.scWorldMeta(d); (Y.scWorldRows && Y.scWorldRows(d) || []).forEach(p => add(p, wm && wm.date || now));
  Object.values((Y.loadJson(Y.careerKey(d, 'scpool'), null) || {}).p || {}).forEach(e => { if (e && e.raw) add({ ...e.raw, name: e.raw.name || e.n, club: e.c || e.raw.club }, e.l); });
  return M;
}
const loanIn = p => !!p.loanedIn;

// ═════ 유망주 50 ═════
const yKey = d => Y.careerKey(d, 'young50');
function yGet(d) { const s = Y.loadJson(yKey(d), null); return s && Array.isArray(s.l) ? s : { v: 1, l: [] }; }
// Value first, then how he plays and how young he is. A log scale, so the kind of money does not change the order.
const hope = x => Math.log10(x.v) * 22 + (x.r ? (x.r - 6.7) * 9 * Math.min(1, x.m / 900) * Math.min(1.2, Math.max(.5, x.l)) : 0) + (21 - x.age) * 1.5;
function young50(d, M) { return [...M.values()].filter(x => x.age > 0 && x.age <= 21 && x.v > 0).sort((a, b) => hope(b) - hope(a) || (a.n < b.n ? -1 : 1)); }
function yYear(d) { const t = day(d.gameDate), m = +t.slice(5, 7), y = +t.slice(0, 4); return m === 12 ? y : m === 1 ? y - 1 : null; }
function budget(d) { const b = d.market && +d.market.transferBudgetRaw; return b > 0 ? b * (Y.moneyRate(d) || 1) : null; }
function yMake(d, y, A) {
  const wm = Y.scWorldMeta && Y.scWorldMeta(d), bd = {}; try { const B = Y.scStore(d).board || {}; Object.keys(B).forEach(k => { bd[k] = 1; bd['n' + cn(B[k].name || '')] = 1; }); } catch (e) { }
  return { y, t: day(d.gameDate), lg: wm && wm.n || 0, of: A.length, b: budget(d), u: A[0] && A[0].u || '', c: d.club, m: A.slice(0, 50).map(x => [x.k, x.n, x.age, x.pos, x.c, Math.round(x.v), x.r, x.ours ? 1 : 0, bd[x.k] || bd['n' + x.n] ? 1 : 0, x.id ?? null]), h: {} };
}
const YMIN = 20;
function yTick(d) {
  const s = yGet(d), now = day(d.gameDate), y = yYear(d); let ch = false;
  const keep = s.l.filter(L => L.t <= now); if (keep.length !== s.l.length) { s.l = keep; ch = true; }   // an earlier save was loaded
  if (y && !s.l.some(L => L.y === y)) {
    const M = seen(d), A = young50(d, M);
    if (A.length >= YMIN) {
      s.l.forEach(L => { L.h[y] = L.m.map(r => { const x = M.get(r[0]); return x && x.v && x.u === L.u ? Math.round(x.v) : 0; }); });
      s.l.push(yMake(d, y, A)); s.l.sort((a, b) => a.y - b.y); if (s.l.length > 6) s.l = s.l.slice(-6); ch = true;
      const old = s.l.find(L => L.y === y - 3);
      try { Y.toast('🌟', y + ' 유망주 50 발표', '1위는 ' + A[0].n + (old ? '. 3년 전 명단도 다시 열어 보세요.' : '. 스카우팅의 유망주 50에서 봐요.'), 'info'); } catch (e) { }
    }
  }
  if (ch) Y.saveJson(yKey(d), s);
  // the next day to look: December, or a few days later while the list is still too short
  const Y0 = +now.slice(0, 4), done = q => s.l.some(L => L.y === q);
  if (y && !done(y)) return plus(now, 3);
  return (+now.slice(5, 7) === 12 ? Y0 + 1 : Y0) + '-12-01';
}
function yBack(d, L, M) {
  const R = L.m.map((r, i) => { const x = M.get(r[0]), ok = x && x.v && x.u === L.u; return { i: i + 1, k: r[0], n: r[1], age: r[2], pos: r[3], c: r[4], v0: r[5], own0: r[7], bd: r[8], x, v: ok ? x.v : null, ours: !!(x && x.ours) }; });
  R.filter(r => r.v).sort((a, b) => b.v - a.v).forEach((r, i) => { r.to = i + 1; });
  R.forEach(r => { r.miss = !!(!r.own0 && !r.ours && r.v && r.to <= 12 && r.v >= r.v0 * 2.5 && L.b > 0 && r.v0 <= L.b); });
  return R;
}
function yPick(R) {
  const S = new Set(), put = l => l.forEach(r => { if (S.size < 12) S.add(r); });
  put(R.slice(0, 4)); put(R.filter(r => r.miss).sort((a, b) => a.to - b.to).slice(0, 2)); put(R.filter(r => r.ours).slice(0, 3)); put(R.filter(r => r.to && r.to <= 8).sort((a, b) => a.to - b.to)); put(R.slice(4, 8));
  return [...S];
}
const span = n => Math.max(1, Math.round(n / 365));
function young(d) {
  const s = yGet(d), now = day(d.gameDate), M = seen(d), A = young50(d, M), cy = +now.slice(0, 4), t = '유망주 50', sub = '해마다 21세 이하 유망주를 최대 50명까지 뽑아요';
  const pub = [...s.l].filter(L => L.t <= now).sort((a, b) => b.y - a.y), live = A.length >= 5 && !(pub[0] && days(pub[0].t, now) < 60);
  if (!pub.length && A.length < 5) return wrap('young', head(t, sub) + '<p class="ti-empty">아직 본 어린 선수가 모자라요. 전체 선수 훑기를 한 번 하면 지금 순위가 바로 나오고, 12월에 첫 명단이 남아요.</p><button type="button" class="ghost" data-sctab="world">전체 선수 훑기 열기</button>');
  const old = L => days(L.t, now) >= 300, best = pub.find(L => span(days(L.t, now)) === 3 && old(L));
  let cur = UI.yr === 'live' && live ? 'live' : pub.find(L => String(L.y) === UI.yr) || (best || (live ? 'live' : pub[0])); const prov = cur === 'live';
  const chips = '<div class="ti-chips" role="group" aria-label="명단 고르기">' + (live ? chip('yr', 'live', '지금 순위', prov) : '') + pub.map(L => chip('yr', L.y, L.y + (old(L) ? ', ' + span(days(L.t, now)) + '년 뒤' : ' 발표'), L === cur)).join('');
  if (prov) cur = yMake(d, cy, A);
  const from = `<span>${cur.lg ? cur.lg + '개 리그에서 본 ' : ''}21세 이하 ${cur.of}명 가운데 뽑음</span></div>`;
  const R = yBack(d, cur, M), aged = !prov && old(cur), prev = pub.find(L => L.y === cur.y - 1), was = prev ? new Map(prev.m.map((r, i) => [r[0], i + 1])) : null;
  const S = aged ? yPick(R) : null, def = aged ? S.find(r => r.miss) || S.find(r => r.ours) || S[0] : R[0], man = R.find(r => r.k === UI.man) || def;
  const cl = r => r.miss ? ' red' : r.ours ? ' gold' : '', B = (r, h) => `<button type="button" class="ti-m${cl(r)}${r === man ? ' on' : ''}" data-timan="${esc(r.k)}" title="${esc(r.n)}">${h}</button>`;
  const list = `<div class="ti-50">${R.map(r => { const w = was && was.get(r.k), mv = was ? !w ? '새 얼굴' : w === r.i ? '그대로' : w > r.i ? '▲' + (w - r.i) : '▼' + (r.i - w) : ''; return B(r, `<i>${r.i}</i><span><b>${esc(r.n)}</b><small>${esc([r.age + '세', posT(r.pos), r.c].filter(Boolean).join(' · '))}</small></span><em>${$v(r.v0)}<small>${r.ours ? '우리 팀' : mv}</small></em>`); }).join('')}</div>`;
  let main, say = '';
  if (aged) {
    const l = [...S].sort((a, b) => a.i - b.i), r = S.filter(x => x.to).sort((a, b) => a.to - b.to).concat(S.filter(x => !x.to)), HH = l.length * 40, yy = i => i * 40 + 20;
    const line = l.map((x, i) => { if (!x.to) return ''; const j = r.indexOf(x), c = x.miss ? 'var(--ti-red)' : x.ours ? 'var(--ti-gold)' : 'var(--muted)', w = x.miss || x.ours || x === man; return `<path d="M0 ${yy(i)}C45 ${yy(i)} 55 ${yy(j)} 100 ${yy(j)}" fill="none" stroke="${c}" stroke-width="${w ? 4 : 2}" opacity="${w ? 1 : .55}" vector-effect="non-scaling-stroke"/>`; }).join('');
    main = `<div><div class="ti-slope"><small>${cur.y}년 순위</small><small></small><small>지금 몸값으로 다시 매긴 순위</small><div>${l.map(x => B(x, `<i>${x.i}</i><b>${esc(x.n)}</b>`)).join('')}</div><svg viewBox="0 0 100 ${HH}" preserveAspectRatio="none" style="height:${HH}px" aria-hidden="true">${line}</svg><div>${r.map(x => B(x, `<i>${x.to || ''}</i><b>${esc(x.n)}</b><small class="${cl(x).trim()}">${x.to ? x.miss ? '놓침' : x.ours ? '우리 팀' : '' : '소식 없음'}</small>`)).join('')}</div></div></div>`;
    const n = span(days(cur.t, now)), ms = R.filter(x => x.miss).sort((a, b) => a.to - b.to)[0], us = R.filter(x => x.ours && x.v).sort((a, b) => a.to - b.to)[0];
    say = ms ? `${esc(jo(ms.n, '은', '는'))} 예산 안에 있던 ${ms.i}위였는데 ${n}년 만에 ${ms.to}위가 됐어요.${ms.bd ? ' 그때 내 명단에도 있었어요.' : ''}` : us ? `그해 ${us.i}위 ${esc(jo(us.n, '이', '가'))} 지금 우리 팀에 있어요. 다시 세우면 ${us.to}위예요.` : '';
  } else main = list;
  const row = (a, b, c) => `<div class="ti-kv"><span>${a}</span><b${c ? ` class="${c}"` : ''}>${b}</b></div>`, x = man.x, moved = x && x.c && x.c !== man.c, same = man.v && man.v0;
  const hist = Object.keys(cur.h || {}).sort().map(k => [k, cur.h[k][man.i - 1]]).filter(q => q[1] > 0);
  const side = `<aside><div class="ti-tag${man.miss ? ' red' : man.ours ? ' gold' : ' ti-sub'}">${man.miss ? '놓친 선수' : man.ours ? '우리 선수' : cur.y + '년 ' + man.i + '위'}</div><h4>${esc(man.n)}</h4><p class="ti-sub">${esc([posT(man.pos), x && x.age ? '지금 ' + x.age + '세' : aged ? '' : man.age + '세'].filter(Boolean).join(', '))}</p>`
    + (aged ? row(cur.y + '년 12월', `${man.i}위, ${$v(man.v0)}`) + hist.map(q => row(q[0] + '년 12월', $v(q[1]))).join('') + row('지금', man.v ? `${man.to}위, ${$v(man.v)}` : '소식 없음', !same ? '' : man.v >= man.v0 ? 'green' : 'red') : row('몸값', $v(man.v0)))
    + row(aged && moved ? '그때 소속' : '소속', esc(man.c || '모름')) + (aged && moved ? row('지금 소속', esc(x.c)) : '') + (x && x.r ? row('이번 시즌 평점', x.r.toFixed(2)) : '')
    + (aged && !man.own0 && cur.b && man.v0 ? row('그때 우리 이적 예산', $v(cur.b)) : '')
    + (aged ? `<div class="ti-3"><div><b class="gold">${R.filter(r => r.ours).length}명</b><small>우리 팀</small></div><div><b>${R.filter(r => r.v && r.v >= r.v0 * 2).length}명</b><small>몸값 두 배 이상</small></div><div><b>${R.filter(r => !r.v).length}명</b><small>소식 없음</small></div></div>` : '') + '</aside>';
  return wrap('young', head(t, sub) + chips + from + `<div class="ti-two">${main}${side}</div>` + (say ? `<p class="ti-say">${say}</p>` : '')
    + (aged ? `<details${UI.all ? ' open' : ''} data-tiall><summary>${cur.y}년 ${R.length}명 모두 보기</summary>${list}</details>` : '')
    + `<p class="ti-note">${prov ? '아직 발표 전이라 날마다 바뀌어요. 12월에 그날 모습 그대로 남겨요. ' : ''}야고비가 읽은 선수 안에서만 뽑아요. 게임에 보이는 몸값을 가장 크게 보고, 평점과 출전, 나이를 더해요.${aged ? ' 소식 없음은 최근 반년 동안 다시 보지 못한 선수예요.' : ''}</p>`);
}

// ═════ 라이벌과 이적시장 대결 ═════
const dKey = d => Y.careerKey(d, 'winduel');
function dGet(d) { const s = Y.loadJson(dKey(d), null); return s && Array.isArray(s.w) ? s : { v: 1, w: [] }; }
const rows = d => (d.stats && d.stats.transfers || []).filter(t => t && t.team);
const amount = (raw, text, rate) => raw != null ? +raw || 0 : (Y.parseMoney(text) || 0) / (rate || 1);
function dTick(d) {
  const s = dGet(d), now = day(d.gameDate); let ch = false, next = null;
  const keep = s.w.filter(w => w.t <= now); if (keep.length !== s.w.length) { s.w = keep; ch = true; }
  s.w.forEach(w => { if (w.end && w.end.t > now) { w.end = null; ch = true; } if (w.sent && w.sent > now) { delete w.sent; ch = true; } });
  const W = Y.windowsAround(d), w = W.find(w => now >= w.from && now <= plus(w.to, 12)), L = rows(d), rate = Y.moneyRate(d), money = L.some(t => amount(t.spentRaw, t.spent, rate) + amount(t.receivedRaw, t.received, rate) > 0);
  if (w && L.length >= 2 && L.some(t => t.mine) && money) {
    const tb = L.slice(0, 30).map(t => [t.team, t.logo ?? null, Math.round(amount(t.spentRaw, t.spent, rate)), Math.round(amount(t.receivedRaw, t.received, rate)), t.inCount ?? null, t.outCount ?? null, t.topSigning ? cn(t.topSigning) : '', Math.round(amount(t.topSigningRaw, t.topSigningFee, rate)), t.mine ? 1 : 0]);
    const sum = T => T.reduce((a, r) => a + r[2] + r[3], 0), old = s.w.find(x => x.id === w.id && x.c === d.club);
    // FM starts its counters again some day after the window: a smaller total in the same league is that, not news
    if (!old || old.dv !== (d.division || '') || sum(tb) >= sum(old.tb)) {
      const n = { id: w.id, name: w.name, to: w.to, t: now, c: d.club, dv: d.division || '', tb, end: null };
      if (old) s.w[s.w.indexOf(old)] = n; else s.w.push(n); if (s.w.length > 8) s.w = s.w.slice(-8); ch = true;
    }
  }
  if (d.seasonComplete) s.w.forEach(w => {
    if (w.end || w.c !== d.club || w.dv !== (d.division || '') || w.to >= now || days(w.to, now) > 330 || !(d.table || []).length) return;
    const M = [...seen(d).values()], r = {}; w.tb.forEach(t => { const x = t[6] && M.find(x => x.n === t[6] && (t[8] ? x.ours : x.c === t[0])); if (x && x.r && x.a >= 5) r[t[0]] = +x.r.toFixed(2); });
    w.end = { t: now, p: Object.fromEntries(d.table.map((t, i) => [t.team, [t.pos || i + 1, t.points ?? null]])), r }; ch = true;
  });
  if (ch) Y.saveJson(dKey(d), s);
  if (w) next = plus(now, 5); else { const n = W.map(w => w.from).concat((+now.slice(0, 4) + 1) + '-01-01').filter(t => t > now).sort()[0]; next = n || plus(now, 30); }
  return next;
}
function rivals(d, w) {
  const T = new Map((d.table || []).map((t, i) => [t.team, t.pos || i + 1])), my = T.get(d.club) || 99, O = { derby: 0, fm: 1, born: 2 };
  return w.tb.filter(r => !r[8]).map(r => { const v = Y.rivalOf(d, r[0]), o = v && O[v.tier] != null ? O[v.tier] : 9; return { r, o, g: Math.abs((T.get(r[0]) || 99) - my) }; }).sort((a, b) => a.o - b.o || a.g - b.g || (a.r[0] < b.r[0] ? -1 : 1));
}
function judge(w, a, b, end) {
  const c = (x, y) => x == null || y == null || x === y ? 0 : x > y ? 1 : -1, E = w.end, pa = E && E.p[a[0]], pb = E && E.p[b[0]], ra = E && E.r[a[0]], rb = E && E.r[b[0]];
  const m = v => v > 0 ? H.moneyRaw(DD, v) : '없음', who = r => r[6] && r[7] > 0 ? esc(r[6]) + ', ' + H.moneyRaw(DD, r[7]) : r[6] ? esc(r[6]) : '';
  const R = [['적게 쓴 돈', m(a[2]), m(b[2]), c(b[2], a[2])], ['선수를 팔아 번 돈', m(a[3]), m(b[3]), c(a[3], b[3])]];
  if (end) {
    if (a[6] && b[6]) R.push(['가장 비싼 영입의 활약', ra ? '평점 ' + ra.toFixed(2) : '기록 없음', rb ? '평점 ' + rb.toFixed(2) : '기록 없음', c(ra, rb), who(a), who(b)]);
    if (pa && pb) R.push(['시즌 순위', pa[0] + '위', pb[0] + '위', c(pb[0], pa[0]), pa[1] != null ? pa[1] + '점' : '', pb[1] != null ? pb[1] + '점' : '']);
  } else R.push(['가장 비싼 영입', m(a[7]), m(b[7]), c(a[7], b[7]), esc(a[6]), esc(b[6])]);
  return { R, a: R.filter(r => r[3] > 0).length, b: R.filter(r => r[3] < 0).length, gap: pa && pb && pa[1] != null && pb[1] != null ? pa[1] - pb[1] : null };
}
let DD = null;
function duelBody(d, w, live) {
  DD = d; const a = w.tb.find(r => r[8]), V = rivals(d, w); if (!a || !V.length) return '';
  const cur = V.find(x => x.r[0] === UI.riv) || V[0], b = cur.r, shut = day(d.gameDate) > w.to, end = !!w.end && UI.part !== 'dl', J0 = judge(w, a, b, false), J = end ? judge(w, a, b, true) : J0;
  const top = V.filter((x, i) => x.o < 9 || i < 4).slice(0, 5); if (!top.includes(cur)) top.push(cur);
  const rest = V.filter(x => !top.includes(x)).sort((x, y) => x.r[0] < y.r[0] ? -1 : 1);
  const chips = `<div class="ti-chips" role="group" aria-label="상대 고르기">${top.map(x => chip('riv', x.r[0], esc(x.r[0]), x === cur, x.o < 9 ? ' title="라이벌"' : '')).join('')}${rest.length ? `<select data-tirivs aria-label="다른 팀과 겨루기"><option value="">다른 팀</option>${rest.map(x => `<option>${esc(x.r[0])}</option>`).join('')}</select>` : ''}</div>`;
  const parts = w.end ? '<div class="ti-chips" role="group" aria-label="판정 시점">' + chip('part', 'dl', '마감 날 결과', !end) + chip('part', 'end', '시즌 끝 판정', end) + '</div>' : '';
  const res = j => j.a > j.b ? 1 : j.a < j.b ? -1 : 0, r0 = res(J0), r1 = res(J), nm = J => `<span class="blue">${J.a}</span><em>대</em><span class="red">${J.b}</span>`, was = end ? `<small class="ti-sub">마감 날 ${J0.a} 대 ${J0.b}</small>` : '';
  let say = !shut || live ? '이적시장이 닫힐 때까지 계속 바뀌어요.' : !end ? (r0 > 0 ? '이적시장은 우리가 이겼어요.' : r0 < 0 ? '이적시장은 상대가 이겼어요.' : '이적시장은 비겼어요.') + (w.end ? '' : ' 시즌이 끝나면 실제 성적으로 다시 판정해요.')
    : (r0 < 0 && r1 > 0 ? '마감 날에는 졌지만 시즌이 끝나고 뒤집었어요.' : r0 > 0 && r1 < 0 ? '마감 날에는 이겼는데 시즌이 끝나고 뒤집혔어요.' : r1 > 0 ? '시즌이 끝나고 봐도 우리 이적시장이 더 좋았어요.' : r1 < 0 ? '시즌이 끝나고 봐도 상대가 더 잘 샀어요.' : '시즌까지 지내 보니 무승부예요.') + (J.gap ? ` 승점은 ${Math.abs(J.gap)}점 ${J.gap > 0 ? '앞섰어요' : '뒤졌어요'}.` : '');
  return chips + parts + `<div class="ti-vs"><div class="ti-score"><div><b class="blue">${esc(a[0])}</b></div><div><div class="ti-big">${nm(J)}</div>${was}</div><div><b class="red">${esc(b[0])}</b></div></div>`
    + J.R.map(r => `<div class="ti-r"><div class="a${r[3] > 0 ? ' w' : ''}">${r[1]}${r[4] ? `<small>${r[4]}</small>` : ''}</div><em>${r[0]}</em><div class="b${r[3] < 0 ? ' w' : ''}">${r[2]}${r[5] ? `<small>${r[5]}</small>` : ''}</div></div>`).join('') + `<p class="ti-say">${say}</p></div>`;
}
function duel(d) {
  const L = dGet(d).w.filter(w => w.c === d.club).sort((a, b) => b.to < a.to ? -1 : 1), t = '라이벌과 이적시장 대결', sub = '이적시장이 닫히면 겨루고, 시즌이 끝나면 한 번 더 판정해요';
  const w = L.find(x => x.id === UI.win) || L[0], h = w && duelBody(d, w);
  if (!h) return wrap('duel', head(t, sub) + '<p class="ti-empty">다음 이적시장이 열리고 리그 이적 기록이 들어오면 여기서 겨뤄요. 같은 리그 팀이면 누구든 고를 수 있어요.</p>');
  return wrap('duel', head(t, sub) + (L.length > 1 ? '<div class="ti-chips" role="group" aria-label="이적시장 고르기">' + L.map(x => chip('win', x.id, esc(x.name), x === w)).join('') + '</div>' : `<p class="ti-sub" style="margin-bottom:10px">${esc(w.name)} 이적시장</p>`) + h
    + `<p class="ti-note">${md(w.t)}에 읽은 리그 이적 기록이에요. FM은 구단마다 가장 비싼 영입 한 명만 알려 줘요.${w.end ? ' 활약은 5경기 넘게 뛰고 야고비가 읽은 선수만 겨뤄요.' : ''}</p>`);
}
// The same page, small, inside 이적시장 결산.
function duelBox(d, r) {
  const w = r && dGet(d).w.find(w => w.id === r.id && w.c === r.club), h = w && duelBody(d, w, r.live); if (!h) return '';
  css(); return `<section class="ti ti-box" id="ti-box" data-w="${esc(r.id)}"${r.live ? ' data-live' : ''}><div class="ti-head"><b>라이벌과 대결</b></div>${h}</section>`;
}

// ═════ 우리 팀 주가지수 ═════
const iKey = d => Y.careerKey(d, 'sqindex.' + (d.club || ''));
function iGet(d) { const s = Y.loadJson(iKey(d), null); return s && Array.isArray(s.s) ? s : { v: 1, u: '', s: [], m: [], j: [], q: [] }; }
function iTick(d) {
  const S = iGet(d), now = day(d.gameDate); let ch = false;
  if (S.s.some(r => r[0] > now)) { S.s = S.s.filter(r => r[0] <= now); S.m = S.m.filter(r => r[0] <= now); S.q = S.q.filter(r => r[1] <= now); ch = true; }
  const last = S.s[S.s.length - 1];
  if (last && days(last[0], now) < 7) { if (ch) Y.saveJson(iKey(d), S); return plus(last[0], 7); }
  const men = (d.squad || []).filter(p => p.name && !loanIn(p)).map(p => ({ k: pk(p), n: cn(p.name), v: mid(p), u: unit(p), inj: !!p.injured })).filter(x => x.v);
  if (men.length < 8) { if (ch) Y.saveJson(iKey(d), S); return plus(now, 3); }
  const map = {}; men.forEach(x => { map[x.k] = [Math.round(x.v), x.n]; });
  const u = men[0].u, pm = S.m[S.m.length - 1]; let idx = last ? last[1] : 100;
  // only men who were here both times: buying and selling never moves the line
  if (last && pm && pm[0] === last[0] && S.u === u) { let a = 0, b = 0; Object.keys(map).forEach(k => { if (pm[1][k]) { a += pm[1][k][0]; b += map[k][0]; } }); if (a > 0) idx = idx * b / a; }
  const was = x => Math.max(x.v, S.u === u && pm && pm[1][x.k] ? pm[1][x.k][0] : 0), stars = [...men].sort((a, b) => was(b) - was(a)).slice(0, 8), hurt = men.filter(x => x.inj).map(x => x.k), ev = last ? stars.filter(x => x.inj && !S.j.includes(x.k)).map(x => x.n).slice(0, 1) : [];
  S.s.push([now, Math.round(idx * 100) / 100, men.reduce((a, x) => a + Math.round(x.v), 0)].concat(ev)); if (S.u !== u) S.m = []; S.m.push([now, map]); if (S.m.length > 6) S.m = S.m.slice(-6);
  S.j = hurt; S.u = u; if (d.season && !S.q.some(q => q[0] === d.season)) { S.q.push([d.season, now]); if (S.q.length > 30) S.q.shift(); }
  if (S.s.length > 110) { const cut = plus(now, -730), ms = {}; S.s = S.s.filter(r => { if (r[0] > cut) return true; const m = r[0].slice(0, 7); if (ms[m]) return false; return ms[m] = true; }); }
  Y.saveJson(iKey(d), S); return plus(now, 7);
}
const WK = ['첫째', '둘째', '셋째', '넷째', '다섯째'], week = t => +day(t).slice(5, 7) + '월 ' + WK[Math.ceil(+day(t).slice(8, 10) / 7) - 1] + ' 주';
function events(d, P) {
  const G = (Y.recordMatches(d) || []).filter(g => g.club === d.club && g.gf != null && !/친선|friendl/i.test(g.comp || '')).map(g => ({ d: day(g.date), o: g.opp, f: +g.gf, a: +g.ga })).filter(g => P.length && g.d > P[0][0]).sort((a, b) => a.d < b.d ? -1 : 1);
  let run = 0; G.forEach(g => { run = g.f > g.a ? run + 1 : 0; g.run = run; });
  const E = []; let gi = 0;
  for (let i = 1; i < P.length; i++) {
    const ch = P[i][1] - P[i - 1][1], seg = []; while (gi < G.length && G[gi].d <= P[i][0]) seg.push(G[gi++]);
    let e = null;
    if (ch < 0 && P[i][3]) e = { t: ln(P[i][3]) + ' 부상' };
    else if (ch > 0) { const w = seg.find(g => g.run === 5), b = seg.filter(g => g.f - g.a >= 3).sort((x, y) => y.f - y.a - x.f + x.a)[0]; if (w) e = { t: '5연승', g: w }; else if (b) e = { t: `${b.o}전 ${b.f}-${b.a}`, g: b }; }
    else if (ch < 0) { const b = seg.filter(g => g.a - g.f >= 3).sort((x, y) => y.a - y.f - x.a + x.f)[0]; if (b) e = { t: `${b.o}전 ${b.f}-${b.a}`, g: b }; }
    E[i] = e && { ...e, i, ch };
  }
  return E;
}
function index(d) {
  const S = iGet(d), t = '우리 팀 주가지수', sub = '선수단 몸값의 흐름을 선 하나로', N = S.s.filter(r => r[0] <= day(d.gameDate)), last = N[N.length - 1];
  if (!last) return wrap('index', head(t, sub) + '<p class="ti-empty">선수단 몸값을 읽으면 그날을 100으로 두고 매주 한 점씩 이어 그려요.</p>');
  const ss = (S.q.find(q => q[0] === d.season) || [])[1], f = { m3: plus(last[0], -92), season: ss || last[0], all: '' }[UI.rg]; let P = N.filter(r => r[0] >= f); if (P.length < 2) P = N.slice(-2);
  const ago = N.filter(r => days(r[0], last[0]) >= 25).pop() || (N.length > 1 ? N[0] : null), dm = ago ? last[1] - ago[1] : null, sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
  const top = `<div class="ti-now"><b>${last[1].toFixed(1)}</b>${dm != null ? `<span class="${dm >= 0 ? 'green' : 'red'}">${days(ago[0], last[0]) >= 25 ? '한 달 새' : '시작한 뒤'} ${sg(dm)}</span>` : ''}<div class="ti-chips" role="group" aria-label="기간">${[['m3', '3개월'], ['season', '이번 시즌'], ['all', '전체']].map(x => chip('rg', x[0], x[1], UI.rg === x[0])).join('')}</div></div>`;
  let ch, say = '';
  if (N.length < 2) ch = `<p class="ti-empty">${md(last[0])}을 100으로 두고 기록을 시작했어요. 게임에서 한 주가 지나면 선이 그려져요.</p>`;
  else {
    const vs = P.map(r => r[1]), lo0 = Math.min(...vs), hi0 = Math.max(...vs), pad = Math.max(1.5, (hi0 - lo0) * .16), lo = lo0 - pad, hi = hi0 + pad, t0 = Date.parse(P[0][0]), t1 = Date.parse(last[0]), X = r => (Date.parse(r[0]) - t0) / (t1 - t0 || 1) * 100, V = v => (hi - v) / (hi - lo) * 100;
    const st = [1, 2, 5, 10, 20, 50, 100].find(s => (hi - lo) / s <= 5) || 200, gr = []; for (let g = Math.ceil(lo / st) * st; g <= hi; g += st) gr.push(g);
    const pts = P.map(r => X(r).toFixed(2) + ' ' + V(r[1]).toFixed(2)), E = events(d, P), pick = [];
    E.filter(Boolean).sort((a, b) => Math.abs(b.ch) - Math.abs(a.ch)).forEach(e => { if (pick.length < 4 && X(P[e.i]) < 88 && X(P[e.i]) > 4 && pick.every(q => Math.abs(X(P[q.i]) - X(P[e.i])) > 16)) pick.push(e); });
    const mt = [], n0 = new Date(t0); for (let y = n0.getUTCFullYear(), m = n0.getUTCMonth() + 1; ; m++) { const q = Date.UTC(y, m, 1); if (q > t1) break; mt.push(new Date(q).toISOString().slice(0, 10)); }
    const each = Math.ceil(mt.length / 8), mk = mt.filter((x, i) => i % each === 0);
    const id = g => { const r = g && (Y.mcStore(d).list || []).find(m => day(m.date) === g.d && (m.home === g.o || m.away === g.o)); return r ? r.id : ''; };
    ch = `<div class="ti-ch"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${md(P[0][0])} ${P[0][1].toFixed(1)}에서 ${md(last[0])} ${last[1].toFixed(1)}"><g stroke="var(--ti-line)">${gr.map(g => `<path d="M0 ${V(g)}H100" vector-effect="non-scaling-stroke"${g === 100 ? ' stroke-dasharray="6 5"' : ''}/>`).join('')}</g><path d="M${pts.join('L')}L100 100L0 100Z" fill="var(--ti-fill)" opacity=".14"/><path d="M${pts.join('L')}" fill="none" stroke="var(--ti-fill)" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`
      + gr.map(g => `<small style="right:calc(100% + 8px);top:calc(${V(g)}% - 9px)">${g}</small>`).join('') + mk.map(m => `<small style="left:${X([m])}%;top:calc(100% + 6px)${X([m]) > 95 ? ';transform:translateX(-100%)' : ''}">${m.slice(5, 7) === '01' ? m.slice(0, 4) + '년 ' : ''}${+m.slice(5, 7)}월</small>`).join('')
      + pick.concat({ i: P.length - 1, t: '지금', ch: 1 }).map(e => { const x = X(P[e.i]), y = V(P[e.i][1]), k = e.g && id(e.g), up = e.ch > 0; return `<${k ? `button type="button" data-timatch="${esc(k)}" title="이 경기 보기" aria-label="${esc(e.t)} 경기 보기"` : 'i'} class="ti-ev" style="left:${x}%;top:${y}%"></${k ? 'button' : 'i'}><span class="ti-lb${x > 90 ? ' r' : x < 14 ? ' l' : up ? ' u' : ''}" style="left:${x}%;top:calc(${y}% ${up ? '- 32px' : '+ 12px'})">${esc(e.t)}</span>`; }).join('') + '</div>';
    const D = P.slice(1).map((r, i) => ({ i: i + 1, ch: r[1] - P[i][1] })), hi1 = D.reduce((a, b) => b.ch > a.ch ? b : a), lo1 = D.reduce((a, b) => b.ch < a.ch ? b : a), why = x => E[x.i] ? `(${esc(E[x.i].t)})` : '';
    if (D.length >= 3 && (hi1.ch >= .5 || lo1.ch <= -.5)) say = [hi1.ch >= .5 ? `가장 크게 오른 건 ${week(P[hi1.i][0])}${why(hi1)}예요.` : '', lo1.ch <= -.5 ? `가장 크게 떨어진 건 ${week(P[lo1.i][0])}${why(lo1)}예요.` : ''].filter(Boolean).join(' ');
  }
  // who moved it: today's record against the one about a month older
  const m1 = S.m[S.m.length - 1], m0 = S.m.filter(m => m1 && days(m[0], m1[0]) >= 21).pop() || (S.m.length > 1 ? S.m[0] : null);
  const mv = m0 ? Object.keys(m1[1]).filter(k => m0[1][k]).map(k => ({ n: m1[1][k][1], p: (m1[1][k][0] / m0[1][k][0] - 1) * 100 })).filter(x => Math.abs(x.p) >= 1).sort((a, b) => b.p - a.p) : [];
  const li = (L, c, tt) => L.length ? `<div class="ti-tag ${c}" style="margin-top:14px">${tt}</div>` + L.map(x => `<div class="ti-kv"><span style="color:var(--ink)">${esc(x.n)}</span><b class="${c}">${x.p > 0 ? '+' : '−'}${Math.abs(Math.round(x.p))}%</b></div>`).join('') : '';
  const side = `<aside><span class="ti-sub">선수단 전체 몸값</span><div style="font-size:26px;font-weight:800;line-height:1.3">${$v(last[2])}</div>` + (P.length > 1 && P[0] !== last && S.m[0] ? `<span class="ti-sub">${md(P[0][0])} ${$v(P[0][2])}</span>` : '') + li(mv.filter(x => x.p > 0).slice(0, 3), 'green', '최근 한 달 끌어올린 선수') + li(mv.filter(x => x.p < 0).slice(-3).reverse(), 'red', '끌어내린 선수') + '</aside>';
  return wrap('index', head(t, sub) + `<div class="ti-two"><div>${top}${ch}</div>${side}</div>` + (say ? `<p class="ti-say">${say}</p>` : '')
    + `<p class="ti-note">${md(N[0][0])}을 100으로 두고 한 주에 한 번 남겨요. 두 번 모두 우리 팀에 있던 선수끼리만 비교해서, 사고판 것으로는 오르내리지 않아요. 표시한 일은 같은 주에 있었던 일이고 까닭이라고 단정하지는 않아요. 임대로 온 선수는 빼요.</p>`);
}

// ═════ 승격의 마지막 한 명 ═════
// The eleven who played most in a season that ended with a promotion or a title, and the day each of them left. Shown in 승격 멤버 동창회.
// careerKey 'lastman.<club>' {y:{season:{w:[[name,id,apps]],o:{name:[day,about]},q:{name:day missed},s:said}}} · about 1 = known only to the season.
const lKey = d => Y.careerKey(d, 'lastman.' + d.club), lSeasons = d => (d.careerSeasons || []).filter(s => s && !s.current && s.season !== d.season && cn(s.club) === cn(d.club) && /승격|우승/.test(s.outcome || ''));
const lEnd = r => { const y = +r[1] || +String(r[0]).slice(0, 4); return /\//.test(String(r[0])) ? (y + 1) + '-06-30' : y + '-12-31'; };
function lTick(d) {
  const C = lSeasons(d).sort((a, b) => String(b.season).localeCompare(String(a.season))).slice(0, 6), back = plus(d.gameDate, 7); if (!C.length || !(d.squad || []).length) return back;
  const s = Y.loadJson(lKey(d), null) || { v: 1, y: {} }, was = JSON.stringify(s), now = day(d.gameDate), PL = (d.past || {}).players || [], rows = p => (p.c || []).filter(c => c && !c[9] && cn(c[2]) === cn(d.club));
  const here = {}, sold = {}; (d.squad || []).forEach(p => { if (p && p.name) here[cn(p.name)] = 1; }); ((d.market || {}).loanedOut || []).forEach(n => { here[cn(n)] = 1; }); ((d.youth || {}).players || []).forEach(p => { if (p && p.name && p.onLoan && !p.borrowed) here[cn(p.name)] = 1; });
  ((d.market || {}).departures || []).forEach(t => { if (t && t.player) { if (t.loan) here[cn(t.player)] = here[cn(t.player)] || 2; else if (t.date) sold[cn(t.player)] = day(t.date); } });
  const few = (d.squad || []).length < 11;
  for (const c of C) {
    let z = s.y[c.season]; const fresh = !z;
    if (fresh) {
      const M = PL.map(p => { const r = (p.c || []).find(q => q && q[0] === c.season && cn(q[2]) === cn(d.club)); return r && +r[4] >= 5 ? [cn(p.name), p.id, +r[4]] : null; }).filter(Boolean).sort((a, b) => b[2] - a[2]);
      if (M.length < 11) continue; z = s.y[c.season] = { w: M.slice(0, 11), o: {}, q: {} };
    }
    if (z.s && z.s > now) delete z.s;
    for (const [n] of z.w) {
      if (z.o[n] && z.o[n][0] > now) delete z.o[n]; if (z.q[n] > now) delete z.q[n];
      if (here[n] === 1) { delete z.o[n]; delete z.q[n]; continue; }
      if (sold[n] && sold[n] <= now) { z.o[n] = [sold[n], 0]; delete z.q[n]; continue; }
      if (z.o[n] || here[n] || few) continue;
      if (fresh) { const r = rows(PL.find(p => cn(p.name) === n) || {}).sort((a, b) => a[1] - b[1]).pop(), e = r ? lEnd(r) : ''; if (e && e < now) { z.o[n] = [e, 1]; continue; } }
      // gone without a move on record: believed only when he is still missing at the next look
      if (!z.q[n]) z.q[n] = now; else if (z.q[n] < now) { z.o[n] = [z.q[n], 0]; delete z.q[n]; }
    }
    if (!z.s && z.w.every(w => z.o[w[0]])) {
      const [n] = z.w.slice().sort((a, b) => z.o[b[0]][0] < z.o[a[0]][0] ? -1 : 1)[0]; z.s = now;
      if (!fresh && !z.o[n][1] && days(z.o[n][0], now) <= 21) try { Y.toast('🎓', c.season + ' ' + (/승격/.test(c.outcome) ? '승격' : '우승') + '의 마지막 한 명', jo(n, '이', '가') + ' 떠났어요. 그 시즌 가장 많이 뛴 11명이 이제 모두 팀에 없어요.', 'info'); } catch (e) { }
    }
  }
  if (JSON.stringify(s) !== was) Y.saveJson(lKey(d), s);
  return back;
}
function last(d, sea) {
  if (!d || !d.club || !d.gameDate) return '';
  let s = Y.loadJson(lKey(d), null); if (!s || !s.y[sea] || Y.data && d !== Y.data()) { try { lTick(d); } catch (e) { } s = Y.loadJson(lKey(d), null); }
  const z = s && s.y[sea], c = lSeasons(d).find(x => x.season === sea); if (!z || !c) return '';
  const now = day(d.gameDate), out = n => z.o[n] && z.o[n][0] <= now ? z.o[n] : null, L = z.w.map(w => ({ n: w[0], a: w[2], o: out(w[0]) })).sort((a, b) => (a.o ? 1 : 0) - (b.o ? 1 : 0) || (a.o && a.o[0] !== b.o[0] ? (a.o[0] < b.o[0] ? 1 : -1) : b.a - a.a));
  const T = t => Date.parse(t), from = lEnd([sea, +String(sea).slice(0, 4)]), to = L[0].o ? L[0].o[0] : now, w = Math.max(1, T(to) - T(from)), pc = t => Math.max(0, Math.min(100, (T(t) - T(from)) / w * 100)), stay = L.filter(x => !x.o), what = /승격/.test(c.outcome) ? '승격' : '우승';
  const when = o => o[1] ? o[0].slice(0, 4) + '년쯤' : o[0].slice(0, 4) + '년 ' + +o[0].slice(5, 7) + '월', y0 = +from.slice(0, 4) + 1, y1 = +to.slice(0, 4), step = Math.ceil((y1 - y0 + 1) / 6) || 1, Q = []; for (let y = y0; y <= y1; y += step) if (pc(y + '-01-01') < 97) Q.push(y);
  const gone = L.filter(x => x.o), first = gone[gone.length - 1], alone = (x, y) => !y || x.o[0] !== y.o[0];   // two men known only to the same season: no name
  const say = !stay.length ? `${alone(L[0], L[1]) ? esc(L[0].n) + '까지 떠났어요. ' : ''}${what}을 함께한 11명은 이제 아무도 없어요.` : stay.length === 1 ? `${what} 때 11명 가운데 ${esc(stay[0].n)} 한 명만 남았어요.` : stay.length === 11 ? `${what}을 함께한 11명이 모두 남아 있어요.` : `11명 가운데 ${stay.length}명이 남았어요.${alone(first, gone[gone.length - 2]) ? ` 가장 먼저 떠난 선수는 ${esc(jo(first.n, '이에요', '예요'))}.` : ''}`;
  return wrap('last', `<div class="ti-lm"><p class="ti-say">${say}</p>`
    + L.map((x, i) => `<div class="ti-lr${i === 0 && stay.length < 2 ? ' hot' : ''}"><b>${esc(x.n)}</b><div>${Q.map(y => `<s style="left:${pc(y + '-01-01').toFixed(1)}%"></s>`).join('')}<i style="width:${Math.max(1, x.o ? pc(x.o[0]) : 100).toFixed(1)}%"${x.o ? '' : ' class="in"'}></i></div><small>${x.o ? when(x.o) : '우리 팀'}</small></div>`).join('')
    + `<div class="ti-lr ax"><b></b><div>${Q.map(y => `<small style="left:${pc(y + '-01-01').toFixed(1)}%">${y}</small>`).join('')}</div><small></small></div>`
    + `<p class="ti-note">${esc(sea)} 시즌에 가장 많이 뛴 11명이 팀을 떠난 때예요. 임대로 나간 선수는 남은 것으로 세요. "쯤"은 마지막으로 뛴 시즌만 아는 경우예요.</p></div>`);
}

// ═════ the day's record and the clicks ═════
function tick(d) {
  if (!d || !d.club || !d.gameDate || Y.matchOn()) return;
  const now = day(d.gameDate), n = [iTick, dTick, yTick, lTick].map(f => { try { return f(d); } catch (e) { return plus(now, 3); } }).filter(Boolean).sort()[0];
  Y.saveJson(Y.careerKey(d, 'tide'), { n, c: d.club, g: now, e: d.seasonComplete ? d.season : '' });
}
function again(id) {
  const x = document.getElementById('ti-' + id), d = Y.state.data; if (!x || !d) return;
  const h = id === 'young' ? young(d) : id === 'index' ? index(d) : id === 'duel' ? duel(d) : duelBox(d, { id: x.dataset.w, club: d.club, live: 'live' in x.dataset }), t = document.createElement('div'); t.innerHTML = h;
  const at = x.contains(document.activeElement) && document.activeElement, mark = at && [...at.attributes].find(a => /^data-ti/.test(a.name)), n = t.firstElementChild; if (!n) return; x.replaceWith(n);
  if (mark) [...n.querySelectorAll('[' + mark.name + ']')].find(q => q.getAttribute(mark.name) === mark.value)?.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.ti button'); if (!b) return; const v = b.dataset, id = b.closest('.ti').id.slice(3);
  if (v.tiyr) { UI.yr = v.tiyr; UI.man = null; } else if (v.timan) UI.man = v.timan; else if (v.tiwin) UI.win = v.tiwin; else if (v.tiriv) UI.riv = v.tiriv; else if (v.tipart) UI.part = v.tipart; else if (v.tirg) UI.rg = v.tirg;
  else if (v.timatch) { Y.state.mcSel = v.timatch; Y.state.mcDirect = true; Y.navGo('analysis'); return; } else return;
  again(id);
});
document.addEventListener('change', e => { const b = e.target.closest?.('[data-tirivs]'); if (b && b.value) { const id = b.closest('.ti').id.slice(3); UI.riv = b.value; again(id); } });
document.addEventListener('toggle', e => { if (e.target.matches?.('[data-tiall]')) UI.all = e.target.open; }, true);
Y.mods.tide = { young, duel, duelBox, index, last, tick };
})();
