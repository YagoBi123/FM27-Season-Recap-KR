/* Yagobi: the bracket of a cup we play in (cup-bracket-v1, jacob 01-02 card "이대로 만들기"). 매치센터 › 참가 대회 › a cup › 대진표.
   From the last 16 to the final: every club's ties, ours in gold with the road we took. FA컵 and EFL컵 are drawn again every round, so a round that is not drawn
   stays an empty box without lines; a line is only drawn where the winner stands in the next round.
   The plugin reads the ties from FM while this tab is open (POST /api/cup-bracket?c=name, CupBracket.cs), once per cup and game day, never during a match.
   Read only: nothing is sent to FM. Loaded only when the tab is opened (mod-comphub.js gives the place, mod-match642.js calls mount). */
(function () {
'use strict';
const Y = window.YG; if (!Y || Y.mods.cupbr) return;
const esc = s => Y.esc(String(s == null ? '' : s)), day = s => String(s || '').slice(0, 10), md = s => day(s) ? +day(s).slice(5, 7) + '.' + +day(s).slice(8, 10) : '';
const NM = { 8: '16강', 4: '8강', 2: '준결승', 1: '결승' }, WIDE = 860;
const bat = s => { const c = String(s).trim().charCodeAt(String(s).trim().length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : /[lmnr013678]$/i.test(s); };
const jo = (s, a, b) => esc(s) + (bat(s) ? a : b);
const C = {};                       // cup → { j: answer, day, who, n: times asked, t: timer }
const ui = { round: {} };

const CSS = `
.cupt{--ct-a:var(--acc);--ct-o:var(--ok);--cb-l:color-mix(in srgb,var(--ink) 30%,transparent);padding:0 14px 12px;font-size:14px;color:var(--ink);min-width:0}
html[data-theme=light] .cupt{--ct-a:color-mix(in srgb,var(--acc) 66%,var(--ink));--ct-o:color-mix(in srgb,var(--ok) 72%,var(--ink))}
.cupt p{margin:0}
.cupt-way{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding-top:10px;color:var(--muted);font-size:13px}
.cupt-way span{background:var(--soft);border:1px solid var(--line);border-radius:5px;padding:3px 9px;color:var(--ink)}
.cupt-way b{margin-left:5px;color:var(--ct-o)}.cupt-way b.l{color:var(--bad)}
.cupt-g{display:flex;align-items:stretch;padding-top:12px}
.cupt-c{flex:1 1 0;min-width:0;display:flex;flex-direction:column}.cupt-c.f{flex:.66 1 0}
.cupt-h{display:flex;align-items:baseline;height:26px;padding-right:1px;font-size:15px;white-space:nowrap}
.cupt-h small{font-size:12.5px;color:var(--muted);margin-left:7px;overflow:hidden;text-overflow:ellipsis}.cupt-h s{flex:1}
.cupt-h i{font-style:normal;font-size:12px;color:var(--muted);width:27px;text-align:center;flex:none;white-space:nowrap}
.cupt-l{flex:1;display:flex;flex-direction:column}
#view-comps .match642 .cupt-l>div{flex:1 1 0;min-height:var(--cb-r);display:flex;flex-direction:column;justify-content:center}
.cupt-w{flex:0 1 28px;min-width:18px;display:flex;flex-direction:column}.cupt-w svg{flex:1;width:100%;min-height:0;margin-top:26px;display:block;overflow:visible}
.cupt-w path{fill:none;stroke:var(--cb-l);stroke-width:1.4;vector-effect:non-scaling-stroke}.cupt-w path.u{stroke:var(--acc);stroke-width:3}.cupt-w path.m{stroke-dasharray:5 5}
.cupt-t,.cupt-f,.cupt-e,.cupt-h{flex:none}
.cupt-t{background:var(--soft);border:1px solid var(--line);border-radius:5px;overflow:hidden}.cupt-t.me{border-color:var(--ct-a);box-shadow:0 0 0 1px var(--acc)}
.cupt-r{display:flex;align-items:center;gap:6px;height:28px;padding-left:8px;color:var(--muted)}.cupt-r+.cupt-r{border-top:1px solid var(--line)}
.cupt-r .n{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cupt-r i{font-style:normal;width:25px;margin-left:-4px;text-align:center;flex:none;font-variant-numeric:tabular-nums}
.cupt-r i.s{width:28px;margin-left:0;height:100%;display:grid;place-items:center;font-weight:800;background:color-mix(in srgb,var(--ink) 7%,transparent)}
.cupt-r.w,.cupt-r.p{color:var(--ink)}.cupt-r.w{font-weight:750}.cupt-r.u .n,.cupt-r.u.w i.s{color:var(--ct-a);font-weight:750}
.cupt-r em{font-style:normal;font-size:12px;font-weight:800;color:var(--ct-o);flex:none}
.cupt-i{position:relative;width:18px;height:18px;flex:none;display:grid;place-items:center;border-radius:4px;background:color-mix(in srgb,var(--ink) 16%,transparent);color:var(--ink);font-size:12px;font-weight:800;line-height:1}
.cupt-i img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;opacity:0}.cupt-i.on{background:none;font-size:0}.cupt-i.on img{opacity:1}
.cupt-d{display:flex;justify-content:space-between;gap:8px;height:24px;align-items:center;padding:0 9px;font-size:12.5px;border-top:1px solid var(--line);color:var(--ink);white-space:nowrap}
.cupt-t.me .cupt-d{background:color-mix(in srgb,var(--acc) 15%,transparent);color:var(--ct-a);font-weight:750}
.cupt-e{height:58px;border:1px dashed var(--cb-l);border-radius:5px;display:grid;place-items:center;text-align:center;color:var(--muted);font-size:13px;line-height:1.35}
.cupt-f{border:1px solid var(--line);border-radius:6px;background:linear-gradient(180deg,color-mix(in srgb,var(--chk,var(--acc)) 30%,var(--panel)),var(--soft));padding:14px 8px 10px;text-align:center}
.cupt-f>svg{width:46px;height:53px;color:var(--ink);opacity:.85}.cupt-f>b{display:block;font-size:16px;margin-top:4px}.cupt-f>small{display:block;font-size:13px;color:var(--ink);opacity:.82}
.cupt-f .cupt-t{margin-top:10px;text-align:left}.cupt-f .q{margin-top:6px;border-radius:4px;padding:6px 4px;font-weight:650;background:color-mix(in srgb,var(--panel) 62%,transparent);word-break:keep-all;line-height:1.35}.cupt-f .q.u{color:var(--ct-a)}
.cupt-o{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);margin:14px -14px 0;padding:11px 14px 0;line-height:1.5}
.cupt-o p b{color:var(--ct-a)}.cupt-o div{display:flex;flex-wrap:wrap;gap:4px 16px;color:var(--muted);font-size:13px}.cupt-o div b{color:var(--ink);margin-left:5px}
.cupt-s{display:flex;gap:0;margin-top:12px;border:1px solid var(--line);border-radius:6px;overflow:hidden}
#main .cupt-s button{flex:1;border:0;border-radius:0;background:transparent;color:var(--muted);font-size:14px;font-weight:750;padding:8px 2px;min-height:36px;box-shadow:none}
#main .cupt-s button.on{background:var(--acc);color:var(--on-acc,#1a1405)}
.cupt-1 .cupt-h{margin-top:10px}.cupt-1 .cupt-q{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:8px;align-items:start}
.cupt-n{padding:26px 8px;text-align:center;color:var(--muted);line-height:1.6}.cupt-n b{display:block;color:var(--ink);font-size:15px}
`;
function css() { if (document.getElementById('cupt-css')) return; const s = document.createElement('style'); s.id = 'cupt-css'; s.textContent = CSS; document.head.appendChild(s); }
const CUP = '<svg viewBox="0 0 54 62" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M15 5h24v17c0 9-5 15-12 15s-12-6-12-15zM15 9H5c0 11 4 16 11 17M39 9h10c0 11-4 16-11 17M27 37v12M17 56h20M21 49h12v7H21z"/></svg>';

// ── asking ──
const who = d => [d.career, d.club].join('|');
const playing = d => { try { return !!Y.matchOn(d); } catch (e) { return false; } };
function ask(name, d, done) {
  let q = C[name]; const now = day(d.gameDate);
  if (q && q.who !== who(d)) { clearTimeout(q.t); q = null; }
  if (!q) q = C[name] = { who: who(d) };
  if (q.day === now && (q.t || q.end)) { q.done = done; return q; }
  clearTimeout(q.t); Object.assign(q, { day: now, n: 0, end: false, done });
  const turn = () => {
    q.t = 0; if (C[name] !== q || q.end) return;
    if (!document.querySelector('[data-cb]')) { q.day = null; return; }              // the tab is closed: nobody waits
    if (document.hidden || playing(Y.data())) { q.t = setTimeout(turn, 4000); return; }
    if (++q.n > 24) { q.end = true; q.done(); return; }
    q.t = 1;
    fetch('/api/cup-bracket?c=' + encodeURIComponent(name), { method: 'POST', cache: 'no-store' }).then(r => r.ok ? r.json() : { state: 'none' }).then(j => {
      const had = JSON.stringify(q.j || 0); if (j && j.state && (j.state !== 'reading' || !q.j)) q.j = j;
      q.end = !j || !/reading/.test(j.state || '') && !j.busy; q.t = q.end ? 0 : setTimeout(turn, 2500);
      if (q.end || JSON.stringify(q.j || 0) !== had) q.done();
    }).catch(() => { q.t = setTimeout(turn, 4000); });
  };
  turn(); return q;
}

// ── the ties in their places ──
const has = (t, n) => !!t && (t.h === n || t.a === n), won = t => t && t.win != null ? (t.win ? t.a : t.h) : null;
/** Rounds of 8, 4, 2, 1 places. A tie stands where its winner plays next; the rest keep FM's order. */
function places(j) {
  const R = (j.rounds || []).filter(r => NM[r.size] && r.ties && r.ties.length), top = Math.max(0, ...R.map(r => r.size)), out = [];
  for (let n = 1; n <= top; n *= 2) {
    const r = R.find(x => x.size === n), up = out[0], left = r ? r.ties.slice() : [], at = Array(n).fill(null);
    if (up) up.at.forEach((t, i) => [t && t.h, t && t.a].forEach((c, k) => { const x = c ? left.findIndex(y => has(y, c)) : -1; if (x >= 0) at[i * 2 + k] = left.splice(x, 1)[0]; }));
    at.forEach((t, i) => { if (!t && left.length) at[i] = left.shift(); });
    out.unshift({ n, at, two: !!(r && r.two), name: r ? r.name : '', known: !!r });
  }
  return out;
}
function crest(d, id, name) {
  const s = Y.logoSrc ? Y.logoSrc(id, name) : '';
  return '<span class="cupt-i' + (good[s] ? ' on' : '') + '" aria-hidden="true">' + esc(Array.from(name || '?')[0]) + (s ? '<img src="' + esc(good[s] || s) + '" data-s="' + esc(s) + '" alt="">' : '') + '</span>';
}
// cup-logo-v1: the club's letter stands until its crest is there. The plugin looks for the crests of clubs outside our league only now, so a missing one is asked for again.
const good = {}, WAIT = [3, 5, 8, 15, 30, 60];
const pic = e => e.target && e.target.tagName === 'IMG' && e.target.parentNode && e.target.parentNode.classList.contains('cupt-i') ? e.target : null;
document.addEventListener('load', e => { const i = pic(e); if (i) { good[i.dataset.s] = i.getAttribute('src'); i.parentNode.classList.add('on'); } }, true);
document.addEventListener('error', e => {
  const i = pic(e); if (!i) return;
  const n = +i.dataset.n || 0, s = i.dataset.s; i.parentNode.classList.remove('on'); delete good[s];
  if (n < WAIT.length) setTimeout(() => { if (i.isConnected) { i.dataset.n = n + 1; i.src = s + (s.includes('?') ? '&' : '?') + 'r=' + Date.now(); } }, WAIT[n] * 1000);
}, true);
function tie(d, t, two) {
  const me = has(t, d.club), row = k => {
    const n = k ? t.a : t.h, w = t.win, s = t.sum;
    return '<div class="cupt-r ' + (w == null ? 'p' : w === k ? 'w' : 'o') + (n === d.club ? ' u' : '') + '">' + crest(d, k ? t.al : t.hl, n) + '<span class="n" title="' + esc(n) + '">' + esc(n) + '</span>' +
      (t.et && w === k ? '<em title="연장 승">연장</em>' : '') + (t.pen && w === k ? '<em title="승부차기 승">' + (two ? 'PK' : '승부차기') + '</em>' : '') + (two ? [0, 1].map(i => '<i>' + (t.legs && t.legs[i] ? t.legs[i][k] : '–') + '</i>').join('') : '') + '<i class="s">' + (s ? s[k] : '–') + '</i></div>';
  };
  let foot = '';
  if (t.next) { const leg = two ? (t.legs && t.legs.length ? '2차전' : '1차전') : '', home = (t.away ? t.a : t.h) === d.club; foot = '<div class="cupt-d"><span>' + [leg, me ? (home ? '홈' : '원정') : leg ? '' : '예정'].filter(Boolean).join(' ') + '</span><span>' + md(t.next) + '</span></div>'; }
  return '<div class="cupt-t' + (me ? ' me' : '') + '">' + row(0) + row(1) + foot + '</div>';
}
const redrawn = c => c.kc === 'facup' || c.kc === 'eflcup';
function empty(c, P, i) { const b = P[i - 1]; return '<div class="cupt-e">' + (b ? (redrawn(c) ? jo(NM[b.n], '이', '가') + ' 끝나면<br>추첨해요' : jo(NM[b.n], '이', '가') + ' 끝나면<br>정해져요') : '대진 기다리는 중') + '</div>'; }
function final(d, c, P) {
  const F = P[P.length - 1], t = F.at[0], semi = P[P.length - 2], w = won(t);
  const side = x => { if (!x) return '<div class="q">–</div>'; const v = won(x), u = v ? v === d.club : has(x, d.club); return '<div class="q' + (u ? ' u' : '') + '">' + (v ? esc(v) : esc(x.h) + ' 또는 ' + esc(x.a)) + '</div>'; };
  return '<div class="cupt-f">' + CUP + '<b>' + (w ? esc(w) + ' 우승' : '결승') + '</b>' + (t ? '<small>' + (t.next ? md(t.next) : t.date ? md(t.date) : '') + '</small>' + tie(d, { ...t, next: null }, F.two) :
    '<small>준결승이 끝나면 정해져요</small>' + (semi && semi.known ? semi.at.map(side).join('') : '')) + '</div>';
}
function head(P, i) {
  const r = P[i], f = r.n === 1, own = r.name && r.name !== NM[r.n] && !/^(16강|8강|4강|준준결승|준결승|결승|round of 16|last 16|quarter|semi|final)/i.test(r.name) ? r.name : '';
  const st = !r.known ? '' : r.at.every(t => t && t.win != null) ? '' : r.at.some(t => t && t.sum) ? '진행 중' : '';
  return '<div class="cupt-h"><b>' + NM[r.n] + '</b><small>' + esc([own, st].filter(Boolean).join(' · ')) + '</small><s></s>' + (!f && r.known && r.two ? '<i>1차</i><i>2차</i><i>합계</i>' : '') + '</div>';
}
function lines(d, P, i) {
  const a = P[i], b = P[i + 1]; let h = '', top = '';
  a.at.forEach((t, k) => {
    const w = won(t), to = b.at[k >> 1], go = w && has(to, w), f = b.n === 1 && a.known;
    if (!go && !f) return;
    const y = (k + .5) / a.n * 100, z = ((k >> 1) + .5) / b.n * 100, u = go && w === d.club, p = '<path class="' + (u ? 'u' : '') + (go ? '' : ' m') + '" d="M0 ' + y + 'H50V' + z + 'H100"/>';
    if (u) top += p; else h += p;
  });
  return '<div class="cupt-w" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">' + h + top + '</svg></div>';
}
function cells(d, c, P, i) { const r = P[i]; return r.n === 1 ? [final(d, c, P)] : r.at.map(t => t ? tie(d, t, r.two) : empty(c, P, i)); }

// ── our road before the last 16, and the line under the bracket ──
function road(d, c, P) {
  const g = ((c.run || {}).games || []).filter(x => x && x.opp), seen = new Set(P.flatMap(r => r.at).filter(t => has(t, d.club)).map(t => t.h === d.club ? t.a : t.h));
  const first = P.flatMap(r => r.at).filter(t => has(t, d.club)).map(t => t.date).sort()[0], before = g.filter(x => !(seen.has(x.opp) && (!first || Math.abs(Date.parse(day(x.date)) - Date.parse(first)) < 40 * 864e5)));
  if (!before.length) return '';
  const grp = before.filter(x => /조별|group|리그 페이즈|리그 단계|league phase/i.test(x.stage || '')), cup = before.filter(x => !grp.includes(x));
  const r = x => x.penWin ? 'W' : x.penLoss ? 'L' : x.res, n = k => grp.filter(x => r(x) === k).length, chips = [];
  if (grp.length) chips.push('<span>리그 단계 ' + grp.length + '경기<b>' + [n('W') && n('W') + '승', n('D') && n('D') + '무', n('L') && n('L') + '패'].filter(Boolean).join(' ') + '</b></span>');
  cup.slice(-6).forEach(x => chips.push('<span>' + esc(String(x.stage || md(x.date)).split(' · ')[0]) + ' · ' + esc(x.opp) + '<b class="' + (r(x) === 'L' ? 'l' : '') + '">' + (x.gf != null ? x.gf + '-' + x.ga : '–') + (x.penWin ? ' PK승' : x.penLoss ? ' PK패' : '') + '</b></span>'));
  return '<div class="cupt-way">' + NM[P[0].n] + ' 전 우리 길 ' + chips.join('') + '</div>';
}
function word(d, c, P) {
  const F = P[P.length - 1], champ = won(F.at[0]), us = d.club;
  if (champ === us) return '<b>우리가 우승했어요.</b>';
  let i = -1; P.forEach((r, k) => { if (r.at.some(t => has(t, us))) i = k; });
  const t = i >= 0 ? P[i].at.find(x => has(x, us)) : null, at = i >= 0 ? NM[P[i].n] : '';
  if (t && t.win != null && won(t) !== us || !t && c.st === 'out') {
    const by = t ? won(t) : (c.run || {}).outBy; let k = -1; if (by) P.forEach((r, q) => { if (r.at.some(x => has(x, by))) k = q; });
    if (!by) return '';
    if (champ === by) return '우리를 이긴 <b>' + jo(by, '이', '가') + ' 우승</b>했어요.';
    const last = k >= 0 ? P[k].at.find(x => has(x, by)) : null, gone = last && last.win != null && won(last) !== by, go = last && last.win != null && !gone ? k + 1 : k;
    if (gone) return '우리를 이긴 ' + jo(by, '은', '는') + ' <b>' + NM[P[k].n] + '에서 떨어졌어요</b>.';
    if (go > i && P[go]) return '우리를 이긴 <b>' + jo(by, '이', '가') + ' ' + NM[P[go].n] + '에 올랐어요</b>.';
    return champ ? '우승은 <b>' + jo(champ, '이', '가') + '</b> 했어요.' : '대회가 끝날 때까지 남은 대진을 계속 볼 수 있어요.';
  }
  if (!t) return champ ? '우승은 <b>' + esc(champ) + '</b>이에요.' : '';
  const opp = t.h === us ? t.a : t.h, me = t.h === us ? 0 : 1, out = [];
  if (t.win != null) { const nx = P[i + 1]; out.push('<b>' + NM[nx.n] + '에 올랐어요.</b> ' + (redrawn(c) ? '상대는 추첨으로 정해져요.' : '상대는 아직 정해지지 않았어요.')); }
  else if (P[i].two && t.legs && t.legs.length === 1 && t.sum) {
    const df = t.sum[me] - t.sum[1 - me];
    out.push(df === 1 ? jo(opp, '과', '와') + ' 2차전에서 <b>비기기만 해도 ' + (P[i].n === 1 ? '우승' : '올라가요') + '</b>.' : df > 1 ? jo(opp, '과', '와') + ' 2차전은 <b>' + (df - 1) + '골 차로 져도 올라가요</b>.' : df === 0 ? jo(opp, '과', '와') + ' 2차전을 <b>이기면 올라가요</b>.' : jo(opp, '과', '와') + ' 2차전에서 <b>' + (-df + 1) + '골 차로 이기면 바로 올라가요</b>.');
  } else if (P[i].n > 1) out.push('우승까지 <b>' + (P.length - i) + '번</b> 더 이기면 돼요.');
  else out.push('<b>' + jo(opp, '을', '를') + ' 이기면 우승</b>이에요.');
  if (P[i].n === 2) { const o = P[i].at.find(x => x && x !== t); if (o) out.push('결승에 가면 ' + (won(o) ? jo(won(o), '을', '를') : esc(o.h) + ' 또는 ' + jo(o.a, '을', '를')) + ' 만나요.'); }
  return out.join(' ');
}
function foot(d, c, P) {
  const w = word(d, c, P), pl = (c.pl || []).filter(p => /득점|도움/.test(p.t)).slice(0, 2).map(p => '<span>우리 팀 ' + esc(p.t) + '<b>' + esc(p.n) + ' ' + esc(p.v) + '</b></span>').join('');
  return w || pl ? '<div class="cupt-o"><p>' + w + '</p>' + (pl ? '<div>' + pl + '</div>' : '') + '</div>' : '';
}

const say = (b, t) => '<div class="cupt-n"><b>' + b + '</b>' + t + '</div>';
function html(d, c, q, wide) {
  const j = q.j, P = j && j.state === 'ok' ? places(j) : [];
  if (!P.length) {
    if (!q.end && playing(d)) return say('경기가 끝나면 대진을 읽어요', '경기 중에는 FM에서 다른 것을 읽지 않아요.');
    if (!q.end) return say('FM에서 대진을 읽고 있어요', '몇 초 걸려요.');
    if (j && j.state === 'early') return say('16강부터 대진표가 채워져요', '그 전까지의 경기는 <b style="display:inline;font-size:inherit">우리 경기</b>에서 볼 수 있어요.');
    return say('이 대회는 아직 대진을 읽지 못했어요', 'FM에서 하루가 지나면 다시 읽어요. 우리 경기는 그대로 볼 수 있어요.');
  }
  const way = road(d, c, P), end = foot(d, c, P);
  if (wide) {
    const hi = P[0].at.some(t => t && t.next) ? 90 : 68;
    return way + '<div class="cupt-g" style="--cb-r:' + (P[0].n < 4 ? Math.max(hi, 120) : hi) + 'px">' + P.map((r, i) => '<section class="cupt-c' + (r.n === 1 ? ' f' : '') + '">' + (r.n === 1 ? '<div class="cupt-h"></div>' : head(P, i)) + '<div class="cupt-l">' + cells(d, c, P, i).map(x => '<div>' + x + '</div>').join('') + '</div></section>' + (P[i + 1] ? lines(d, P, i) : '')).join('') + '</div>' + end;
  }
  let at = P.findIndex(r => String(r.n) === ui.round[c.name]);
  if (at < 0) { at = P.findIndex(r => r.known && r.at.some(t => t && t.win == null)); if (at < 0) at = P.reduce((m, r, i) => r.known ? i : m, 0); }   // the round being played
  return '<div class="cupt-1">' + way + (P.length > 1 ? '<div class="cupt-s" role="group" aria-label="라운드">' + P.map((r, i) => '<button type="button" data-cbr="' + r.n + '" aria-pressed="' + (i === at) + '" class="' + (i === at ? 'on' : '') + '">' + NM[r.n] + '</button>').join('') + '</div>' : '') +
    head(P, at) + '<div class="cupt-q">' + cells(d, c, P, at).join('') + '</div></div>' + end;
}

/** host = the empty place in the cup's panel; c = the cup as mod-comphub.js lists it. */
function mount(host, d, c) {
  if (!host || !c) return; css(); host._c = c;
  const draw = () => {
    if (!host.isConnected) return;
    const now = Y.data() || d, c = host._c, h = html(now, c, C[c.name], (host.clientWidth || WIDE) >= WIDE);
    if (host._h !== h) { host._h = h; host.innerHTML = '<div class="cupt">' + h + '</div>'; }
  };
  ask(c.name, d, draw); draw();
  if (host._on) return; host._on = 1;
  host.addEventListener('click', e => { const b = e.target.closest('[data-cbr]'); if (!b) return; e.stopPropagation(); ui.round[c.name] = b.dataset.cbr; draw(); });
  if (window.ResizeObserver) { let w = host.clientWidth >= WIDE; const ro = new ResizeObserver(() => { if (!host.isConnected) { ro.disconnect(); return; } const n = host.clientWidth >= WIDE; if (n !== w) { w = n; requestAnimationFrame(draw); } }); ro.observe(host); }
}
Y.mods.cupbr = { mount, places, word, road };
})();
