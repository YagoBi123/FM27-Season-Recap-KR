/* 지난 이야기 (jacob 12-24 "7"): the first time a career is opened after three days or more, one card says where he left off.
   It opens at once with 야고비's own lines; with an AI connected one request then rewrites the story part in place. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.lastplay) return;
  const esc = Y.esc, str = x => typeof x === 'string' ? x.trim() : '', L = n => Y.lastName(n), md = x => { x = String(x || ''); return +x.slice(5, 7) + '월 ' + +x.slice(8, 10) + '일'; };
  function css() {
    if (document.getElementById('bckCss')) return;
    const e = document.createElement('style'); e.id = 'bckCss';
    e.textContent = `.bck{position:relative;box-sizing:border-box;width:min(760px,94vw);max-height:90vh;overflow:auto;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:20px 22px;text-align:left;word-break:keep-all}.bck-h{display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline;padding:0 34px 12px 0;border-bottom:1px solid var(--line)}.bck-h b{font-size:19px}.bck-h span,.bck-n{font-size:14px;color:var(--muted)}
.bck h3{margin:16px 0 8px;font-size:22px;line-height:1.4;text-wrap:pretty}.bck p{margin:0;font-size:16px;line-height:1.6;text-wrap:pretty}.bck-r{display:grid;grid-template-columns:92px minmax(0,1fr) auto;gap:6px 16px;align-items:center;border-top:1px solid var(--line);padding:13px 0}.bck h3+.bck-l,.bck>p+.bck-l{margin-top:16px}.bck-r>b{color:var(--acc-t,var(--acc));font-size:15px}.bck-r p{font-size:15px}
.bck-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding-top:14px;border-top:1px solid var(--line)}.bck-f .bck-n{margin-left:auto}.bck-x{all:unset;position:absolute;right:14px;top:14px;width:30px;height:30px;text-align:center;font-size:17px;cursor:pointer}.bck :is(button):focus-visible{outline:2px solid var(--acc);outline-offset:2px}@media(max-width:620px){.bck-r{grid-template-columns:1fr auto}.bck-r p{grid-column:1/-1;grid-row:2}}`;
    document.head.appendChild(e);
  }
  // What he was in the middle of. The first that is true, from things he did himself first.
  function open(d) {
    let B = {}; try { B = Y.scStore(d).board || {}; } catch (e) { }
    const b = Object.keys(B).map(k => B[k]).filter(x => x && x.name), hurt = (d.injuries || []).slice().sort((a, z) => (z.days || 0) - (a.days || 0))[0];
    if (b.length) return ['영입 보드에 ' + b.slice(0, 2).map(x => L(x.name)).join(', ') + (b.length > 2 ? ' 등 ' + b.length + '명' : b.length > 1 ? ' 두 명' : ' 한 명') + '을 적어 뒀어요.' + (hurt ? ' ' + L(hurt.player) + jo(L(hurt.player), '은', '는') + ' 부상 중이에요.' : ''), '영입 보드 열기', 'market'];
    const end = (d.squad || []).filter(p => p.contract && (p.apps || 0) >= 3 && (Date.parse(p.contract) - Date.parse(d.gameDate)) / 864e5 < 300).sort((a, z) => (z.apps || 0) - (a.apps || 0))[0];
    if (end) return [L(end.name) + '의 계약이 ' + md(end.contract) + '에 끝나요. 재계약을 아직 하지 않았어요.', '선수단 열기', 'squad'];
    if (hurt) return [L(hurt.player) + jo(L(hurt.player), '이', '가') + ' ' + (hurt.what || '부상') + '으로 빠져 있어요.' + (hurt.duration ? ' 돌아오기까지 ' + hurt.duration + ' 걸려요.' : ''), '선수단 열기', 'squad'];
    return null;
  }
  const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b) : /[lmnr]$/i.test(w) ? a : b; };
  function watch(d, R) {
    const last = R.rows(d).filter(x => x.men.length).slice(-6), top = (d.squad || []).filter(p => p.goals >= 3 && !p.injured).sort((a, b) => b.goals - a.goals).slice(0, 3);
    for (const p of top) { const his = last.map(x => x.men.find(m => m.n === p.name)).filter(m => m && m.min !== 0); let n = 0; for (const m of his.slice().reverse()) { if (+m.m.goals) break; n++; } if (n >= 3) return [L(p.name) + jo(L(p.name), '이', '가') + ' ' + n + '경기째 골이 없어요. 시즌 ' + p.goals + '골을 넣은 선수예요.', '선수단 열기', 'squad']; }
    const three = last.slice(-3); if (three.length === 3) { const w = (d.squad || []).filter(p => !p.keeper && !/GK/.test(p.pos || '')).find(p => three.every(x => { const m = x.men.find(z => z.n === p.name); return m && !m.sub && m.min >= 90; })); if (w) return [L(w.name) + jo(L(w.name), '이', '가') + ' 최근 세 경기를 모두 끝까지 뛰었어요.', '선수단 열기', 'squad']; }
    return null;
  }
  function plan(d, from) {
    const R = Y.mods.recq, s = d.status || {}, o5 = R.run(d, { season: 'this', last: 5 }), g = (d.next || [])[0], M = Y.mods.memo && Y.mods.memo.list(d)[0], rows = [];
    const op = open(d), wt = watch(d, R); if (op) rows.push(['open', '하다 만 일'].concat(op)); if (wt) rows.push(['watch', '지켜볼 일'].concat(wt));
    if (g) { const t = (d.table || []).find(r => r.team === g.opp); rows.push(['next', '다음 경기', g.opp + ' ' + (g.home ? '홈 경기' : '원정') + ', ' + md(g.date) + '이에요.' + (t ? ' 상대는 지금 ' + t.pos + '위예요.' : ''), '다음 경기 열기', 'game']); }
    return { top: (s.position ? '지금 ' + s.position + '위' : d.club) + (o5.n ? '이고, 최근 ' + o5.n + '경기는 ' + o5.W + '승 ' + o5.D + '무 ' + o5.L + '패예요.' : '예요.'), text: '마지막으로 하던 날은 ' + md(from || d.gameDate) + '이에요.' + (M && M.k ? ' 시즌 수첩에는 “' + M.t.replace(/\.$/, '') + '”라고 적혀 있어요.' : ''), rows };
  }
  function ask(d, P, id) {
    const A = Y.mods.ai, T = ['[우리 팀]'].concat(A.teamLines(d, {}));
    T.push('[마지막으로 하던 날] ' + P.text, Y.mods.memo ? Y.mods.memo.lines(d, 14) : '', '[야고비가 찾은 것]');
    P.rows.forEach(r => T.push('- ' + r[1] + ': ' + r[2]));
    T.push('[부상]', ...(d.injuries || []).map(i => '- ' + i.player + ' ' + (i.what || '') + ' ' + (i.duration || '')));
    (d.next || []).slice(0, 3).forEach(g => T.push('- 앞으로: ' + g.date + ' ' + (g.home ? '홈' : '원정') + ' ' + g.opp));
    A.ask(d, id, '며칠 만에 게임을 다시 켠 감독에게 비서가 하는 "지난 이야기"를 써. 드라마 앞의 줄거리처럼, 어디까지 왔고 무엇을 하던 중이었는지 바로 떠오르게. 존댓말(~해요), 이모지 없이. 자료의 이름과 숫자만 쓰고 없는 일은 지어내지 마. 각 항목은 [야고비가 찾은 것]의 같은 항목과 같은 선수·같은 일을 다뤄야 해. 없는 항목은 빈 문자열.\n출력은 JSON 하나만.\n{ "top": "지금까지를 한 문장으로 (30자 안팎)", "text": "줄거리 2문장", "open": "하다 만 일 1~2문장", "watch": "지켜볼 일 1~2문장", "next": "다음 경기 1~2문장" }', T.filter(Boolean).join('\n'), '지난 이야기');
  }
  let box = null, cur = null;
  function paint(ai, wait) {
    if (!box) return; const P = cur.P, o = ai || {};
    box.innerHTML = '<div class="bck" role="dialog" aria-label="지난 이야기"><button type="button" class="bck-x" data-bck="x" aria-label="닫기">✕</button><div class="bck-h"><b>지난 이야기</b><span>' + cur.gap + '일 만에 다시 열었어요</span></div><h3>' + esc(str(o.top) || P.top) + '</h3><p>' + esc(str(o.text) || P.text) + '</p><div class="bck-l">'
      + P.rows.map(r => '<div class="bck-r"><b>' + r[1] + '</b><p>' + esc(str(o[r[0]]) || r[2]) + '</p><button type="button" class="ghost" data-bck="' + r[4] + '">' + r[3] + '</button></div>').join('') + '</div><div class="bck-f"><button type="button" class="primary" data-bck="x">이어서 하기</button><button type="button" class="ghost" data-bck="off">이 안내 그만 보기</button>' + (wait ? '<span class="bck-n" role="status">AI가 줄거리를 다듬는 중이에요</span>' : '') + '</div></div>';
  }
  function close() { if (!box) return; const b = box; box = null; b.remove(); document.removeEventListener('keydown', esc1); cur.done(); }
  const esc1 = e => { if (e.key === 'Escape') close(); };
  function show(d, gap, from, done) {
    try { Y.mods.back.fold(); } catch (e) { }
    css(); cur = { P: plan(d, from), gap, done }; box = document.createElement('div'); box.className = 'celebrate'; document.body.appendChild(box);
    const A = Y.mods.ai, ai = !!(A && A.can && A.can(d)), id = 'back.' + String(d.gameDate).replace(/\D/g, '').slice(0, 8), had = ai && A.get(d, id);
    paint(had && had.o, ai && !had); document.addEventListener('keydown', esc1);
    box.addEventListener('click', e => { const b = e.target.closest('[data-bck]'); if (e.target === box) return close(); if (!b) return; const k = b.getAttribute('data-bck');
      if (k === 'off') { try { localStorage.setItem('yagobi.pop.back', 'off'); } catch (er) { } Y.toast('', '지난 이야기를 껐어요', '설정의 팝업 목록에서 다시 켤 수 있어요.'); } close(); if (k !== 'x' && k !== 'off') Y.navGo(k); });
    if (ai && !had) { A.onDone.back = (dd, i, o) => { if (i === id) paint(o, false); }; ask(d, cur.P, id); setTimeout(() => { if (box && !A.get(d, id) && !A.chatState(id)) paint(null, false); }, 12e4); }
  }
  Y.mods.lastplay = { show };
})();
