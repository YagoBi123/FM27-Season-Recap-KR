/* season-turn-v1 (jacob 12-28 "여섯 가지 전부"): two pictures a finished season has beside its chapters, in the same frame as the others (mod-seasonscene.js).
   table → 시즌을 바꾼 세 경기: the three matches (mod-seasondeep.js turns) and the final table had they ended the other way (mod-seasonsum.js flip).
   club → 올해의 한마디: what fans said in the chat, up to three lines a match, kept by mod-fanchat.js; pressing a line makes it the line of the year.
   The chapter itself stays as it is; these open from the two buttons above it. No chances or odds here. */
(function () {
  'use strict';
  window.YG.mods.seasonturn = function (H, scene) {
    const K = H.sum, { E, ok, em, jo, num, mon, wdl } = K, state = H.state, { logo, club, head } = scene;
    const TAB = { table: ['순위와 대회', '시즌을 바꾼 세 경기'], club: ['팬과 구단', '올해의 한마디'] }, act = state.turn = state.turn || {};
    const same = (a, b) => K.cleanName(a || '') === K.cleanName(b || ''), round = (c, g) => g.rd === c.R.length ? '마지막 라운드' : g.rd + '라운드', where = g => g.h == null ? '' : g.h ? ' 홈' : ' 원정';

    // ── read once per season
    let kept = null;
    function read(S) {
      if (kept && kept.S === S) return kept; const c = K.read(S, 'table', null, 0); kept = { S, c, D: H.deeper.dig(c), three: null, L: null };
      if (c.done && c.R.length > 9 && c.R[0].o) { const Q = H.deeper.turns(c, kept.D).map(q => ({ g: q.g, s: q.s, why: H.deeper.told(q), if: q.if })); if (Q.length === 3 && Q.every(q => q.if)) kept.three = Q; }
      return kept;
    }
    // the season's kept lines, best first: a match the season turned on, a big score, a late moment
    const KEY = S => [S.season || '', S.club || ''].join('|'), store = S => H.fun.load(S, 'fanlines');
    const at = (o, L) => o.d + '|' + o.o + '|' + L[1];
    function lines(S) {
      const F = store(S), Q = read(S), T = (F.list || []).filter(o => o && o.sea === (S.season || '') && o.c === (S.club || '') && Array.isArray(o.L) && o.L.length);
      const all = []; T.forEach(o => { const w = Math.abs(o.gf - o.ga) * 5 + (o.gf + o.ga) * 2 + (Q.three || []).some(q => q.g.d === o.d) * 30 + (o.gf > o.ga) * 6; o.L.forEach((l, i) => { if (Array.isArray(l) && l[1]) all.push({ o, n: String(l[0] || '팬'), x: String(l[1]), m: +l[2] || 0, sit: l[3] || '', key: at(o, l), w: w - i * 9 + (l[2] > 79 && /goal|late|conc/.test(l[3]) ? 14 : 0) }); }); });
      all.sort((a, b) => b.w - a.w); const out = [], more = []; all.forEach(q => (out.length < 7 && !out.some(p => p.o === q.o || p.x === q.x) ? out : more).push(q));
      while (out.length < 7 && more.length) { const q = more.shift(); if (!out.some(p => p.x === q.x)) out.push(q); }
      const p = (F.pick || {})[KEY(S)], hit = p && all.find(q => q.key === p); if (hit && !out.includes(hit)) out[out.length - 1] = hit;
      return { L: out, on: hit || out[0], n: all.length };
    }
    const when = q => /^(goal|late|cupWin)$/.test(q.sit) ? q.m ? q.m + '분 골 직후' : '골 직후' : q.sit === 'conc' ? q.m ? q.m + '분 실점 직후' : '실점 직후' : /^red/.test(q.sit) ? q.m + '분 퇴장 직후' : '경기가 끝나고';
    const day = d => mon(d) + '월 ' + +String(d).slice(8, 10) + '일';

    const can = (S, page) => { try { return page === 'table' ? !!read(S).three : page === 'club' ? lines(S).L.length > 2 : false; } catch (e) { console.warn('[turn]', e); return false; } };
    const strip = (page, on, look) => '<div class="scn scn-tabs l-' + look + '"><div class="scn-tb" role="group" aria-label="보기 고르기">' + TAB[page].map((t, i) => '<button type="button" data-tn="' + i + '" aria-pressed="' + (i === +on) + '">' + t + '</button>').join('') + '</div></div>';

    const DRAW = {
      table(S) {
        const { c, three: Q } = read(S), us = c.us, one = Q.find(q => q.g.i === act.g), L = one ? [one.g] : Q.map(q => q.g), F = one ? one.if : K.flip(c, L), p = us.pos, q = F.q, n = c.T.length, lost = L.every(g => g.r !== 'L');
        const vs = g => g.r === 'L' ? jo(g.o, '을', '를') + ' 이겼다면' : g.o + '에 졌다면', name = one ? vs(one.g) : lost ? '세 경기를 모두 졌다면' : L.every(g => g.r === 'L') ? '세 경기를 모두 이겼다면' : '세 경기가 모두 반대로 끝났다면';
        const cards = '<div class="scn-3">' + Q.map(x => '<button type="button" data-tn-g="' + x.g.i + '" aria-pressed="' + (x === one) + '"><span class="a">' + logo(c, club(c, x.g.o)) + '<b>' + E(x.g.o) + '</b><small>' + round(c, x.g) + where(x.g) + '</small></span><span class="b"><strong>' + x.g.gf + '-' + x.g.ga + '</strong><span>' + E(x.why) + '</span><em class="' + (x.if.q > p ? 'scn-L' : x.if.q < p ? 'scn-W' : '') + '"><small>' + (x.g.r === 'L' ? '이겼다면' : '졌다면') + '</small>' + x.if.q + '위</em></span></button>').join('') + '</div>';
        // the places around both of ours, and the line between two zones where it was crossed (else the nearest one in view)
        let a = Math.max(1, Math.min(p, q) - 2), z = Math.min(n, Math.max(p, q) + 1); while (z - a < 7 && (a > 1 || z < n)) { if (z < n) z++; if (z - a < 7 && a > 1) a--; }
        const V = K.zones(c), B = []; if (V) for (let i = a; i < z; i++) if (V[i - 1] !== V[i]) B.push(i); const lo = Math.min(p, q), hi = Math.max(p, q), cross = B.filter(i => i >= lo && i < hi), line = cross.length ? cross[cross.length - 1] : B.slice().sort((x, y) => Math.abs(x + .5 - p) - Math.abs(y + .5 - p))[0], v = line && V[line - 1];
        const zone = !line ? '' : V[line] === 0 && v !== 0 ? line + 1 + '위부터 강등이에요.' : line + '위까지가 ' + jo(v === 4 ? /^champion/.test(c.T[0].zone || '') && line === 1 ? '우승' : '바로 승격' : v === 3 ? '승격 플레이오프' : '유럽 대회', '이에요.', '예요.');
        const list = (T, k) => '<ol>' + T.slice(a - 1, z).map((t, i) => { const me = t.team === us.team; return '<li class="' + (me ? 'me' : '') + (line && a + i > line ? ' low' : '') + '"><i>' + (a + i) + '</i>' + logo(c, t) + '<span>' + E(t.team) + '</span><b>' + t.points + '</b></li>'; }).join('') + '</ol>';
        const m = z - a + 1, y = i => (i - a) * 100 + 50, R = c.T.slice(a - 1, z).map(t => { const j = F.T.findIndex(x => x.team === t.team) + 1; return [t.pos === undefined ? 0 : c.T.indexOf(t) + 1, j, t.team === us.team]; }).filter(x => x[1] >= a && x[1] <= z).sort((x, w) => x[2] - w[2]);
        const wires = '<div class="w"><svg viewBox="0 0 100 ' + m * 100 + '" preserveAspectRatio="none" aria-hidden="true">' + R.map(x => '<path' + (x[2] ? ' class="on"' : '') + ' d="M2 ' + y(x[0]) + 'C50 ' + y(x[0]) + ' 50 ' + y(x[1]) + ' 98 ' + y(x[1]) + '"/>').join('') + '</svg></div>';
        const board = '<section class="scn-p scn-ld" style="--n:' + m + '"><h3>진짜 순위</h3><h3>' + E(name) + '</h3>' + list(c.T) + wires + list(F.T) + (line ? '<hr style="--at:' + (line - a + 1) + '"><p><i></i>' + zone + (cross.length ? one ? ' 이 한 경기로 갈렸어요.' : ' 이 세 경기로 갈렸어요.' : '') + '</p>' : '') + '</section>';
        const pt = F.me.points - us.points;
        return head(E(name) + ' <em>' + q + '위</em>', '진짜는 ' + p + '위, 승점 ' + us.points + '점이에요. ' + (one ? '점수를 뒤집어 다시 셌어요. 한 번 더 누르면 세 경기를 함께 봐요.' : '세 경기의 점수를 뒤집으면 승점이 ' + F.me.points + '점이 돼요. 경기를 누르면 그 경기만 바꿔요.')) + '<div class="scn-w scn-tr">' + cards + board + '</div>';
      },
      club(S) {
        const { L, on } = lines(S), c = read(S).c, o = on.o, me = c.us || { team: S.club }, wide = em(on.x), small = L.filter(q => q !== on).slice(0, 6), opp = name => club(c, name);
        const big = '<section class="scn-p scn-say"><blockquote style="--s:' + Math.min(1, 15 / Math.max(1, wide)).toFixed(3) + '">' + E(on.x) + '</blockquote><div class="s">' + logo(c, me) + '<strong>' + o.gf + '-' + o.ga + '</strong>' + logo(c, opp(o.o)) + '</div><p><b>' + E(on.n) + '</b>' + day(o.d) + ' ' + E(o.o) + '전, ' + when(on) + '</p></section>';
        return head('팬들이 남긴 올해의 한마디', '경기마다 채팅에 나온 말을 모았어요. 하나를 누르면 올해의 한마디가 바뀌어요.') + big + '<div class="scn-says">' + small.map(q => '<button type="button" class="scn-p" data-tn-say="' + E(q.key) + '"><b>' + E(q.x) + '</b><span><small>' + E(q.n) + '</small>' + logo(c, opp(q.o.o)) + '<span>' + E(q.o.o) + '</span><strong>' + q.o.gf + '-' + q.o.ga + '</strong></span></button>').join('') + '</div>';
      }
    };
    function draw(S, page, look) { try { return '<div class="scn scn-tn l-' + look + '">' + DRAW[page](S) + '</div>'; } catch (e) { console.warn('[turn]', page, e); return null; } }
    // the two buttons above the chapter, and what is pressed inside the picture
    function run(v, S, page, look) {
      v.querySelector('.scn-tabs')?.addEventListener('click', e => { const b = e.target.closest('[data-tn]'); if (!b || b.getAttribute('aria-pressed') === 'true') return; e.stopPropagation(); act[page] = +b.dataset.tn; H.redraw(); });
      const el = v.querySelector('.scn-tn'); if (el) el.addEventListener('click', e => {
        const g = e.target.closest('[data-tn-g]'), s = e.target.closest('[data-tn-say]'); if (!g && !s) return; e.stopPropagation(); let back = '[data-tn-say]';
        if (g) { act.g = act.g === +g.dataset.tnG ? null : +g.dataset.tnG; back = '[data-tn-g="' + g.dataset.tnG + '"]'; }
        else { const F = store(S); F.pick = F.pick || {}; F.pick[KEY(S)] = s.dataset.tnSay; H.fun.save(S, 'fanlines', F); }
        const h = draw(S, page, look), t = document.createElement('template'); if (!h) return; t.innerHTML = h; el.replaceChildren(...t.content.firstChild.childNodes); el.querySelector(back)?.focus({ preventScroll: true });
      });
    }
    const css = `
.scn.scn-tabs{margin:0 0 10px;padding-block:0;background:none;box-shadow:none}.scn-tabs .scn-tb{justify-content:flex-end}.scn.scn-tabs:not(.l-now){padding-block:14px 0}.scn.scn-tabs.l-note{margin:0 auto 14px}.scn.scn-tabs.l-note .scn-tb button{background:#fdf9ec}
.scn-tn button{align-items:stretch!important;color:var(--da-text)!important}
.scn-w.scn-tr{grid-template-columns:minmax(0,.62fr) minmax(0,1fr)}
.scn-3{display:grid;grid-auto-rows:1fr;gap:12px}.scn .scn-3 button{display:flex;flex-direction:column;justify-content:space-between;gap:10px;min-height:9.6em;padding:16px 20px;border:1px solid var(--da-edge);border-radius:var(--scn-r,10px);background:var(--da-card)}.scn .scn-3 button:hover{border-color:var(--da-dim)}.scn .scn-3 button[aria-pressed=true]{background:var(--da-tint);border-color:var(--da-gold);box-shadow:inset 0 0 0 1px var(--da-gold)}
.scn-3 .a{display:flex;align-items:center;gap:10px}.scn-3 .a b{flex:1;font-size:1.3em;font-weight:800;letter-spacing:-.03em;line-height:1.2;min-width:0;overflow-wrap:anywhere}.scn-3 .a small{white-space:nowrap}.scn-3 .scn-c{width:2.3em;height:2.3em}
.scn-3 .b{display:flex;align-items:flex-end;gap:16px}.scn-3 .b strong{font-size:3.3em;font-weight:850;letter-spacing:-.05em;line-height:1;white-space:nowrap}.scn-3 .b>span{flex:1;font-weight:650;line-height:1.3;padding-bottom:.35em;min-width:0}.scn-3 em{font-style:normal;font-size:2em;font-weight:850;letter-spacing:-.04em;line-height:1.05;text-align:right;white-space:nowrap}.scn-3 em small{display:block;font-size:max(12px,.46em);letter-spacing:0;line-height:1.4}
.scn-ld{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(56px,.42fr) minmax(0,1fr);grid-template-rows:auto 1fr auto;padding:18px 22px!important;--rh:3.5em}.scn-ld h3{padding:0 12px 8px}.scn-ld h3:nth-child(2){grid-column:3}.scn-ld ol{grid-row:2;grid-column:1;display:grid;grid-template-rows:repeat(var(--n),minmax(var(--rh),1fr))}.scn-ld .w{grid-row:2;grid-column:2}.scn-ld .w+ol{grid-column:3}.scn-ld .w{position:relative}.scn-ld svg{position:absolute;inset:0;width:100%;height:100%}
.scn-ld li{display:flex;align-items:center;gap:12px;padding:0 14px;border-radius:min(8px,var(--scn-r,8px));margin:3px 0}.scn-ld li i{font-style:normal;width:1.5em;font-weight:700}.scn-ld li span:not(.scn-c){flex:1;font-weight:650;font-size:1.08em;min-width:0;overflow-wrap:anywhere;line-height:1.2}.scn-ld li b{font-size:1.15em;font-weight:800}.scn-ld .low{color:var(--da-dim)}.scn-ld .me{color:var(--da-text);background:var(--da-tint);box-shadow:inset 0 0 0 2px var(--da-gold)}.scn-ld .me :is(span,b,i){font-weight:850!important}
.scn-ld path{fill:none;stroke:var(--da-dim);stroke-width:2;opacity:.55;vector-effect:non-scaling-stroke}.scn-ld path.on{stroke:var(--da-gold);stroke-width:6;opacity:1}
.scn-ld hr{grid-row:2;grid-column:1/-1;align-self:start;width:100%;height:0;margin:0;border:0;border-top:2px dashed var(--da-loss);position:relative;top:calc(100%/var(--n)*var(--at) - 1px);pointer-events:none}.scn-ld p{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:12px 12px 0;font-weight:600}.scn-ld p i{width:28px;border-top:2px dashed var(--da-loss)}
.scn-say{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 40px;align-items:center;min-height:17em;padding:30px 38px!important;background:var(--da-gold)!important;border-color:var(--da-gold)!important;color:#15110a}@supports (color:color(from red xyz-d65 x y z)){.scn-say{color:color(from var(--da-gold) xyz-d65 clamp(0,(.24 - y)*999,.95) clamp(0,(.24 - y)*999,1) clamp(0,(.24 - y)*999,1.08))}}
.scn-say blockquote{margin:0;font-family:YgHeavy,YgLatin,"Pretendard Variable",Pretendard,sans-serif;font-size:calc(5.6em*max(.62,var(--s)));font-weight:850;letter-spacing:-.05em;line-height:1.14;text-wrap:balance;overflow-wrap:anywhere}.scn-say .s{display:flex;align-items:center;gap:18px}.scn-say .s strong{font-size:3.6em;font-weight:850;letter-spacing:-.05em;line-height:1;white-space:nowrap}.scn-say .scn-c{width:5.6em;height:5.6em}.scn-say p{grid-column:1/-1;align-self:end;font-size:1.15em;font-weight:600}.scn-say p b{font-weight:800;margin-right:12px}
.scn-says{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:12px}.scn .scn-says button{display:flex;flex-direction:column;justify-content:space-between;gap:14px;min-height:7.6em;padding:18px 20px;background:var(--da-card);border:1px solid var(--da-edge)}.scn .scn-says button:hover{border-color:var(--da-gold)}.scn-says b{font-size:1.4em;font-weight:800;letter-spacing:-.035em;line-height:1.28;overflow-wrap:anywhere}.scn-says button>span{display:flex;align-items:center;gap:8px}.scn-says small{margin-right:auto;min-width:0;overflow-wrap:anywhere}.scn-says span>span:not(.scn-c){font-weight:600;white-space:nowrap}.scn-says strong{font-size:1.15em;font-weight:800;white-space:nowrap}
@container (max-width:900px){.scn-says{grid-template-columns:repeat(2,minmax(0,1fr))}.scn-say{grid-template-columns:minmax(0,1fr)}}`.replace(/(^|[},]\s*)(\.scn)/gm, '$1#view-review $2').replace(/\{(\.scn-sa[ys]+\{)/g, '{#view-review $1');
    return { can, strip, draw, run, css, lines, three: S => read(S).three, read };
  };
})();
