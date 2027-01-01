/* Season review. Only display the answers stored by oneq. */
(function () {
  'use strict';
  const Y = window.YG;
  Y.mods.seasonask = function (H) {
    const { esc: E, state } = H, Q = Y.mods.oneq;
    const group = a => /^(share|shots)$/.test(a.kind) ? '내 결정' : /^(streak|late|best)$/.test(a.kind) ? '쌓이는 기록' : '다음 상대';
    const stamp = a => [+a.date.slice(5, 7) + '월 ' + +a.date.slice(8, 10) + '일', a.opp, a.comp].filter(Boolean).join(' · ');
    const absent = a => a.st === 'absent';
    const change = a => Number.isFinite(a.change) ? Math.abs(a.change) : 0;
    function answers(S) {
      const d = state.data || S;
      if (!S.season || !S.club || S.career && d.career && S.career !== d.career) return [];
      const until = [S.gameDate, d.gameDate].filter(Boolean).sort()[0];
      const source = S._rvArchived ? { ...S, career: S.career || d.career, gameDate: until } : d;
      return Q.history(source, S.season).filter(a => a && a.st !== 'missing' && a.st !== 'moved'
        && (!a.club || a.club === S.club) && (!a.season || a.season === S.season)
        && /^\d{4}-\d{2}-\d{2}$/.test(a.date) && (!until || a.date <= until));
    }
    // The season's own ending beside the matches the question was about: as many league or cup matches as the question used, none of them shared.
    function spread(a) {
      if (a.kind !== 'share' || !Y.mods.recq) return null;
      const d = state.data, me = Y.lastName(Y.cleanName(a.name));
      if (!d || d.club !== a.club) return null;
      const until = String(d.gameDate || '').slice(0, 10), all = Y.mods.recq.rows(d).filter(r => r.season === a.season && (!a.comp || r.comp === a.comp) && (!until || r.date <= until));
      const early = a.ev.slice(a.n).map(f => all.find(r => r.date === f.date)), end = all.filter(r => r.date > a.date).slice(-a.n);
      if (end.length < a.n || a.n < 5) return null;
      const side = L => {
        const men = new Map(); let n = 0;
        for (const r of L) {
          const g = r && r.ev && r.ev.filter(e => e.us); if (!g || g.some(e => !e.who && !e.og)) return null;
          g.forEach(e => { n++; if (e.og) return; const w = Y.lastName(Y.cleanName(e.who)); men.set(w, (men.get(w) || 0) + 1); });
        }
        return n ? { n, mine: men.get(me) || 0, men: [...men].sort((x, y) => y[1] - x[1] || (y[0] === me) - (x[0] === me)) } : null;
      };
      const x = side(early), y = side(end); return x && y ? { me, x, y } : null;
    }
    function people(s, me, title) {
      const shown = s.men.slice(0, 7), rest = s.men.slice(7).reduce((n, m) => n + m[1], 0);
      return '<div><div class="aq-side"><b>' + E(title) + '</b><b>' + s.n + '골 중 ' + s.mine + '골</b></div><ul class="aq-men">' + shown.map(([w, c]) => '<li' + (w === me ? ' class="aq-me"' : '') + '><span>' + E(w) + '</span><i>'
        + '<u></u>'.repeat(Math.min(c, 12)) + '</i><b>' + c + '</b></li>').join('') + (rest ? '<li><span>그 밖</span><i></i><b>' + rest + '</b></li>' : '') + '</ul></div>';
    }
    function season(a, s) {
      const y = s.y.men.length, x = s.x.men.length;
      return '<div class="aq-box aq-lead"><div><strong>올해의 질문</strong><h2>' + E(Q.question(a).replace(/^오늘은 /, '')) + '</h2><p>' + E('온 뒤 ' + a.n + '경기에는 ' + x + '명이, 시즌 마지막 ' + a.n + '경기에는 ' + y + '명이 넣었어요.') + '</p>'
        + '<div class="aq-summary">' + E(stamp(a) + ' · ' + Q.reply(a)) + '</div></div><div class="aq-pair">' + people(s.x, s.me, '온 뒤 ' + a.n + '경기') + people(s.y, s.me, '마지막 ' + a.n + '경기') + '</div></div>';
    }
    function lead(a) {
      const decision = a.kind === 'share' ? '영입' : a.kind === 'shots' ? '포메이션 변경' : '';
      function half(after) {
        const label = (decision || '경기') + (after ? ' 뒤' : ' 전') + (decision ? ' ' + a.n + '경기' : '');
        let fact;
        if (a.kind === 'shots') fact = '경기당 슈팅 ' + (after ? a.after : a.before) + '회';
        else if (a.kind === 'share') {
          const goals = a.ev.slice(after ? a.n : 0, after ? 2 * a.n : a.n).reduce((n, f) => n + f.gf, 0);
          fact = '팀 ' + goals + '골 · 득점한 선수 ' + a.people[+after] + '명';
        } else fact = after ? Q.reply(a) : Q.reason(a);
        return '<div><b>' + E(label) + '</b><p>' + E(fact) + '</p>' + Q.graph(a, after ? 'after' : 'before') + '</div>';
      }
      const result = decision ? '<div class="aq-summary">' + E(Q.reply(a)) + '</div>' : '';
      return '<div class="aq-box aq-lead"><div><strong>올해의 질문</strong><h2>' + E(Q.question(a)) + '</h2><p>' + E(stamp(a)) + '</p>' + result + '</div>'
        + '<div class="aq-pair">' + half(false) + half(true) + '</div></div>';
    }
    function memory(a) {
      const t = absent(a) ? null : turn(a);
      return '<div class="aq-box aq-memory"><b>' + group(a) + '</b><h3>' + E(Q.question(a)) + '</h3><p>' + E(stamp(a)) + '</p>'
        + (t ? '<div class="aq-turn"><small>' + E(t[0]) + '</small><span>' + E(t[1]) + '</span><i aria-label="에서"></i><b>' + E(t[2]) + '</b></div>' : '<strong>' + E(Q.reply(a)) + '</strong>') + '</div>';
    }
    // Two figures say it faster than a sentence. A kind without a before and an after keeps its sentence.
    function turn(a) {
      const ev = a.ev || [], t = a.today;
      if (!t || !ev.length) return null;
      if (a.kind === 'shots') {
        const L = ev.slice(a.n).concat(t).map(x => x.shots);
        return a.before != null && L.length && L.every(Number.isFinite) ? ['경기당 슈팅', a.before + '개', +(L.reduce((x, y) => x + y, 0) / L.length).toFixed(1) + '개'] : null;
      }
      if (a.kind === 'streak') return a.was ? ['리그 연속 골', a.was + '경기', a.g ? a.n + '경기' : '마감'] : null;
      if (a.kind === 'best') return ['시즌 골', a.n + '골', a.n + a.g + '골'];
      if (a.kind === 'first') {
        const lost = ev.filter(x => x.gf < x.ga).length, drew = ev.length - lost;
        return ['지난 맞대결 ' + ev.length + '경기', [drew && drew + '무', lost && lost + '패'].filter(Boolean).join(' '), { win: '첫 승', draw: '무승부', loss: '또 패배' }[a.st]];
      }
      const was = ev.at(-1).g;
      return a.kind === 'mark' && was ? [Y.lastName(Y.cleanName(a.name)) + '의 골', '지난번 ' + was + '골', a.g ? '이번 ' + a.g + '골' : '무득점'] : null;
    }
    function highlights(ranked) {
      // Prefer one from each group, then other kinds, before repeating a kind.
      const chosen = new Set();
      for (const beat of ['내 결정', '쌓이는 기록', '다음 상대']) {
        const a = ranked.find(r => group(r) === beat);
        if (a) chosen.add(a);
      }
      for (const a of ranked) if (chosen.size < 3 && ![...chosen].some(b => a.kind === b.kind)) chosen.add(a);
      for (const a of ranked) if (chosen.size < 3) chosen.add(a);
      return [...chosen];
    }
    function ribbon(rows) {
      const months = new Map(), shot = state.rvShot;
      rows.forEach((a, i) => {
        const m = a.date.slice(0, 7), cls = 'aq-dot' + (absent(a) ? ' aq-out' : '');
        if (!months.has(m)) months.set(m, []);
        const label = E(stamp(a) + (absent(a) ? ' · 미출전' : '') + ' · ' + Q.question(a));
        months.get(m).push(shot ? '<i class="' + cls + '"></i>'
          : '<button type="button" class="' + cls + '" data-ask-day="' + i + '" aria-pressed="false" aria-label="' + label + '" title="' + label + '"></button>');
      });
      const help = shot ? '' : '<span>동그라미를 누르면 그날의 질문과 답이 열려요.</span>';
      return '<div class="aq-box aq-strip"><div class="aq-key"><h2>달마다 물은 질문</h2>' + help
        + '<span><i class="aq-dot"></i> 답 있음</span><span><i class="aq-dot aq-out"></i> 미출전</span></div>'
        + '<div class="aq-months">' + [...months].map(([m, dots]) => '<div><time datetime="' + E(m) + '">' + +m.slice(5) + '월</time>'
          + '<div>' + dots.join('') + '</div></div>').join('') + '</div>' + (shot ? '' : '<div class="aq-day" aria-live="polite" aria-atomic="true"></div>') + '</div>';
    }
    let visible;
    function page(S, look) {
      const rows = answers(S), done = rows.filter(a => !absent(a)), few = done.length < 5;
      if (!state.rvShot) visible = rows;
      const ranked = few ? [] : done.slice().sort((a, b) => change(b) - change(a));
      // A signing whose share of the goals can be followed to the last match opens the page. Otherwise the largest change.
      let first, told = null;
      for (const a of ranked) if ((told = spread(a))) { first = a; break; }
      first = first || ranked.find(a => change(a) > 0 && a.ev?.length);
      const cards = few ? rows : highlights(ranked.filter(a => a !== first));
      const total = (caption, n) => '<div>' + caption + '<b>' + n + '</b></div>';
      const header = '<div class="aq-heading"><div><b>' + E([S.season, S.club].filter(Boolean).join(' ')) + '</b><h1>올해의 질문들</h1></div>'
        + '<div>' + total('물은 경기', rows.length) + total('답이 나온 경기', done.length) + total('미출전', rows.length - done.length) + '</div></div>';
      const list = (few ? '' : '<h2>기억에 남는 질문 셋</h2>') + '<div class="aq-list">' + cards.map(memory).join('') + '</div>';
      const content = rows.length ? (first ? told ? season(first, told) : lead(first) : '') + list + ribbon(rows) : '<p class="aq-empty"><b>답이 나온 질문이 아직 없어요</b>'
        + (S._rvArchived ? '이 시즌에는 남은 질문이 없어요.' : '경기 전 홈에 나오는 질문이 경기 뒤 답과 함께 여기에 모여요.') + '</p>';
      return '<article class="aq-review' + (/^(clean|note|tile|rise)$/.test(look) ? ' aq-light' : '') + '">' + header + content + '</article>';
    }
    function run(v, look, kit, mode) {
      if (mode === 'shot') return;
      const root = v.querySelector('.aq-review'), rows = visible;
      visible = null;
      if (root && !state.rvShot && v.id === 'view-review' && state.mode === 'report' && state.rvPage === 'ask') Y.way9?.('ask','visit');
      if (!root || !rows?.length) return;
      const day = root.querySelector('.aq-day');
      root.onclick = ev => {
        const b = ev.target.closest('button[data-ask-day]'), a = b && rows[+b.dataset.askDay];
        if (!a) return;
        const open = b.getAttribute('aria-pressed') !== 'true';
        root.querySelector('[data-ask-day][aria-pressed=true]')?.setAttribute('aria-pressed', 'false');
        if (open) b.setAttribute('aria-pressed', 'true');
        day.innerHTML = open ? '<b>' + E(stamp(a)) + '</b><h3>' + E(Q.question(a)) + '</h3><p>' + E(Q.reply(a)) + '</p>' : '';
      };
    }
    return { page, run, css: H.sum.css('aq-any') + Q.graphCss + CSS };
  };

  const CSS = `
body.da-open.aq-any,body.aq-any :is(.ss-nav,.ss-end).ss-now{--y-bg:var(--bg,#181714);--y-ink:var(--ink,#f1efe6);--y-sub:var(--muted,#c7bfb2);--y-card:var(--panel,#23201c);--y-ln:var(--line,#423b31);--y-tint:var(--soft,#342e21);--y-ac:var(--acc,#efb947);--y-link:var(--ink,#f1efe6);--y-on:var(--bg,#211e16);--y-rad:7px}
#view-review .aq-review{
 --aq-bg:var(--y-card,#181714);--aq-box:var(--y-tint,#22201b);--aq-ink:var(--y-ink,#f2efe6);--aq-dim:var(--y-sub,#c9c3b4);--aq-gold:var(--y-link,#efbb4e);--aq-ln:var(--y-ln,#403b32);--aq-pad:clamp(19px,1.5vw,30px);
 color:var(--aq-ink);background:var(--aq-bg);border-radius:14px;box-sizing:border-box;max-width:1340px;margin:14px auto 24px;padding:clamp(20px,2.2vw,42px);
 font:500 clamp(16px,.94vw,19px)/1.5 YgLatin,"Pretendard Variable","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere}
html:is([data-theme=light],[data-uiskin=claude-white],[data-uiskin=claude-note]) #view-review .aq-review,#view-review .aq-review.aq-light{
 --aq-bg:var(--y-card,#f7f6f2);--aq-box:var(--y-tint,#fff);--aq-ink:var(--y-ink,#252119);--aq-dim:var(--y-sub,#635a4c);--aq-gold:var(--y-link,#90600b);--aq-ln:var(--y-ln,#ddd8ce)}
#view-review .aq-review *{box-sizing:border-box;min-width:0}
#view-review .aq-review :is(h1,h2,h3,p){margin:0;padding:0;line-height:1.4;font-size:inherit;color:inherit;border:0;white-space:normal;overflow-wrap:anywhere}
#view-review .aq-review h1{font-size:2.3em;line-height:1.22;letter-spacing:-.055em;font-weight:850}
#view-review .aq-review h2{font-size:1.25em;font-weight:780}
#view-review .aq-review h3{font-size:1.1em;letter-spacing:-.03em;font-weight:750;margin:.45em 0}
#view-review .aq-review p{color:var(--aq-dim)}
#view-review .aq-heading,#view-review .aq-heading>div+div,#view-review .aq-key{display:flex;flex-wrap:wrap;align-items:end;gap:1em 2em}
#view-review .aq-heading{justify-content:space-between;margin-bottom:1.3em}
#view-review .aq-heading>div+div{text-align:right;color:var(--aq-dim);font-size:max(15px,.88em)}
#view-review .aq-heading>div+div b{display:block;color:var(--aq-ink);font-size:1.85em;line-height:1.25;font-weight:830}
#view-review .aq-heading>div>b,#view-review .aq-memory>b,#view-review .aq-pair>div>b,#view-review .aq-day>b{color:var(--aq-gold);font-weight:750}
#view-review .aq-box{background:var(--aq-box);border:1px solid var(--aq-ln);border-radius:10px}
#view-review .aq-lead{border-top:2px solid var(--aq-gold);margin-bottom:1.6em}
#view-review .aq-lead>div:first-child,#view-review .aq-pair>div,#view-review .aq-strip{padding:1.15em var(--aq-pad)}
#view-review .aq-lead>div>strong{display:inline-block;border-radius:4px;background:#efbb4e;color:#211d15;font-size:max(15px,.85em);padding:.2em .7em}
#view-review .aq-lead h2{font-size:1.75em;font-weight:820;letter-spacing:-.045em;margin:.34em 0 .1em}
#view-review .aq-summary{margin-top:.5em;font-weight:670}
#view-review .aq-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--aq-ln)}
#view-review .aq-pair>div{display:flex;flex-direction:column;gap:.65em;--ink:var(--aq-ink);--muted:var(--aq-dim);--line:var(--aq-ln);--panel:var(--aq-box);--soft:var(--aq-bg)}
#view-review .aq-pair>div+div{border-left:1px solid var(--aq-ln)}
#view-review .aq-pair p{font-weight:650;flex:1;color:var(--aq-ink);font-size:1.08em}
#view-review .aq-side{display:flex;justify-content:space-between;gap:1em;font-size:1.12em}
#view-review .aq-side b:last-child,#view-review .aq-men .aq-me span{color:var(--aq-gold)}
#view-review .aq-men{list-style:none;margin:0;padding:0;display:grid;gap:.45em}
#view-review .aq-men li{display:grid;grid-template-columns:minmax(5.6em,30%) auto 1fr;gap:.7em;align-items:center}
#view-review .aq-men i{display:flex;gap:5px}
#view-review .aq-men u{width:1.15em;aspect-ratio:1;border-radius:50%;background:#a9b9ce;text-decoration:none}
html:is([data-theme=light],[data-uiskin=claude-white],[data-uiskin=claude-note]) #view-review .aq-men u,#view-review .aq-light .aq-men u{background:#7489a5}
#view-review .aq-men .aq-me u{background:#efbb4e}
html:is([data-theme=light],[data-uiskin=claude-white],[data-uiskin=claude-note]) #view-review .aq-men .aq-me u,#view-review .aq-light .aq-men .aq-me u{background:#e0a01c}
#view-review .aq-men .aq-me{font-weight:750}
#view-review .aq-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:1em;margin:.9em 0 1em}
#view-review .aq-memory{padding:1.2em;display:flex;flex-direction:column;align-items:start}
#view-review .aq-memory>b,#view-review .aq-memory p,#view-review .aq-key span,#view-review .aq-months time{font-size:max(15px,.88em)}
#view-review .aq-memory p{margin:.65em 0 .3em}
#view-review .aq-memory strong{margin-top:auto;font-weight:650}
#view-review .aq-turn{margin-top:auto;display:flex;flex-wrap:wrap;align-items:center;gap:.1em .7em;font-size:1.4em;font-weight:750;line-height:1.4}
#view-review .aq-turn small{flex:0 0 100%;font-size:max(15px,.62em);font-weight:500;color:var(--aq-dim)}
#view-review .aq-turn span{color:var(--aq-dim)}
#view-review .aq-turn i{width:1.4em;height:2px;background:var(--aq-gold);position:relative}
#view-review .aq-turn i::after{content:"";position:absolute;right:0;top:-3px;width:7px;height:7px;border:solid var(--aq-gold);border-width:2px 2px 0 0;transform:rotate(45deg)}
#view-review .aq-key{gap:.45em .9em;align-items:center;color:var(--aq-dim)}
#view-review .aq-key h2{margin-right:auto;color:var(--aq-ink);font-size:1.12em}
#view-review .aq-key span{display:inline-flex;gap:.35em;align-items:center}
#view-review .aq-months{display:flex;flex-wrap:wrap;row-gap:1em;margin-top:1em}
#view-review .aq-months>div{border-left:1px solid var(--aq-ln);padding-inline:.55em;flex:1 0 5em}
#view-review .aq-months>div>div{display:flex;flex-wrap:wrap;margin-top:.4em;gap:1px}
#view-review .aq-strip .aq-dot{background:none;border:0;box-shadow:none;display:inline-grid;place-items:center;min-height:0;padding:0;margin:0;flex:none;width:24px;height:24px;border-radius:50%}
#view-review .aq-strip .aq-dot::before{content:"";display:block;box-sizing:border-box;width:17px;height:17px;background:var(--aq-gold);border-radius:50%}
#view-review .aq-strip .aq-out::before{border:2px solid var(--aq-dim);background:none}
#view-review .aq-key .aq-dot,#view-review .aq-key .aq-dot::before{width:12px;height:12px}
#view-review .aq-strip button.aq-dot{cursor:pointer}
#view-review .aq-strip button.aq-dot:is(:hover,:focus-visible,[aria-pressed=true]){outline:2px solid var(--aq-ink);outline-offset:-1px}
#view-review .aq-day:not(:empty){margin-top:1.1em;padding-top:1em;border-top:1px solid var(--aq-ln)}
#view-review .aq-review .aq-empty b{display:block;margin-bottom:.4em;font-size:1.6em;color:var(--aq-ink)}
#view-review .aq-review .aq-empty{text-align:center;padding:4em 1em}
@media(max-width:850px){
 #view-review .aq-pair{grid-template-columns:1fr}
 #view-review .aq-pair>div+div{border-left:0;border-top:1px solid var(--aq-ln)}
 #view-review .aq-heading>div+div{gap:1em;text-align:left}
}
`;
})();
