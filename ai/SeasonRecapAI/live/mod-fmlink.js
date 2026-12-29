/* fm-link-v1 (jacob 12-25 "1번 + 2번 같이"): Yagobi and FM follow each other.
   go()   a "FM에서 열기" button → the plugin opens that player or screen in FM, then FM comes to the front.
   show() what FM shows now (v.fm of /api/version) → a small card with what Yagobi knows about it, or the open player window
          turns to that player. Loaded only on the first press or when FM shows a player, a club or a match.
   Nothing is stored and nothing is asked of FM here beyond the press. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.fmlink) return;
  const E = Y.esc, clean = n => { try { return Y.cleanName(n); } catch (e) { return String(n || ''); } };
  const fold = s => clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const num = (v, n) => (+v).toFixed(n);

  // ---- Yagobi → FM ----
  const WHY = {
    match: ['경기 중에는 FM 화면을 바꾸지 않아요', '경기가 끝난 뒤에 눌러 주세요'],
    busy: ['FM이 처리 중이에요', '잠시 뒤에 다시 눌러 주세요'],
    player: ['이 선수를 FM에서 바로 열지 못했어요', 'FM 위쪽 검색에서 이름으로 찾아 주세요'],
    screen: ['이 화면을 FM에서 바로 열지 못했어요', 'FM 메뉴에서 열어 주세요']
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let busy = false;
  async function go(kind, val, btn) {
    if (busy) return; busy = true; if (btn) btn.setAttribute('aria-busy', 'true');
    let st = null;
    try {
      const J = (url, o) => fetch(url, Object.assign({ cache: 'no-store' }, o)).then(r => { if (!r.ok) throw 0; return r.json(); });
      st = await J('/api/fm/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(kind === 'player' ? { player: +val } : { screen: val }) });
      const n = st.n;
      for (let i = 0; i < 20 && st.state === 'wait'; i++) { await wait(100); st = await J('/api/fm/open'); if (st.n !== n) break; }
    } catch (e) { st = null; }
    busy = false; if (btn) btn.removeAttribute('aria-busy');
    if (st && st.state === 'ok') { try { Y.fmFront ? Y.fmFront() : window.chrome.webview.postMessage('pop:fm'); } catch (e) { } return true; }
    const w = WHY[st && st.why] || ['FM에서 열지 못했어요', 'FM이 켜져 있는지 확인해 주세요'];
    // A window over the page hides the notice, so the button itself says it there.
    if (btn && btn.closest('#drawer, .tw-ov')) { const was = btn.textContent; btn.textContent = st && st.why === 'match' ? '경기 끝나고 열 수 있어요' : 'FM에서 못 열었어요'; btn.title = w[0] + ' · ' + w[1]; setTimeout(() => { if (btn.isConnected) btn.textContent = was; }, 4000); }
    else try { Y.toast('🎮', w[0], w[1], false, true); } catch (e) { }
    return false;
  }

  // ---- FM → Yagobi ----
  let box = null, cur = null, shut = '', late = 0, moved = 0;
  const id = v => v ? [v.k, v.id || '', v.n || '', v.a || '', v.d || ''].join('|') : '';
  const stat = (l, v) => '<div><small>' + l + '</small><b>' + v + '</b></div>';
  const months = (a, b) => { const n = Y.daysBetween(a, b); return n == null ? null : Math.floor(n / 30.4); };

  function last5(d, p) {
    const same = d.squad.filter(q => fold(q.name) === fold(p.name)).length > 1, r = [];
    for (const g of (Y.perfAll(d) || {}).games || []) {
      if (g.multi) continue;
      const x = (g.ps || []).filter(y => y.id != null && p.id != null ? String(y.id) === String(p.id) : !same && fold(y.n) === fold(p.name))[0];
      if (x && x.r > 0) r.push(+x.r); if (r.length === 5) break;
    }
    return r.length >= 3 ? { n: r.length, v: r.reduce((a, b) => a + b, 0) / r.length } : null;
  }
  // The one thing worth saying: what needs a hand first, then where he leads the squad.
  function fact(d, p) {
    if (p.injured) return ['bad', '부상 중이에요'];
    const m = p.contract && d.gameDate ? months(d.gameDate, p.contract) : null;
    if (m != null && m <= 12) return ['warn', m < 1 ? '계약이 한 달 안에 끝나요' : '계약이 ' + m + '개월 남았어요'];
    const top = [['rating', '평점', 3], ['goals', '득점', 1], ['assists', '도움', 1], ['minutes', '출전 시간', 1]].map(([k, l, min]) => {
      const all = d.squad.filter(q => q[k] > 0 && (k !== 'rating' || q.apps >= min));
      return all.includes(p) && all.length >= 5 ? { l, r: 1 + all.filter(q => q[k] > p[k]).length } : null;
    }).filter(x => x && x.r <= 3).sort((a, b) => a.r - b.r)[0];
    return top ? ['ok', '팀 안 ' + top.l + ' ' + top.r + '위'] : null;
  }
  const btn = (act, label) => '<button type="button" class="fml-b" data-fml="' + act + '">' + label + '</button>';

  function mine(d, p) {
    const f = last5(d, p), x = fact(d, p);
    return { act: () => Y.openPlayer({ name: p.name, id: p.id, row: p }), html: '<div class="fml-w">' + Y.faceHtml(p.id, p.name, 'face', 'me')
      + '<div class="fml-t"><b>' + E(clean(p.name)) + '</b><span>' + [p.number != null ? '#' + p.number : '', Y.fm642(p.pos) || '', p.age ? p.age + '세' : ''].filter(Boolean).map(E).join(' · ') + '</span></div></div>'
      + '<div class="fml-s">' + (f ? stat('최근 ' + f.n + '경기', num(f.v, 2)) : stat('평점', p.rating > 0 ? num(p.rating, 2) : '–')) + stat('출전', p.apps == null ? '–' : +p.apps)
      + (p.keeper ? '' : stat('골 · 도움', (p.goals == null ? '–' : +p.goals) + ' · ' + (p.assists == null ? '–' : +p.assists))) + '</div>'
      + (x ? '<p class="fml-f ' + x[0] + '">' + E(x[1]) + '</p>' : ''), go: '자세히 보기' };
  }
  function scouted(d, v) {
    let all = []; try { all = Y.scModel(d).all.filter(x => !x.mine); } catch (e) { }
    let hit = all.filter(x => v.id && x.raw.id != null && String(x.raw.id) === String(v.id)); if (!hit.length) { hit = all.filter(x => x.raw.id == null && fold(x.name) === fold(v.n)); }
    if (hit.length !== 1) return null;
    const x = hit[0], p = x.raw, money = p.valueMin && p.valueMax && p.valueMin !== p.valueMax ? p.valueMin + '~' + p.valueMax : p.valueMin || p.valueMax || '';
    return { act: () => { try { Y.touchScoutOpen(x.key); } catch (e) { } }, html: '<div class="fml-w">' + Y.faceHtml(p.id, p.name, 'face')
      + '<div class="fml-t"><b>' + E(x.name) + '</b><span>' + [p.club, p.pos, p.age ? p.age + '세' : ''].filter(Boolean).map(E).join(' · ') + '</span></div></div>'
      + '<div class="fml-s">' + stat('평점', p.rating > 0 ? num(p.rating, 2) : '–') + stat('골 · 도움', (p.goals || 0) + ' · ' + (p.assists || 0)) + (money ? stat('몸값', E(money)) : '') + '</div>', go: '영입 분석 보기' };
  }
  function club(d, v) {
    const t = (d.table || []).filter(r => fold(r.team) === fold(v.n))[0]; if (fold(d.club) === fold(v.n) || t && t.mine) return null;
    const met = Y.recordMatches(d).filter(r => fold(r.opp) === fold(v.n)), w = met.filter(r => r.res === 'W').length, l = met.filter(r => r.res === 'L').length;
    const nx = (d.next || []).filter(g => fold(g.opp) === fold(v.n))[0], days = nx && Y.daysBetween(d.gameDate, nx.date);
    if (!t && !met.length && !nx) return null;
    return { act: met.length ? () => record(met[0]) : null, html: '<div class="fml-w">' + Y.teamLogo(d, v.n, 'fml-l') + '<div class="fml-t"><b>' + E(v.n) + '</b><span>' + (t ? E(d.division || '리그') + ' ' + t.pos + '위' : '다른 리그') + '</span></div></div>'
      + '<div class="fml-s">' + (t ? stat('승점', t.points) : '') + (t && t.form ? stat('최근', '<i class="fml-r">' + String(t.form).slice(-5).split('').map(c => '<u class="' + (/[WDL]/.test(c) ? c : '') + '">' + ({ W: '승', D: '무', L: '패' }[c] || '') + '</u>').join('') + '</i>') : '')
      + (met.length ? stat('우리와', w + '승 ' + (met.length - w - l) + '무 ' + l + '패') : '') + '</div>'
      + (days != null && days >= 0 ? '<p class="fml-f warn">' + (days ? days + '일 뒤 ' : '오늘 ') + (nx.home ? '홈' : '원정') + '에서 만나요</p>' : ''), go: '지난 맞대결 보기' };
  }
  function match(d, v) {
    const own = fold(v.n) === fold(d.club), opp = own ? v.a : fold(v.a) === fold(d.club) ? v.n : null; if (!opp) return null;
    const near = r => fold(r.opp) === fold(opp) && (!v.d || String(r.date).slice(0, 10) === v.d);
    const r = Y.recordMatches(d).filter(near)[0], nx = r ? null : (d.next || []).filter(near)[0]; if (!r && !nx) return null;
    const head = s => '<div class="fml-w">' + Y.teamLogo(d, opp, 'fml-l') + '<div class="fml-t"><b>' + E(opp) + '전' + (r ? ' ' + r.gf + '-' + r.ga : '') + '</b><span>' + E(String((r || nx).date).slice(5, 10).replace('-', '.')) + ' · ' + ((r || nx).home ? '홈' : '원정') + ' · ' + E(s) + '</span></div></div>';
    if (r) return { act: () => record(r), html: head(r.comp || ''), go: '경기 기록 보기' };
    const days = Y.daysBetween(d.gameDate, nx.date);
    return { act: null, html: head(nx.comp || '') + (days != null ? '<p class="fml-f warn">' + (days > 0 ? days + '일 뒤 경기예요' : '오늘 경기예요') + '</p>' : '') };
  }
  // The match centre opens a kept match through its own list button; the same attribute is used here.
  function record(r) { const b = document.createElement('button'); b.setAttribute('data-mcsel', r.id); b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }

  const typing = () => { const a = document.activeElement; return !!a && (/^(input|textarea|select)$/i.test(a.tagName) || a.isContentEditable); };
  function hide() { clearTimeout(late); if (box) { box.remove(); box = null; } }
  // PC 12-26: the page under the line jumped 40 px each time it came or went, so a press missed. FM went elsewhere → the line stays
  // as "방금 본" until ✕ or the next room; and it first comes in only when the mouse is not being used on this page.
  function rest() { clearTimeout(late); if (box) { box.classList.add('old'); box.firstChild.textContent = 'FM에서 방금 본 것'; } }
  document.addEventListener('pointermove', () => { moved = Date.now(); }, { passive: true });
  document.addEventListener('click', e => { if (box && box.classList.contains('old') && e.target.closest('[data-view],[data-nav],#v6rooms button')) hide(); });

  function show(v, off) {
    clearTimeout(late); cur = v || null; const k = id(cur), S = Y.state, d = S && S.data;
    if (off || !d || Y.matchOn()) return hide();
    if (!cur) { shut = ''; return rest(); }
    const dr = document.getElementById('drawer'), open = dr && !dr.hidden && S.player;
    const p = cur.k === 'p' ? (d.squad || []).filter(q => cur.id ? String(q.id) === String(cur.id) : fold(q.name) === fold(cur.n))[0] : null;
    if (open && p) { if (String(S.player.id || '') !== String(p.id || '') && !typing()) Y.openPlayer({ name: p.name, id: p.id, row: p }); if (!box) return; }
    if (cur.k === 'p' && !p && d.manager && fold(cur.n) === fold(d.manager)) return rest(); // our own manager is not a player
    if (shut === k) return hide();
    let c = null;
    try { c = p ? mine(d, p) : cur.k === 'p' ? scouted(d, cur) : cur.k === 'c' ? club(d, cur) : match(d, cur); } catch (e) { c = null; }
    if (!c && cur.k === 'p') c = { act: null, html: '<div class="fml-t"><b>' + E(clean(cur.n)) + '</b><span>야고비에 아직 기록이 없는 선수예요</span></div>' };
    if (!c) return rest();
    if (!box && Date.now() - moved < 900) { late = setTimeout(() => show(cur), 300); return; }
    css(); if (!box) { box = document.createElement('aside'); box.id = 'fmlink'; box.setAttribute('aria-label', 'FM에서 보는 중'); const m = document.getElementById('main'); m.parentNode.insertBefore(box, m); }
    box.classList.remove('old'); box.innerHTML = '<small>FM에서 보는 중</small><div class="fml-m">' + c.html + '</div>' + (c.act && c.go ? btn('go', c.go) : '') + (Y.sideOpen ? '<button type="button" class="fml-x" data-fml="side" title="FM 옆에 좁은 창으로 띄워요">옆 창으로</button>' : '') + '<button type="button" class="fml-x" data-fml="x" aria-label="닫기" title="닫기 (다른 걸 열면 다시 나와요)">✕</button>';
    box.onclick = e => { const b = e.target.closest('[data-fml]'); if (!b) return; if (b.dataset.fml === 'side') { Y.sideOpen(); return; } shut = k; hide(); if (b.dataset.fml === 'go') c.act(); };
  }

  function css() {
    if (document.getElementById('fml-css')) return;
    const s = document.createElement('style'); s.id = 'fml-css';
    // One line under the top bar, in the page's own flow: it covers nothing, and stays in sight while the page is scrolled.
    s.textContent = '#fmlink{position:sticky;top:calc(var(--toph,65px) + 6px);z-index:30;box-sizing:border-box;display:flex;align-items:center;gap:10px 20px;flex-wrap:wrap;margin:10px 24px 0;min-height:62px;padding:9px 12px;border:1px solid var(--line);border-left:3px solid var(--ok,#3fbf7f);border-radius:10px;background:var(--panel);color:var(--ink);box-shadow:0 6px 18px rgba(0,0,0,.22)}'
      + '#fmlink.old{border-left-color:var(--line)}'
      + '#fmlink>small{font-size:13px;font-weight:700;color:var(--muted);white-space:nowrap}.fml-x{all:unset;padding:6px 9px;cursor:pointer;border-radius:6px;font-size:14px;color:var(--muted)}.fml-x:hover{color:var(--ink);background:var(--soft)}'
      + '.fml-m{display:flex;align-items:center;gap:6px 20px;min-width:0;flex:1 1 320px;flex-wrap:wrap}.fml-w{display:flex;align-items:center;gap:10px;min-width:0}.fml-w>.face,.fml-w>.fml-l{width:38px;height:38px;flex:none;object-fit:contain}.fml-t{min-width:0;max-width:300px}.fml-t b{display:block;font-size:16px;line-height:1.3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fml-t span{display:block;font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.fml-s{display:flex;gap:18px}.fml-s small{display:block;font-size:12px;color:var(--muted);white-space:nowrap}.fml-s b{font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap}'
      + '.fml-f{margin:0;font-size:14px;font-weight:700;white-space:nowrap}.fml-f.ok{color:var(--ok,#3fbf7f)}.fml-f.warn{color:var(--warn,#e8b23a)}.fml-f.bad{color:var(--bad,#ef6a5a)}html[data-theme="light"] .fml-f.ok{color:#14603a}html[data-theme="light"] .fml-f.warn{color:#8a4b00}html[data-theme="light"] .fml-f.bad{color:#b3261e}'
      + '.fml-r{display:flex;gap:3px;font-style:normal}.fml-r u{text-decoration:none;font-size:12px;line-height:19px;width:19px;text-align:center;border-radius:4px;background:var(--soft);color:var(--ink)}.fml-r .W{background:#1f7a4d;color:#fff}.fml-r .L{background:#a53a34;color:#fff}'
      + '.fml-b{flex:none;padding:8px 14px;border:0;border-radius:9px;background:var(--acc,#f2ad3d);color:var(--on-acc,#14100a);font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}'
      + '#fmlink :focus-visible{outline:2px solid var(--ink);outline-offset:2px}@media(max-width:760px){#fmlink{margin:8px 10px 0;padding-right:44px}#fmlink>[data-fml=x]{position:absolute;right:6px;top:6px}}';
    document.head.appendChild(s);
  }
  Y.mods.fmlink = { go, show, redraw: () => { if (cur) show(cur); }, fact, last5 };
})();
