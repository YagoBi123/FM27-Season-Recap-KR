/* one-q-v1 (director plan 5, "한 경기의 질문과 답"): one question under 홈's next match, one answer after it, with the matches it rests on.
   The first and only question: a player who scored in three league matches running goes for the next one.
   Nothing is guessed: a match he sat out is not a failure, a match 야고비 has no record of gives no answer, a replayed match re-answers.
   Reads what is already stored (per-match ledger + match reports through mod-recq); no request, no timer. Keeps one small key per career:
   the open question, the last answer, the last 20 answers and whether the person opened their matches again. Never talks to FM. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.oneq) return;
  const NEED = 3;
  const day = x => String(x || '').slice(0, 10), fin = x => x != null && x !== '' && isFinite(+x) ? +x : null;
  const key = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  const clean = n => { try { return Y.cleanName(n); } catch (e) { return n; } }, last = n => { try { return Y.lastName(n); } catch (e) { return String(n || '').trim().split(' ').pop(); } };
  const friendly = c => { try { return !!Y.isFriendlyComp(c); } catch (e) { return /친선|friendl/i.test(String(c || '')); } };
  const isLg = (d, x) => !friendly(x.comp) && (x.league != null ? !!x.league : !!d.division && x.comp === d.division);

  // One man's season in the league, oldest first. st: goal | blank | absent (he did not play) | unknown (no line of that match is kept).
  function facts(d, p, rows, games) {
    const me = key(p.name), me2 = key(clean(p.name)), pid = p.id != null ? String(p.id) : '', sea = d.season || '', led = {}, seen = {}, out = [];
    const mine = x => x.id != null && pid ? String(x.id) === pid : key(x.n) === me || key(x.n) === me2;
    (games || []).forEach(g => { if (g && g.date && !led[day(g.date)]) led[day(g.date)] = g; });
    (rows || []).forEach(x => {
      if (!x || !x.date || seen[x.date] || sea && x.season && x.season !== sea || !isLg(d, x) || x.gf == null) return;
      seen[x.date] = 1;
      const g = led[x.date], usable = g && !g.multi && (g.ps || []).length, f = { date: x.date, id: x.id || '', opp: x.opp || '', home: x.home, gf: x.gf, ga: x.ga, g: 0, sub: null, fix: !!(g && g.replay) };
      const men = x.men || [], hit = men.filter(m => key(m.n) === me || key(m.n) === me2);
      const part = hit.length ? hit : men.filter(m => key(last(m.n)) === key(last(p.name)) && key(m.n).slice(0, 1) === me.slice(0, 1));
      const man = part.length === 1 ? part[0] : null, played = man && (man.min == null ? fin(man.m && man.m.rating) != null : man.min > 0);
      if (usable) { const l = g.ps.filter(mine)[0]; if (l) { f.g = fin(l.g) || 0; f.st = f.g ? 'goal' : 'blank'; } else f.st = 'absent'; }
      else if (men.length) { if (played) { f.g = fin(man.m && man.m.goals) || 0; f.st = f.g ? 'goal' : 'blank'; } else f.st = 'absent'; }
      else f.st = 'unknown';
      if (man && played) f.sub = !!man.sub;
      out.push(f);
    });
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }
  // Scoring matches in a row up to `upto` (a date, or all): a match he sat out is passed over, an unknown match ends the count.
  function streak(F, upto) {
    const ev = [];
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; if (upto && f.date > upto) continue; if (f.st === 'absent') continue; if (f.st !== 'goal') break; ev.unshift(f); }
    return ev;
  }
  const nextLg = d => { const nx = (d.next || [])[0]; return nx && nx.date && nx.opp && !friendly(nx.comp) && (nx.league != null ? !!nx.league : !!d.division && nx.comp === d.division) ? nx : null; };
  const lite = f => ({ date: f.date, id: f.id, opp: f.opp, home: f.home, gf: f.gf, ga: f.ga, g: f.g, sub: f.sub });
  function pick(d, rows, games) {
    const nx = nextLg(d); if (!nx) return null;
    let best = null;
    (d.squad || []).forEach(p => {
      if (!p || !p.name || !(+p.goals >= NEED) || p.injured || p.suspended || p.banned) return;
      const F = facts(d, p, rows, games), ev = streak(F); if (ev.length < NEED) return;
      const lg = F.reduce((a, f) => a + (f.g || 0), 0);
      if (!best || ev.length > best.n || ev.length === best.n && lg > best.lg) best = { pid: p.id != null ? String(p.id) : '', name: p.name, n: ev.length, lg: lg, date: day(nx.date), opp: nx.opp, home: nx.home !== false, ev: ev.slice(-6).map(lite) };
    });
    return best;
  }
  // The answer to a question once its match is on record. null = not yet.
  function answer(d, q, rows, games) {
    const p = (d.squad || []).filter(x => x && (q.pid && x.id != null ? String(x.id) === q.pid : key(x.name) === key(q.name)))[0] || { name: q.name, id: q.pid || null };
    const F = facts(d, p, rows, games), f = F.filter(x => x.date === q.date)[0], gd = day(d.gameDate), base = { name: q.name, pid: q.pid, date: q.date, opp: q.opp, home: q.home, was: q.n, qev: q.ev };
    if (f) {
      if (f.st === 'unknown') return gd && gd > q.date ? Object.assign(base, { st: 'missing', n: q.n, ev: q.ev }) : null;   // the lines of a match just played can arrive a read later
      if (f.st === 'absent') return Object.assign(base, { st: 'absent', n: q.n, ev: q.ev });
      const ev = f.st === 'goal' ? streak(F, q.date) : q.ev;
      return Object.assign(base, { st: f.st === 'goal' ? 'on' : 'end', n: f.st === 'goal' ? ev.length : q.n, g: f.g, fix: f.fix, ev: ev.slice(-6).map(lite), id: f.id, gf: f.gf, ga: f.ga });
    }
    const nx = (d.next || [])[0], same = nx && day(nx.date) === q.date && key(nx.opp) === key(q.opp);
    if (same) return null;
    const later = (d.next || []).some(x => x && key(x.opp) === key(q.opp) && day(x.date) > q.date);
    if (later || gd && gd < q.date) return Object.assign(base, { st: 'moved', n: q.n, ev: q.ev });
    if (gd && gd === q.date) return null;   // the day itself: played and not filed yet, or still to come
    if (gd && gd > q.date) return Object.assign(base, { st: 'missing', n: q.n, ev: q.ev });
    return null;
  }
  // One step of the little state: s = { q, a, log }. Returns true when s changed.
  function step(d, s, rows, games) {
    let ch = false; const gd = day(d.gameDate);
    if (s.a && s.a.st !== 'moved' && s.a.qev) {   // a replayed match answers again, and lines that came late fill an answer that had none
      const re = answer(d, { pid: s.a.pid, name: s.a.name, date: s.a.date, opp: s.a.opp, home: s.a.home, n: s.a.was, ev: s.a.qev }, rows, games);
      if (re && re.st !== 'moved' && (re.st !== s.a.st || re.g !== s.a.g)) { re.fix = re.fix || s.a.st === 'on' || s.a.st === 'end'; re.shown = s.a.shown; s.a = re; if (s.log && s.log[0] && s.log[0].date === re.date) s.log[0] = Object.assign({}, re, { opened: s.log[0].opened }); ch = true; }
    }
    if (s.q) {
      const a = answer(d, s.q, rows, games);
      if (a) { s.a = a; s.q = null; if (a.st !== 'moved') s.log = [Object.assign({}, a)].concat(s.log || []).slice(0, 20); ch = true; }
    }
    if (!s.q) {
      const seenA = s.a && s.a.shown && gd > s.a.shown, hold = s.a && s.a.st !== 'moved' && !seenA;   // the answer keeps the place until it was on screen and the game day moved on
      if (!hold) { const q = pick(d, rows, games); if (q && !(s.a && s.a.date === q.date && s.a.st !== 'moved')) { s.q = q; ch = true; } }
    }
    if (s.a && !s.q) {   // an answer leaves once a later match of ours is on record or was shown and nothing follows
      const newer = (rows || []).some(x => x && x.date > s.a.date && x.gf != null);
      if (newer && s.a.shown && gd > s.a.shown) { s.a = null; ch = true; }
    }
    return ch;
  }
  const KEY = d => Y.careerKey(d, 'oneq');
  function css() {
    if (document.getElementById('oqCss')) return; const e = document.createElement('style'); e.id = 'oqCss';
    e.textContent = '.oq{display:block;max-width:760px;margin:0 0 12px;padding:12px 16px}#view-now .ha-top>.oq{grid-column:1/-1;max-width:none;margin:0;display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:28px;align-items:center}#view-now .ha-top>.oq>:is(small,h3,p){grid-column:1}#view-now .ha-top>.oq>.oq-n{grid-column:2;grid-row:1/span 3;margin:0}#view-now .ha-top>.oq>details{grid-column:1/-1}@media (max-width:2420px){#view-now .ha-top:has(>.oq)>.oq{order:1}#view-now .ha-top:has(>.oq)>:is(.ha-ks,.ha-fx){order:2}}.oq h3{border:0;padding:0}.oq>small{display:block;color:var(--muted);font-size:12px;font-weight:700}.oq h3{margin:2px 0 4px;font-size:18px;line-height:1.3}.oq h3.on{color:var(--good,#4caf7a)}.oq h3.end{color:var(--bad,#e0705f)}.oq p{margin:0;color:var(--muted);font-size:13px;line-height:1.5}'
      + '.oq-n{display:flex;flex-wrap:wrap;gap:6px 26px;margin-top:8px}.oq-n span{display:block;color:var(--muted);font-size:12px}.oq-n b{font-size:22px}.oq-n i{margin-left:2px;font-style:normal;font-size:12px;color:var(--muted)}'
      + '.oq details{margin-top:8px}.oq summary{cursor:pointer;font-size:13px;font-weight:600;color:var(--acc-t,var(--acc))}.oq-r{all:unset;box-sizing:border-box;display:grid;grid-template-columns:44px minmax(0,1fr) auto auto;gap:8px;align-items:center;width:100%;padding:5px 2px;border-top:1px solid var(--line);font-size:13px}.oq-r[data-mcsel]{cursor:pointer}.oq-r[data-mcsel]:hover{background:var(--soft)}'
      + '.oq-r span,.oq-r em{color:var(--muted);font-style:normal}.oq-r b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.oq-r.now :is(b,strong){color:var(--acc-t,var(--acc))}.oq-c{display:inline-block;margin-left:8px;padding:0 5px;border-radius:4px;background:var(--soft);font-size:12px;font-weight:400;color:var(--warn,#b7791f);vertical-align:middle}';
    document.head.appendChild(e);
  }
  function evRows(ev, nowDate) {
    const E = Y.esc;
    return (ev || []).map(f => '<' + (f.id ? 'button type="button" data-mcsel="' + E(f.id) + '" title="이 경기 분석 열기"' : 'div') + ' class="oq-r' + (f.date === nowDate ? ' now' : '') + '"><span>' + E(f.date.slice(5).replace('-', '.')) + '</span><b>'
      + (f.home === true ? '홈 ' : f.home === false ? '원정 ' : '') + E(f.opp) + (f.gf != null && f.ga != null ? ' ' + f.gf + '-' + f.ga : '') + '</b><em>' + (f.sub === true ? '교체' : f.sub === false ? '선발' : '') + '</em><strong>' + f.g + '골</strong></' + (f.id ? 'button' : 'div') + '>').join('');
  }
  function qHtml(q) {
    const E = Y.esc, lastN = q.ev.slice(-q.n).reduce((a, f) => a + f.g, 0), shown = Math.min(q.n, q.ev.length);
    return '<div class="card oq" data-oq="q"><small>이번 경기의 질문 · ' + (q.home ? '홈 ' : '원정 ') + E(q.opp) + '</small><h3>' + E(last(q.name)) + ', 리그 ' + (q.n + 1) + '경기 연속 골에 도전</h3><p>지난 리그 ' + q.n + '경기에서 모두 골을 넣었어요.</p>'
      + '<div class="oq-n"><div><span>이번 시즌 리그 (야고비 기록)</span><b>' + q.lg + '</b><i>골</i></div><div><span>최근 리그 ' + q.n + '경기</span><b>' + lastN + '</b><i>골</i></div></div>'
      + '<details><summary>근거 ' + shown + '경기 보기</summary>' + evRows(q.ev.slice(-q.n)) + '</details></div>';
  }
  function aHtml(a) {
    const E = Y.esc, who = E(last(a.name)), vs = E(a.opp) + '전', fix = a.fix ? '<i class="oq-c" title="다시 치러 결과가 바뀐 경기예요">정정</i>' : '';
    const T = {
      on: ['on', vs + ' ' + a.g + '골 · ' + a.n + '경기 연속 득점', who + '의 리그 연속 골이 이어졌어요.'],
      end: ['end', vs + ' 무득점 · ' + a.n + '경기에서 마감', who + '의 리그 연속 골은 ' + a.n + '경기에서 멈췄어요.'],
      absent: ['', vs + ' 결장 · 기록은 그대로 ' + a.n + '경기', '뛰지 않은 경기는 실패로 치지 않아요. 다음 리그 경기에 같은 질문이 다시 나와요.'],
      moved: ['', '경기가 미뤄졌어요 · 질문은 다음 경기로', vs + ' 일정이 바뀌어 답을 내지 않았어요.'],
      missing: ['', '기록 부족 · 답 유보', vs + ' 기록이 야고비에 없어요. 맞혔다고도 틀렸다고도 하지 않아요.']
    }[a.st]; if (!T) return '';
    const rows = evRows(a.ev, a.st === 'on' ? a.date : '');
    return '<div class="card oq" data-oq="a"><small>지난 질문의 답 · ' + who + ' 연속 골</small><h3 class="' + T[0] + '">' + T[1] + fix + '</h3><p>' + T[2] + '</p>'
      + (rows ? '<details data-oqopen><summary>근거 ' + a.ev.length + '경기 보기</summary>' + rows + '</details>' : '') + '</div>';
  }
  // 홈: the card under the next match, or nothing at all.
  function card(d) {
    if (!d || !d.club || !Y.mods.recq) return '';
    let s = Y.loadJson(KEY(d), null) || {}, ch = false;
    try { ch = step(d, s, Y.mods.recq.rows(d), (Y.perfAll(d) || {}).games || []); } catch (e) { return ''; }
    const gd = day(d.gameDate), showA = s.a && !s.q;
    if (showA && !s.a.shown && gd) { s.a.shown = gd; ch = true; }
    if (ch) Y.saveJson(KEY(d), s);
    if (!s.q && !s.a) return '';
    css(); return s.q ? qHtml(s.q) : aHtml(s.a);
  }
  // "다음 경기 뒤 스스로 다시 열었는지": opening an answer's matches is noted once on that answer.
  document.addEventListener('toggle', e => {
    const t = e.target; if (!t || !t.matches || !t.matches('details[data-oqopen]') || !t.open) return;
    try { const d = Y.state && Y.state.data || null, dd = d || (window.YG.liveData && window.YG.liveData()); if (!dd) return; const s = Y.loadJson(KEY(dd), null); if (s && s.log && s.log[0] && !s.log[0].opened) { s.log[0].opened = 1; Y.saveJson(KEY(dd), s); } } catch (er) { }
  }, true);
  Y.mods.oneq = { facts, streak, pick, answer, step, card, qHtml, aHtml };
})();
