/* 시즌 수첩 (jacob 12-24 "8"): one line per match, so the paper, the 비서 and the fan chat remember the same season.
   The line comes back with the paper piece (no extra request); without an AI 야고비 writes it from the result.
   The manager can change any line and add his own. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.memo) return;
  const esc = Y.esc, KEY = d => Y.careerKey(d, 'memo'), cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const load = d => { const s = Y.loadJson(KEY(d), null) || {}; return { picks: s.picks, ed: s.ed || {}, own: Array.isArray(s.own) ? s.own : [] }; }, save = (d, s) => Y.saveJson(KEY(d), s);
  const L = n => Y.lastName(n), key = x => x.date + '|' + x.opp;
  // 야고비's own line: the one thing about the match that a season story would keep. `past` = the matches before it, oldest first.
  function plain(x, past) {
    const at = x.opp + (x.home ? '전' : ' 원정'), sc = x.gf + '-' + x.ga, ev = x.ev || [], back = past.slice().reverse(), run = f => { let n = 0; for (const p of back) { if (!f(p)) break; n++; } return n; };
    let us = 0, th = 0, low = 0, high = 0; ev.forEach(e => { e.us ? us++ : th++; low = Math.min(low, us - th); high = Math.max(high, us - th); });
    const by = {}; ev.filter(e => e.us && e.who).forEach(e => { by[e.who] = (by[e.who] || 0) + 1; }); const top = Object.keys(by).sort((a, b) => by[b] - by[a])[0], last = ev[ev.length - 1], who = top ? L(top) : '';
    if (x.res === 'W') {
      if (low < 0) return at + '에서 먼저 실점하고 ' + sc + '로 뒤집었다.';
      if (last && last.us && last.t >= 85 && x.gf - x.ga === 1) return at + '에서 ' + last.t + '분 ' + (last.who ? L(last.who) + '의 골' : '골') + '로 ' + sc + ' 승리를 가져왔다.';
      const n = run(p => p.res !== 'W'); if (n >= 3) return at + ' ' + sc + ' 승리로 ' + n + '경기 무승을 끊었다.';
      const w = run(p => p.res === 'W') + 1; if (w >= 3) return at + '까지 이겨 ' + w + '연승이 됐다.';
      if (by[top] >= 2) return at + '에서 ' + who + (by[top] >= 3 ? '의 해트트릭으로 ' : '의 두 골로 ') + sc + '로 이겼다.';
      return at + '에서 ' + sc + '로 이겼다.' + (x.ga ? '' : ' 골은 내주지 않았다.');
    }
    if (x.res === 'L') {
      if (high > 0) return at + '에서 앞서다가 ' + sc + '로 뒤집혔다.';
      const n = run(p => p.res === 'L') + 1; if (n >= 2) return at + '도 ' + sc + '로 져 ' + n + '연패가 됐다.';
      const u = run(p => p.res !== 'L'); if (u >= 5) return at + '에서 ' + sc + '로 져 ' + u + '경기 무패가 끝났다.';
      return at + '에서 ' + sc + '로 졌다.' + (x.gf ? '' : ' 골을 넣지 못했다.');
    }
    if (high > 0 && last && !last.us && last.t >= 80) return at + '에서 ' + last.t + '분에 실점해 ' + sc + '로 비겼다.';
    if (low < 0) return at + '에서 먼저 실점했지만 ' + sc + '로 비겼다.';
    return at + '에서 ' + sc + '로 비겼다.';
  }
  // This season's notebook, newest first: { d: date, t: text, k: match key or '', own: id }
  function list(d) {
    const R = Y.mods.recq; if (!R) return []; const s = load(d), now = R.rows(d).filter(x => x.season === d.season), A = Y.mods.ai, ai = A && A.memos ? A.memos(d) : {};
    const out = now.map((x, i) => { const k = key(x), own = plain(x, now.slice(0, i)), a = ai[x.date] && cut(ai[x.date], 90); return { d: x.date, k, t: s.ed[k] || a || own, ed: !!s.ed[k] }; });
    s.own.forEach((o, i) => { if (o.s === d.season) out.push({ d: o.d, k: '', own: i, t: o.t }); });
    return out.sort((a, b) => b.d.localeCompare(a.d) || (a.k ? 1 : 0) - (b.k ? 1 : 0));
  }
  const day = x => +x.slice(5, 7) + '.' + +x.slice(8, 10);
  // For the AI: the manager's own lines count as much as the matches. Oldest first.
  function lines(d, n) { const l = list(d).slice(0, n || 12).reverse(); return l.length ? '[시즌 수첩 (오래된→최근)]\n' + l.map(x => '- ' + day(x.d) + ' ' + (x.k ? '' : '(감독이 직접 적음) ') + x.t).join('\n') : ''; }

  let ST = { edit: '', all: false };
  function css() {
    if (document.getElementById('smkCss')) return;
    const e = document.createElement('style'); e.id = 'smkCss';
    e.textContent = `.card.smk{margin-top:14px;max-width:940px}.smk-l{max-width:900px}.smk-r{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:4px 14px;align-items:baseline;border-top:1px solid var(--line);padding:9px 0;font-size:15px;line-height:1.55}.smk-r>b{color:var(--acc-t,var(--acc));font-size:14px;font-variant-numeric:tabular-nums}.smk-r p{margin:0;text-wrap:pretty}.smk-r small{color:var(--muted);margin-left:8px;white-space:nowrap}
.smk-b{all:unset;cursor:pointer;font-size:13px;color:var(--muted);text-decoration:underline;text-underline-offset:3px;white-space:nowrap}.smk-b:hover{color:var(--ink)}.smk-b:focus-visible{outline:2px solid var(--acc);outline-offset:2px}.smk form{display:flex;gap:8px;min-width:0}.smk form input{flex:1;min-width:0;padding:9px 12px;border:1px solid var(--line);border-radius:6px;background:var(--soft);color:var(--ink);font:inherit;font-size:14px}.smk form button{white-space:nowrap}
.smk-w{max-width:900px;margin:2px 0 12px}.smk-r form{grid-column:2/4}.smk-p{margin:14px 0 0;font-size:14px;color:var(--muted)}.smk-p b{color:var(--ink)}`;
    document.head.appendChild(e);
  }
  function inner(d) {
    const l = list(d), A = Y.mods.ai, ai = !!(A && A.can && A.can(d)), pt = ai && A.paperTitle ? A.paperTitle(d) : '', show = ST.all ? l : l.slice(0, 6);
    return '<h3>시즌 수첩<small>' + (ai ? '경기마다 한 줄씩 쌓이고, 신문과 비서와 팬 채팅이 읽어요' : '경기마다 한 줄씩 저절로 쌓여요') + '</small></h3>'
      + '<form class="smk-w" data-memf="own"><input maxlength="80" aria-label="오늘 한 줄" placeholder="오늘 한 줄을 적어 두세요"><button type="submit" class="ghost">적기</button></form>'
      + '<div class="smk-l">' + (show.map(x => { const id = x.k || 'o' + x.own; return '<div class="smk-r"><b>' + day(x.d) + '</b>' + (ST.edit === id ? '<form data-memf="' + esc(id) + '"><input maxlength="90" aria-label="고칠 내용" value="' + esc(x.t) + '"><button type="submit" class="ghost">저장</button></form>'
        : '<p>' + esc(x.t) + (x.k ? x.ed ? '<small>고침</small>' : '' : '<small>내가 적음</small>') + '</p><span>' + (x.ed ? '<button type="button" class="smk-b" data-mem="undo" data-k="' + esc(id) + '">되돌리기</button> &nbsp;' : '') + '<button type="button" class="smk-b" data-mem="edit" data-k="' + esc(id) + '">고치기</button></span>') + '</div>'; }).join('') || '<p class="empty">첫 경기를 치르면 첫 줄이 적혀요.</p>') + '</div>'
      + (l.length > show.length ? '<button type="button" class="smk-b" data-mem="all">이번 시즌 ' + l.length + '줄 모두 보기</button>' : '') + (pt ? '<p class="smk-p">이 수첩을 읽고 쓴 이번 호 칼럼: <b>' + esc(pt) + '</b></p>' : '');
  }
  function draw() { const d = Y.state.data, b = document.querySelector('[data-memo]'); if (d && b) b.innerHTML = inner(d); }
  function card(d) { if (!d.club) return ''; css(); if (!Y.mods.recq) Y.loadMod('recq', draw); return '<div class="card smk" data-memo>' + inner(d) + '</div>'; }
  document.addEventListener('submit', e => {
    const f = e.target, k = f.getAttribute && f.getAttribute('data-memf'), d = Y.state.data; if (!k || !d) return; e.preventDefault();
    const t = cut(f.querySelector('input').value, 90), s = load(d);
    if (k === 'own') { if (!t) return; s.own.push({ d: String(d.gameDate).slice(0, 10), s: d.season, t }); if (s.own.length > 200) s.own = s.own.slice(-200); }
    else if (k[0] === 'o' && s.own[+k.slice(1)]) { if (t) s.own[+k.slice(1)].t = t; else s.own.splice(+k.slice(1), 1); }   // an empty own line is taken out
    else if (t) s.ed[k] = t; else delete s.ed[k];
    ST.edit = ''; save(d, s); draw();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-memo] [data-mem]'), d = Y.state.data; if (!b || !d) return; const a = b.getAttribute('data-mem'), k = b.getAttribute('data-k');
    if (a === 'all') ST.all = true; else if (a === 'edit') ST.edit = k; else if (a === 'undo') { const s = load(d); delete s.ed[k]; save(d, s); }
    draw(); if (a === 'edit') { const i = document.querySelector('[data-memo] .smk-r input'); if (i) { i.focus(); i.select(); } }
  });
  Y.mods.memo = { card, list, lines };
})();
