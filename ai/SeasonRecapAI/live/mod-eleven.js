/* 열한 자리 (기록실 › 구단 역사): who held each of the eleven places, season by season, and what next season asks.
   Reads the best elevens the museum already keeps at every season's end and this season's most used eleven; stores nothing. */
(function (Y) {
  'use strict';
  const H = window.YG_NX(), e = x => H.esc(String(x == null ? '' : x)), st = Y.state, list = x => Array.isArray(x) ? x.filter(Boolean) : [], clean = n => H.cleanName(n || ''), last = n => H.lastName(clean(n));
  const KO = { GK: '골키퍼', RB: '오른쪽 풀백', RWB: '오른쪽 윙백', CB: '센터백', LB: '왼쪽 풀백', LWB: '왼쪽 윙백', CDM: '수비형 미드', CM: '중앙 미드', RM: '오른쪽 미드', LM: '왼쪽 미드', CAM: '공격형 미드', RW: '오른쪽 윙', LW: '왼쪽 윙', ST: '스트라이커' };
  const ORDER = Object.keys(KO), SLOT = { RWB: 'RB', LWB: 'LB', RM: 'RW', LM: 'LW' }, NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], cnt = n => NUM[n] || String(n);
  const grp = p => p === 'GK' ? 'G' : /B$/.test(p) ? 'D' : /^(CDM|CM|RM|LM)$/.test(p) ? 'M' : 'A', side = p => /^R/.test(p) ? 'R' : /^L/.test(p) ? 'L' : 'C';
  const SHOW = 5; let from = null, pick = null;
  Y.esCss('nsxCss', 'v6-next.css');

  function elevens(d) {
    const mu = list((H.loadJson(H.museumKey(d), {}) || {}).seasons), out = {};
    mu.forEach(s => { if (s.season === d.season && s.club === d.club && !d.seasonComplete) return; const x = list(s.xi).filter(p => p.n && p.pos).map(p => ({ n: clean(p.n), id: p.id, pos: H.posName(p.pos) })); if (x.length >= 9) out[s.club + '|' + s.season] = x; });
    if (!out[d.club + '|' + d.season]) try { const s = H.seasonXI(d), x = s ? list(s.xi).filter(q => q.p).map(q => ({ n: clean(q.p.name), id: q.p.id, pos: H.posName(q.pos) })) : []; if (x.length >= 9) out[d.club + '|' + d.season] = x; } catch (er) { }
    // Early in a season, or while the games are not read yet: the eleven FM names now.
    if (!out[d.club + '|' + d.season]) { const x = list(d.lineup).filter(p => p.name && p.pos).map(p => ({ n: clean(p.name), id: p.id, pos: H.posName(p.pos) })); if (x.length === 11) out[d.club + '|' + d.season] = x; }
    return out;
  }
  // The newest eleven names the rows; every earlier season is laid on them: the same man first, then his exact place, then the nearest one.
  function table(d) {
    const X = elevens(d), S = list(Y.mods.chron.yearRows(d)).map(r => ({ season: r.season, club: r.club, id: r.id, live: r.live, sub: [r.division, r.position, /우승|승격|강등/.test(r.result || '') ? r.result : ''].filter(Boolean).join(' '), xi: X[r.club + '|' + r.season] || null }));
    const at = S.map((s, i) => s.xi ? i : -1).filter(i => i >= 0).pop(); if (at == null) return { S, rows: [] };
    const rows = S[at].xi.slice().sort((a, b) => ORDER.indexOf(a.pos) - ORDER.indexOf(b.pos)).map(p => ({ pos: p.pos, c: S.map(() => null) }));
    let near = null;
    for (let i = at; i >= 0; i--) {
      if (!S[i].xi) continue; const left = S[i].xi.slice(), free = rows.slice();
      const lay = f => { for (let k = free.length - 1; k >= 0; k--) { const r = free[k], j = left.findIndex(p => f(p, r)); if (j >= 0) { r.c[i] = left[j]; left.splice(j, 1); free.splice(k, 1); } } };
      if (near != null) lay((p, r) => r.c[near] && r.c[near].n === p.n && grp(p.pos) === grp(r.pos));
      lay((p, r) => p.pos === r.pos); lay((p, r) => side(p.pos) === side(r.pos) && grp(p.pos) === grp(r.pos)); lay((p, r) => grp(p.pos) === grp(r.pos)); lay((p, r) => side(p.pos) === side(r.pos) && grp(p.pos) !== 'G' && r.pos !== 'GK'); lay((p, r) => (p.pos === 'GK') === (r.pos === 'GK'));
      near = i;
    }
    rows.forEach(r => { const h = r.c.filter(Boolean), names = new Set(h.map(p => p.n)); r.n = h.length; r.men = names.size; r.moves = h.length >= 3 && names.size === h.length; let k = 0; for (let i = at; i >= 0; i--) { if (!r.c[i]) { if (S[i].xi) break; continue; } if (r.c[i].n !== r.c[at].n || S[i].club !== S[at].club) break; k++; } r.run = k; r.now = r.c[at]; });
    return { S, rows, at };
  }
  function youths(d) { const s = new Set(); list(d.squad).concat(list(d.youth && d.youth.players)).forEach(p => { if (p.homeGrown && /클럽|팀에서|club/i.test(p.homeGrown)) s.add(clean(p.name)); }); return s; }
  // What stands in the way of the man who holds the place now, for next season. '' = he simply goes on.
  function ahead(d, r) {
    const p = r.now && list(d.squad).filter(q => clean(q.name) === r.now.n)[0]; if (!r.now) return ['비어 있어요', 'bad']; if (!p) return ['지금 우리 팀에 없어요', 'bad'];
    const y = +String(d.gameDate || '').slice(0, 4), m = +String(d.gameDate || '').slice(5, 7), split = /[\/-]/.test(d.season || ''), end = split ? (m >= 7 ? y + 1 : y) + '-06-30' : y + '-12-31', next = +end.slice(0, 4) + 1 + end.slice(4), c = String(p.contract || '').slice(0, 10);
    if (p.loanedIn) return ['임대가 끝나요', 'bad'];
    if (c && c <= end) return p.age < 31 && (p.rating || 0) >= 6.8 ? ['재계약해야 해요', 'g'] : ['계약이 끝나요', 'bad'];
    if (r.moves) return ['또 바뀔까요?', 'bad'];
    if (p.age + 1 >= (r.pos === 'GK' ? 38 : 34)) return [`${p.age + 1}세가 돼요`, 'g'];
    // Next season can be weeks away. Show the contract month, not an assumed year of time left.
    if (/^\d{4}-\d\d-\d\d$/.test(c) && c <= next) return [c.slice(0,7).replace('-', '.') + ' 계약 만료', 'g'];
    return [last(p.name) + ' 계속', ''];
  }
  function head(T) {
    const known = T.S.filter(s => s.xi).length, ko = r => H.jos(KO[r.pos] || r.pos, '은', '는');
    if (known < 2) return ['이번 시즌의 열한 자리예요.', '시즌이 끝날 때마다 한 칸씩 늘어나요.'];
    const mv = T.rows.filter(r => r.moves).sort((a, b) => b.n - a.n)[0], many = T.rows.slice().sort((a, b) => b.men - a.men)[0], stay = T.rows.slice().sort((a, b) => b.run - a.run)[0];
    const a = mv ? `${ko(mv)} 해마다 주인이 바뀌었어요.` : many.men > 2 ? `${ko(many)} ${cnt(many.men)} 사람이 거쳐 갔어요.` : '열한 자리가 크게 흔들리지 않았어요.';
    return [a, stay.run >= 2 ? `${H.jos(last(stay.now.n), '은', '는')} ${cnt(stay.run)} 시즌째 그대로예요.` : '지난 시즌과 같은 자리에 선 사람은 없어요.'];
  }
  function people(d, T, r) {
    const all = H.lgAll(d), gone = H.gnList(d), sq = new Set(list(d.squad).map(p => clean(p.name)));
    const seen = [], rows = T.S.map((s, i) => ({ s, p: r.c[i] })).filter(x => x.p).reverse().map(({ s, p }) => {
      const L = all.filter(x => p.id != null && x.id === p.id || clean(x.n) === p.n)[0], v = L && L.rows && L.rows[s.season], g = !sq.has(p.n) && (L && L.gone || (gone.filter(x => clean(x.e.n) === p.n)[0] || {}).e), first = seen.indexOf(p.n) < 0; seen.push(p.n);
      const other = T.rows.filter(q => q !== r && q.now && q.now.n === p.n)[0], to = g && (g.now && g.now.c || g.to), note = !first ? '' : r.now && r.now.n === p.n && sq.has(p.n) ? '<span class="nsx-g">지금 주전</span>' : other ? `지금은 ${KO[other.pos] || other.pos}` : sq.has(p.n) ? '우리 팀에 있어요' : g ? (g.loan ? '임대' : to ? e(H.ro(to)) + ' 떠남' : '떠남') : '떠남';
      return `<tr><td class="nsx-mu">${e(s.season)}</td><td><b>${e(last(p.n))}</b>${p.pos !== r.pos ? ` <span class="nsx-mu">${KO[p.pos] || e(p.pos)}</span>` : ''}</td><td>${v ? `${v[0]}경기${v[1] ? ' ' + v[1] + '골' : ''}` : '<span class="nsx-mu">출전 기록 없음</span>'}</td><td class="nsx-r">${note}</td></tr>`;
    });
    return `<section><h3>${KO[r.pos] || e(r.pos)} 자리를 지나간 ${r.men === 1 ? '한 사람' : cnt(r.men) + ' 사람'}</h3><table class="nsx-t">${rows.slice(0, 8).join('')}</table></section>`;
  }
  function plan(d, T, r, A) {
    const a = A[T.rows.indexOf(r)], name = KO[r.pos] || r.pos, ends = T.rows.filter((q, i) => q !== r && q.now && /끝나요|재계약/.test(A[i][0]))[0], slot = SLOT[r.pos] || r.pos;
    const t = r.moves ? `${H.jos(name, '은', '는')} 오래 맡길 사람을 찾을 때예요` : a[1] === 'bad' ? `${name} 자리가 비어요` : a[1] === 'g' ? `${name} 다음을 준비할 때예요` : `${H.jos(name, '은', '는')} 걱정하지 않아도 돼요`;
    const why = r.moves ? `${cnt(r.men)} 사람 모두 한 시즌을 넘기지 못했어요.` : r.now ? (a[1] ? `${last(r.now.n)}, ${a[0]}.` : `${H.jos(last(r.now.n), '이', '가')} 계속 맡으면 돼요.`) : '';
    return `<section><h3>그래서 다음 시즌에는</h3><p class="nsx-l">${e(t)}</p><p class="nsx-mu">${e(why)}${ends ? `<br>${e(KO[ends.pos] || ends.pos)}의 ${e(H.jos(last(ends.now.n), '도', '도'))} 계약이 끝나요.` : ''}</p><p class="nsx-go"><button type="button" class="nsx-b nsx-b1" data-nsx11="go:${e(slot)}">${e(name)} 정하러 가기</button></p></section>`;
  }
  function grid(d, T, A, lo, sel, shot) {
    const S = T.S.slice(lo, lo + SHOW), yo = youths(d), n = S.length, multi = new Set(T.S.map(s => s.club)).size > 1, to = A.filter(a => a[1]).length;
    const h = S.map(s => `<${shot ? 'div' : 'button type="button"'} class="nsx-gh" ${shot ? '' : `data-nsx11="year:${e(s.id)}" title="이 시즌 결산 열기"`}><b>${e(s.season)}</b><span>${e([multi ? s.club : '', s.sub].filter(Boolean).join(' '))}</span></${shot ? 'div' : 'button'}>`).join('');
    const rows = T.rows.map((r, k) => {
      let o = '', i = 0; const y = `grid-row:${k + 2};`;
      while (i < n) {
        const p = r.c[lo + i]; let w = 1;
        if (!p) { while (i + w < n && !r.c[lo + i + w]) w++; o += `<span class="nsx-gn" style="${y}grid-column:${i + 2}/span ${w}">${k || S.slice(i, i + w).some(s => s.xi) ? '' : '기록 없음'}</span>`; }
        else { while (i + w < n && r.c[lo + i + w] && r.c[lo + i + w].n === p.n && S[i + w].club === S[i].club) w++; o += `<span class="nsx-gb ${r.moves ? 'nsx-gw' : yo.has(p.n) ? 'nsx-gy' : ''}" style="${y}grid-column:${i + 2}/span ${w}" title="${e(p.n)}${p.pos !== r.pos ? ' · ' + (KO[p.pos] || p.pos) : ''}">${e(last(p.n))}</span>`; }
        i += w;
      }
      const a = A[k]; return `<button type="button" class="nsx-gp" style="${y}grid-column:1" data-nsx11="row:${k}" aria-pressed="${r === sel}">${KO[r.pos] || e(r.pos)}</button>${o}<span class="nsx-gx ${a[1] ? 'nsx-' + a[1] : ''}" style="${y}grid-column:${n + 2}">${e(a[0])}</span>`;
    }).join('');
    return `<div class="nsx-gs"><div class="nsx-gt" style="--n:${n};min-width:${260 + n * 118}px"><span class="nsx-gh"></span>${h}<span class="nsx-gh nsx-gz"><b>다음 시즌</b><span>${to ? '정할 자리 ' + (to > 10 ? to : cnt(to)) + ' 곳' : '정할 자리 없음'}</span></span>${rows}</div></div>
      <p class="nsx-lg">${T.rows.some(r => !r.moves && r.c.slice(lo, lo + SHOW).some(p => p && yo.has(p.n))) ? '<span><i class="nsx-gy"></i>우리 유스 출신</span>' : ''}<span><i class="nsx-gb"></i>그 밖의 선수</span>${T.rows.some(r => r.moves) ? '<span><i class="nsx-gw"></i>해마다 바뀐 자리</span>' : ''}</p>`;
  }
  function page(d) {
    if (!Y.mods.chron) { Y.loadMod('chron', () => setTimeout(draw, 0)); return '<p class="nsx nsx-wait">시즌 기록을 펼치는 중이에요.</p>'; }
    const T = table(d); page.t = null;
    if (!T.rows.length) return '<div class="nsx"><div class="nsx-hd"><div><h2>아직 채울 자리가 없어요.</h2><p>공식 경기를 몇 번 치르면, 가장 많이 선 열한 사람이 여기에 놓여요.</p></div></div></div>';
    const A = T.rows.map(r => ahead(d, r)), max = Math.max(0, T.S.length - SHOW), lo = from == null ? max : Math.min(from, max), sel = T.rows[pick] || T.rows.filter(r => r.moves)[0] || T.rows[A.findIndex(a => a[1] === 'bad')] || T.rows[A.findIndex(a => a[1])] || T.rows[0], h = head(T), miss = T.S.slice(lo, lo + SHOW).some(s => !s.xi && !s.live);
    page.t = { d, T, A, lo, sel, h };
    const nav = max ? `<nav class="nsx-seg" aria-label="시즌 넘기기">${lo > 0 ? '<button type="button" data-nsx11="old">‹ 이전 시즌</button>' : ''}${lo < max ? '<button type="button" data-nsx11="new">최근 시즌 ›</button>' : ''}</nav>` : '';
    return `<div class="nsx nsx-11"><div class="nsx-hd"><div><h2>${h.map(e).join('<br>')}</h2></div>${nav}<button type="button" data-nsx11="png">그림으로 저장</button></div>
      ${grid(d, T, A, lo, sel)}<div class="nsx-two">${people(d, T, sel)}${plan(d, T, sel, A)}</div>${miss ? '<p class="nsx-foot">야고비를 켜기 전 시즌은 누가 어느 자리였는지 남아 있지 않아요.</p>' : ''}</div>`;
  }
  function draw() { if (st.view === 'trophy' && st.trTab === 'eleven' && st.data) Y.trophyDraw(st.data); }
  function save(b) {
    const P = page.t; if (!P || b.disabled) return; b.disabled = true; const say = (t, end) => { b.textContent = t; if (end) { b.disabled = false; setTimeout(() => { if (b.isConnected && !b.disabled) b.textContent = '그림으로 저장'; }, 5000); } }; say('그림을 만드는 중');
    const cs = getComputedStyle(document.body), vars = ['ink', 'muted', 'line', 'soft', 'panel', 'bg', 'acc', 'acc-t', 'on-acc', 'ok', 'bad', 'warn'].map(k => { const v = cs.getPropertyValue('--' + k).trim(); return v ? `--${k}:${v}` : ''; }).filter(Boolean).join(';');
    fetch(document.getElementById('nsxCss').href).then(r => r.text()).then(css => {
      const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-99999px;top:0;width:1280px';
      const own = `.nsx-shot{${vars};background:var(--bg);padding:34px 40px;font-family:Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif}`;
      box.innerHTML = `<style>${own}</style><div class="nsx-shot"><div class="nsx nsx-11"><div class="nsx-hd"><div><h2>${P.h.map(e).join('<br>')}</h2><p>${e(P.d.club)} 열한 자리</p></div></div>${grid(P.d, P.T, P.A, P.lo, null, true)}</div></div>`; document.body.appendChild(box);
      Y.xb.pngOf(box.lastChild, own + css + 'button{font-family:inherit}', blob => {
        box.remove(); if (!blob) return say('저장하지 못했어요', true);
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_열한자리_' + String(P.d.club || '').replace(/[\\/:*?"<>|]/g, '') + '_' + String(P.d.season || '').replace(/\//g, '-') + '.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); say('저장했어요', true);
      });
    }).catch(() => say('저장하지 못했어요', true));
  }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-nsx11]'); if (!b || !st.data) return; const v = b.getAttribute('data-nsx11'), i = v.indexOf(':'), k = i < 0 ? v : v.slice(0, i), a = v.slice(i + 1), P = page.t;
    if (k === 'png') return save(b);
    if (k === 'year') return Y.reviewOpen('home', a);
    if (k === 'go') { st.scSlot = st.scPathJump = a; Y.navGo('scout@rank'); window.scrollTo(0, 0); return; }
    if (k === 'row') pick = +a; else if (P) from = Math.max(0, P.lo + (k === 'old' ? -SHOW + 1 : SHOW - 1));
    draw(); const n = document.querySelector(`#view-trophy [data-nsx11="${v}"]`); if (n) n.focus({ preventScroll: true });
  });
  Y.mods.eleven = { page, table, ahead };
})(window.YG);
