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
      return '<div class="aq-box aq-memory"><b>' + group(a) + '</b><h3>' + E(Q.question(a)) + '</h3><p>' + E(stamp(a))
        + '</p><strong>' + E(Q.reply(a)) + '</strong></div>';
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
      const first = ranked.find(a => change(a) > 0 && a.ev?.length);
      const cards = few ? rows : highlights(ranked.filter(a => a !== first));
      const total = (caption, n) => '<div>' + caption + '<b>' + n + '</b></div>';
      const header = '<div class="aq-heading"><div><b>' + E([S.season, S.club].filter(Boolean).join(' ')) + '</b><h1>올해의 질문들</h1></div>'
        + '<div>' + total('물은 경기', rows.length) + total('답이 나온 경기', done.length) + total('미출전', rows.length - done.length) + '</div></div>';
      const list = (few ? '' : '<h2>기억에 남는 질문 셋</h2>') + '<div class="aq-list">' + cards.map(memory).join('') + '</div>';
      const content = rows.length ? (first ? lead(first) : '') + list + ribbon(rows) : '<p class="aq-empty">이 시즌에 답을 남긴 질문이 아직 없어요.</p>';
      return '<article class="aq-review' + (/^(clean|note|tile|rise)$/.test(look) ? ' aq-light' : '') + '">' + header + content + '</article>';
    }
    function run(v, look, kit, mode) {
      if (mode === 'shot') return;
      const root = v.querySelector('.aq-review'), rows = visible;
      visible = null;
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
 --aq-bg:#181714;--aq-box:#22201b;--aq-ink:#f2efe6;--aq-dim:#c9c3b4;--aq-gold:#efbb4e;--aq-ln:#403b32;--aq-pad:clamp(19px,1.5vw,30px);
 color:var(--aq-ink);background:var(--aq-bg);border-radius:14px;box-sizing:border-box;max-width:1340px;margin:14px auto 24px;padding:clamp(20px,2.2vw,42px);
 font:500 clamp(16px,.94vw,19px)/1.5 YgLatin,"Pretendard Variable","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.02em;word-break:keep-all;overflow-wrap:anywhere}
html:is([data-theme=light],[data-uiskin=claude-white],[data-uiskin=claude-note]) #view-review .aq-review,#view-review .aq-review.aq-light{
 --aq-bg:#f7f6f2;--aq-box:#fff;--aq-ink:#252119;--aq-dim:#635a4c;--aq-gold:#90600b;--aq-ln:#ddd8ce}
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
#view-review .aq-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:1em;margin:.9em 0 1em}
#view-review .aq-memory{padding:1.2em;display:flex;flex-direction:column;align-items:start}
#view-review .aq-memory>b,#view-review .aq-memory p,#view-review .aq-key span,#view-review .aq-months time{font-size:max(15px,.88em)}
#view-review .aq-memory p{margin:.65em 0 .3em}
#view-review .aq-memory strong{margin-top:auto;font-weight:650}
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
#view-review .aq-review .aq-empty{text-align:center;padding:4em 1em}
@media(max-width:850px){
 #view-review .aq-pair{grid-template-columns:1fr}
 #view-review .aq-pair>div+div{border-left:0;border-top:1px solid var(--aq-ln)}
 #view-review .aq-heading>div+div{gap:1em;text-align:left}
}
`;
})();
