/* season-one-v1 · 선수 한 명 결산: one player's season on one screen, opened by '한 명씩 보기' on the players' chapter of 시즌 결산, in every look.
   story() works out the words and figures once; the window and the saved picture both draw from it, so they always say the same.
   Loaded on the first press. No ability figures, no month graph, no chances or odds. */
(function () {
  'use strict';
  window.YG.mods.seasonone = function (H) {
    const { esc: E, N, posKo, cleanName, lastName, final, toast } = H, D = H.data;
    const ok = v => v != null && v !== '' && Number.isFinite(+v), sum = (L, f) => L.reduce((n, x) => n + (+f(x) || 0), 0), same = (a, b) => cleanName(a || '') === cleanName(b || '');
    const KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], cnt = n => KO[n] || n, pid = p => /^\d+$/.test(String(p?.id ?? '')) ? p.id : null;
    let box, S, L = [], i = 0, look = 'now', back;

    function story(p) {
      const sq = L, done = final(S), when = done ? '시즌' : '지금까지', by = k => sq.filter(q => +q[k] > 0).sort((a, b) => b[k] - a[k]), rk = (k, q = p) => { const A = by(k).filter(x => k !== 'rating' || x.apps >= 5); return A.includes(q) ? 1 + A.filter(x => +x[k] > +q[k]).length : 0; };
      const X = D.read(S, true), V = D.versus(S, p, X.base), xg = V?.raw?.xg, dif = ok(xg) && p.goals > 2 ? p.goals - xg : 0, goals = sum(sq, q => q.goals), helps = sum(sq, q => q.assists), full = Math.max(...sq.map(q => +q.minutes || 0)), st = S.status || {}, n = (st.won || 0) + (st.drawn || 0) + (st.lost || 0);
      const r = D.role(p), fit = V ? V.L.filter(m => /ST|W|AM/.test(r) ? m.g < 2 || m.k === 'hdc' : /CB|FB/.test(r) ? m.g > 0 && (r === 'FB' || !/xa|cc/.test(m.k)) : 1) : [], B = (fit.length > 3 ? fit : V?.L || []).slice().sort((a, b) => b.p - a.p), bars = B.length > 5 ? B.slice(0, 4).concat(B[B.length - 1]) : B, best = B[0], came = ((S.market || {}).arrivals || []).find(a => a && same(a.player, p.name)), at = h => h ? '팀 ' + h + '위' : '';
      const standing = k => {
        const n = rk(k), joint = n === 1 && sq.some(q => q !== p && +q[k] === +p[k]);
        return { n, joint, label: joint ? '팀 공동 1위' : at(n), note: joint ? '팀 공동 1위예요.' : n === 1 ? '팀에서 가장 많아요.' : '팀에서 ' + n + '번째로 많아요.' };
      };
      const scorer = standing('goals'), helper = standing('assists');
      const prize = (S.awards || []).concat(S.clubAwards || []).filter((x, k, Z) => x && x.name && same(x.winner, p.name) && Z.findIndex(y => y && y.name === x.name && y.detail === x.detail && same(y.winner, x.winner)) === k);
      const title = dif >= 1.5 ? '기대보다 ' + dif.toFixed(1) + '골 더 넣은 ' + (done ? '시즌' : '선수')
        : p.goals > 4 && scorer.n === 1 ? scorer.joint ? '팀 득점 공동 1위' : '팀에서 가장 많이 넣은 선수'
        : p.assists > 3 && helper.n === 1 ? helper.joint ? '팀 도움 공동 1위' : '골을 가장 많이 만들어 준 선수'
        : p.age > 0 && p.age <= 20 && p.apps >= 15 ? p.age + '세에 ' + p.apps + '경기를 뛴 선수'
        : p.apps >= 10 && rk('rating') === 1 ? '평점이 팀에서 가장 높은 선수'
        : p.minutes > 900 && rk('minutes') === 1 ? '팀에서 가장 오래 뛴 선수'
        : V?.league && best.p >= 90 ? best.l + ', 리그 상위 ' + (100 - best.p) + '%'
        : came && p.apps >= 10 ? '첫 시즌부터 ' + p.apps + '경기에 나온 새 얼굴'
        : p.age >= 33 && p.apps >= 15 ? p.age + '세에도 ' + p.apps + '경기를 뛴 선수'
        : p.goals > 2 ? p.goals + '골을 보탠 선수' : p.minutes >= full * .6 ? '꾸준히 자리를 지킨 선수' : p.apps + '경기에서 힘을 보탠 선수';
      const nums = (p.keeper ? [[N(p.apps), '경기', p.starts > 0 ? '선발 ' + Math.min(p.starts, p.apps) + '번' : '']] : [[N(p.goals || 0), '골', p.goals ? scorer.label : ''], [N(p.assists || 0), '도움', p.assists ? helper.label : '']]).concat([[p.rating > 0 ? N(+p.rating, '', 2) : '–', '평점', at(rk('rating'))]], p.keeper ? [[N(p.minutes || 0), '분', at(rk('minutes'))]] : [[N(p.apps), '경기', N(p.minutes || 0) + '분']]);
      const share = goals ? p.goals / goals : 0, k = share ? Math.round(1 / share) : 0, cards = [];
      if (prize.length) cards.push(['받은 상 ' + cnt(prize.length) + ' 개', prize.slice(0, 3).map(x => x.name + (x.detail ? ', ' + String(x.detail).split(' · ').pop() : ''))]);
      if (p.keeper && n && p.minutes >= n * 70) cards.push(['골문 앞 기록', ['팀은 리그 ' + n + '경기에서 ' + (st.goalsAgainst || 0) + '골을 내줬어요.', ...(S.records?.cleanSheets > 0 ? ['무실점 경기는 모든 대회에서 ' + S.records.cleanSheets + '번이에요.'] : [])]]);
      if (p.goals > 1 && k > 1 && k < 11) cards.push(['팀 골의 ' + cnt(k) + ' 골 중 한 골', ['모든 대회 ' + goals + '골 가운데 ' + p.goals + '골을 넣었어요.', scorer.note]]);
      if (p.assists > 1 && helps) cards.push(['만들어 준 골 ' + p.assists + '개', ['팀 도움 ' + helps + '개 가운데 ' + Math.round(100 * p.assists / helps) + '%예요.', helper.note]]);
      if (came) cards.push(['올해 온 선수', [(came.club ? came.club + '에서 ' : '') + (came.loan ? '임대로' : came.fee ? came.fee + '에' : '이적료 없이') + ' 왔어요.']]);
      if (p.minutes > 0 && full) cards.push(['뛴 시간 ' + N(p.minutes) + '분', ['팀에서 ' + rk('minutes') + '번째로 오래 뛰었어요.', ...(p.apps > 4 ? ['한 경기에 평균 ' + Math.round(p.minutes / p.apps) + '분이에요.'] : [])]]);
      const m = p.contract ? H.months(S, p.contract) : null; if (m != null && m >= 0 && m <= 13) cards.push(['계약이 곧 끝나요', [(m < 1 ? '이번 달' : Math.round(m) + '개월 뒤') + '까지예요.']]);
      return { p, title, kick: [S.club, S.season, done ? '선수 결산' : '선수 결산, 지금까지'].filter(Boolean).join(' '), name: lastName(p.name) || cleanName(p.name), full: cleanName(p.name), sub: [posKo(p.pos) === '—' ? '' : posKo(p.pos), p.age > 0 ? p.age + '세' : '', /^\d{4}/.test(p.contract || '') ? '계약 ' + p.contract.slice(0, 4) + '년까지' : ''].filter(Boolean).join(', '), nums,
        cmp: bars.length > 3 ? (V.league ? '리그 ' : '') + V.who + '과 비교하면' : '', bars: bars.length > 3 ? bars.map(b => ({ l: b.l, v: b.v, p: b.p, t: b.p > 50 ? '상위 ' + Math.max(1, 100 - b.p) + '%' : b.rank + '번째' })) : [], cards: cards.slice(0, 2), when };
    }

    const img = p => pid(p) != null ? '/img/face/' + pid(p) : '';
    function draw() {
      if (!box) return; const m = story(L[i]), p = m.p, a = L[i - 1], z = L[i + 1], src = img(p);
      box.className = 'so so-' + look;
      box.querySelector('.so-ph').innerHTML = '<i>' + E(m.name.slice(0, 1)) + '</i>' + (p.number > 0 ? '<s>' + +p.number + '</s>' : '') + (src ? '<img src="' + src + '" alt="">' : '') + '<div><h2>' + E(m.name) + '</h2><p>' + E(m.sub) + '</p></div>';
      const im = box.querySelector('.so-ph img'); if (im) { const size = () => im.classList.toggle('sm', im.naturalWidth > 0 && im.naturalWidth < 420); im.onload = size; im.onerror = () => im.remove(); if (im.complete) size(); }
      box.querySelector('.so-tx').innerHTML = '<p class="so-k">' + E(m.kick) + '</p><h1>' + E(m.title) + '</h1><dl>' + m.nums.map(n => '<div><dt>' + n[0] + '<small>' + n[1] + '</small></dt><dd>' + (n[2] || '') + '</dd></div>').join('') + '</dl>' +
        (m.bars.length ? '<section><h3>' + E(m.cmp) + '</h3>' + m.bars.map(b => '<div class="so-b' + (b.p >= 60 ? ' on' : '') + '"><span>' + b.l + ' <small>' + b.v + '</small></span><u><i style="width:' + b.p + '%"></i></u><b>' + b.t + '</b></div>').join('') + '</section>' : '') +
        (m.cards.length ? '<div class="so-c">' + m.cards.map(c => '<section><h3>' + E(c[0]) + '</h3>' + c[1].map(t => '<p>' + E(t) + '</p>').join('') + '</section>').join('') + '</div>' : '');
      const go = (b, q, t) => { b.disabled = !q; b.innerHTML = q ? t(E(lastName(q.name))) : ''; }; go(box.querySelector('[data-so="-1"]'), a, t => '‹ ' + t); go(box.querySelector('[data-so="1"]'), z, t => t + ' ›');
      box.querySelectorAll('.so-l button').forEach((b, k) => { b.setAttribute('aria-pressed', k === i); if (k === i) { const r = b.parentElement; r.scrollLeft = b.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2; } });
    }
    const step = d => { if (L[i + d]) { i += d; draw(); } };
    function close() { if (!box) return; const b = box; box = null; b.close(); b.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); }

    // ── the picture: 1280×720, the same story
    const TONE = { now: ['#101216', '#f2f3f5', '#aab0ba', '#f5b82e', '#2a303a', '#8a93a1', '#1c2027'], clean: ['#ffffff', '#1d1d1f', '#6e6e73', '#0066cc', '#e8e8ed', '#a1a1a6', '#f5f5f7'], note: ['#fdf9ec', '#23262d', '#62645f', '#c3262e', '#ebe3cc', '#8f8b7e', '#f3e9cf'] }; TONE.graph = ['#150d1f', '#ffffff', '#b9aecb', '#ff4f64', '#33264a', '#8d7fa6', '#21162f'];
    async function save(btn) {
      const m = story(L[i]), T = TONE[look] || TONE.now, c = document.createElement('canvas'), k = 1.5, g = c.getContext('2d'), pen = look === 'note' && document.fonts.check('40px SnPen'), F = 'YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif'; btn.disabled = true; c.width = 1280 * k; c.height = 720 * k; g.scale(k, k);
      const tx = (t, x, y, s, o = {}) => { g.font = (o.w || 600) + ' ' + s + 'px ' + (o.h && pen ? 'SnPen,' + F : F); g.fillStyle = o.c || T[1]; g.textAlign = o.a || 'left'; let q = String(t), f = s; while (o.m && f > 12 && g.measureText(q).width > o.m) { f -= 1; g.font = (o.w || 600) + ' ' + f + 'px ' + (o.h && pen ? 'SnPen,' + F : F); } g.fillText(q, x, y); return g.measureText(q).width; };
      g.fillStyle = T[0]; g.fillRect(0, 0, 1280, 720); g.fillStyle = T[4]; g.fillRect(0, 0, 500, 720);
      const im = await new Promise(r => { const s = img(m.p); if (!s) return r(null); const o = new Image(); o.onload = () => r(o); o.onerror = () => r(null); o.src = s; });
      if (m.p.number > 0) { g.globalAlpha = .45; tx(+m.p.number, 36, 128, 120, { w: 900, c: T[5] }); g.globalAlpha = 1; }
      if (im) { const small = im.naturalWidth < 420, w = small ? 420 : Math.max(500, 720 * im.naturalWidth / im.naturalHeight), h = w * im.naturalHeight / im.naturalWidth; g.save(); g.beginPath(); g.rect(0, 0, 500, 720); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(im, 250 - w / 2, small ? 590 - h : 0, w, h); g.restore(); } else tx(m.name.slice(0, 1), 250, 400, 220, { a: 'center', c: T[5], w: 900 });
      const s = g.createLinearGradient(0, 430, 0, 640); s.addColorStop(0, T[0] + '00'); s.addColorStop(1, T[0]); g.fillStyle = s; g.fillRect(0, 430, 500, 290);
      tx(m.name, 40, 650, pen ? 74 : 62, { w: pen ? 400 : 900, h: 1, m: 430 }); tx(m.sub, 40, 684, 18, { m: 430, c: T[2] });
      let y = 62; tx(m.kick, 545, y, 18, { c: T[2], m: 690 }); y += pen ? 58 : 54; tx(m.title, 545, y, pen ? 58 : 46, { w: pen ? 400 : 800, h: 1, m: 690 }); y += 80;
      const w = 690 / m.nums.length; m.nums.forEach((n, q) => { const x = 545 + q * w, d = tx(n[0], x, y, 48, { w: 900, c: q ? T[1] : T[3] }); tx(n[1], x + d + 5, y, 17, { c: T[2] }); tx(n[2] || '', x, y + 28, 16, { c: T[2] }); }); y += 76;
      if (m.bars.length) { tx(m.cmp, 545, y, 20, { w: 800 }); y += 14; m.bars.forEach(b => { y += 31; const d = tx(b.l, 545, y, 17); tx(b.v, 545 + d + 7, y, 14, { c: T[2] }); g.fillStyle = T[4]; g.fillRect(720, y - 14, 410, 17); g.fillStyle = b.p >= 60 ? T[3] : T[5]; g.fillRect(720, y - 14, 4.1 * b.p, 17); tx(b.t, 1235, y, 17, { a: 'right', w: 700 }); }); y += 34; }
      m.cards.forEach((q, n) => { const x = 545 + n * 352, h = 58 + q[1].length * 25; g.fillStyle = T[6]; g.beginPath(); g.roundRect(x, y, 338, h, 10); g.fill(); tx(q[0], x + 20, y + 34, 19, { w: 800, m: 300 }); q[1].forEach((t, j) => tx(t, x + 20, y + 62 + j * 25, 16, { m: 300 })); });
      tx('야고비', 1235, 694, 15, { a: 'right', c: T[2], w: 700 });
      c.toBlob(b => { btn.disabled = false; if (!b) return toast('📸', '이미지를 만들지 못했어요', '잠시 뒤에 다시 눌러 주세요.', false); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = ('Yagobi_선수결산_' + m.full + '_' + (S.season || '')).replace(/[\\/:*?"<>|]/g, '-') + '.png'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast('📸', '저장했어요', m.full + ' 선수 결산', false); }, 'image/png');
    }

    function open(data, now) {
      if (box) return; S = data; look = now === 'clean' || now === 'graph' || now === 'note' ? now : 'now'; back = document.activeElement;
      L = (S.squad || []).filter(p => p && p.name && p.apps > 0).sort((a, b) => (b.minutes || 0) - (a.minutes || 0)); if (!L.length) return;
      const A = L.filter(p => p.apps >= 5 && p.rating > 0).sort((window.YG.byRate || ((a, b) => b.rating - a.rating))); i = Math.max(0, L.indexOf(A[0]));
      if (!document.getElementById('soCss')) { const c = document.createElement('style'); c.id = 'soCss'; c.textContent = CSS; document.head.appendChild(c); }
      box = document.createElement('dialog'); box.setAttribute('aria-label', '선수 한 명 결산');
      box.innerHTML = '<div class="so-w"><div class="so-ph"></div><div class="so-r"><div class="so-t"><button type="button" data-save>이미지로 저장</button><button type="button" data-close>닫기</button></div><div class="so-tx" aria-live="polite"></div></div></div><nav aria-label="선수 고르기"><button type="button" data-so="-1"></button><div class="so-l">' + L.map((p, k) => '<button type="button" data-k="' + k + '" aria-label="' + E(cleanName(p.name)) + '" title="' + E(cleanName(p.name)) + '"><i>' + E((lastName(p.name) || '?').slice(0, 1)) + '</i>' + (img(p) ? '<img src="' + img(p) + '" alt="" loading="lazy" decoding="async">' : '') + '</button>').join('') + '</div><button type="button" data-so="1"></button></nav>';
      box.querySelectorAll('.so-l img').forEach(m => { m.onerror = () => m.remove(); });
      box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.so) step(+b.dataset.so); else if (b.dataset.k) { i = +b.dataset.k; draw(); } else if (b.hasAttribute('data-save')) save(b); else close(); });
      box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1); } });
      box.addEventListener('cancel', e => { e.preventDefault(); close(); });
      document.body.appendChild(box); draw(); box.showModal(); draw(); box.querySelector('[data-so="1"]').focus({ preventScroll: true });
    }
    return { open, redraw: draw, close };
  };
  const CSS = `.so{--bg:#101216;--ink:#f2f3f5;--sub:#aab0ba;--hi:#f5b82e;--tr:#2a303a;--lo:#8a93a1;--card:#1c2027;--u:clamp(.72px,min(100vw/1600,100vh/940),1.5px);position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:var(--bg);color:var(--ink);font:600 max(13px,calc(18*var(--u)))/1.45 YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",system-ui,sans-serif;letter-spacing:0;word-break:keep-all;font-variant-numeric:tabular-nums;overflow:hidden}
.so[open]{display:flex;flex-direction:column}.so.so-clean{--bg:#fff;--ink:#1d1d1f;--sub:#6e6e73;--hi:#0066cc;--tr:#e8e8ed;--lo:#a1a1a6;--card:#f5f5f7}.so.so-graph{--bg:#150d1f;--ink:#fff;--sub:#b9aecb;--hi:#ff4f64;--tr:#33264a;--lo:#8d7fa6;--card:#21162f}.so.so-note{--bg:#fdf9ec;--ink:#23262d;--sub:#62645f;--hi:#c3262e;--tr:#ebe3cc;--lo:#8f8b7e;--card:#f3e9cf}
.so *{box-sizing:border-box;margin:0}.so :is(h1,h2,h3,p,dl,dt,dd){padding:0;color:inherit;border:0;background:none;letter-spacing:inherit;text-transform:none}.so button{font:inherit;color:var(--ink);background:none;border:0;border-radius:8px;cursor:pointer;padding:8px 14px;box-shadow:none;min-height:0}.so button:focus-visible{outline:3px solid var(--hi);outline-offset:1px}
.so-w{flex:1;min-height:0;display:grid;grid-template-columns:38fr 62fr}.so-ph{position:relative;overflow:hidden;background:var(--tr)}.so-ph>i{position:absolute;inset:0 0 20%;display:grid;place-items:center;font:900 calc(260*var(--u))/1 "Pretendard Variable",sans-serif;color:var(--lo);opacity:.5}.so-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0;background:var(--tr)}.so-ph img.sm{inset:auto 0 17%;margin:0 auto;width:min(84%,calc(480*var(--u)));height:auto;background:none;border-radius:14px}.so-ph s{position:absolute;top:calc(18*var(--u));left:calc(40*var(--u));font-size:calc(150*var(--u));font-weight:900;line-height:1;letter-spacing:-.05em;text-decoration:none;color:var(--lo);opacity:.45}.so-ph:has(img.sm)>i{display:none}
.so-ph>div{position:absolute;inset:auto 0 0;padding:calc(200*var(--u)) calc(48*var(--u)) calc(30*var(--u));background:linear-gradient(#0000,var(--bg) 78%)}.so h2{font-size:calc(74*var(--u));font-weight:900;line-height:1.08;letter-spacing:-.03em;overflow-wrap:anywhere}.so-ph p{margin-top:calc(6*var(--u));font-size:max(14px,calc(20*var(--u)))}
.so-r{min-width:0;overflow:auto;padding:calc(26*var(--u)) calc(54*var(--u)) calc(16*var(--u)) calc(50*var(--u));display:flex;flex-direction:column}.so-t{display:flex;justify-content:flex-end;gap:8px}.so-t button{border:1px solid var(--lo)}.so-t button:hover,.so nav>button:hover:not(:disabled){background:var(--card)}.so-tx{margin:auto 0;max-width:calc(1080*var(--u));width:100%}
.so .so-k{color:var(--sub)}.so h1{font-size:calc(54*var(--u));font-weight:800;line-height:1.18;letter-spacing:-.03em;margin-top:calc(4*var(--u));text-wrap:balance}.so-note :is(h1,h2){font-family:SnPen,YgLatin,"Pretendard Variable","Malgun Gothic",system-ui,sans-serif;font-weight:400;letter-spacing:0}.so-note h1{font-size:calc(70*var(--u))}.so-note h2{font-size:calc(88*var(--u))}
.so dl{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;margin:calc(26*var(--u)) 0 calc(28*var(--u))}.so dl>div+div{border-left:1px solid var(--lo);padding-left:calc(20*var(--u))}.so dt{font-size:calc(58*var(--u));font-weight:900;line-height:1.05;letter-spacing:-.03em;white-space:nowrap}.so dl>div:first-child dt{color:var(--hi)}.so dt small{font-size:max(13px,calc(19*var(--u)));font-weight:700;letter-spacing:0;margin-left:4px;color:var(--ink)}.so dd{color:var(--sub);margin-top:calc(5*var(--u))}
.so h3{font-size:max(15px,calc(22*var(--u)));font-weight:800}.so-b{display:grid;grid-template-columns:calc(200*var(--u)) 1fr calc(92*var(--u));gap:calc(16*var(--u));align-items:center;margin-top:calc(11*var(--u))}.so-b span{white-space:nowrap}.so-b small{color:var(--sub);font-size:max(12.5px,.84em)}.so-b u{height:calc(22*var(--u));background:var(--tr);text-decoration:none}.so-b i{display:block;height:100%;background:var(--lo)}.so-b.on i{background:var(--hi)}.so-b b{text-align:right;white-space:nowrap}
.so-c{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:calc(18*var(--u));margin-top:calc(28*var(--u))}.so-c section{background:var(--card);border-radius:12px;padding:calc(18*var(--u)) calc(22*var(--u))}.so-c h3{margin-bottom:calc(6*var(--u))}
.so nav{flex:none;display:grid;grid-template-columns:minmax(110px,1fr) minmax(0,auto) minmax(110px,1fr);gap:14px;align-items:center;padding:10px 18px 12px;border-top:1px solid var(--tr)}.so nav>button{justify-self:start;font-size:max(15px,1.05em);font-weight:700}.so nav>button:last-child{justify-self:end}.so nav>button:disabled{visibility:hidden}
.so-l{position:relative;display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;padding:4px}.so .so-l button{position:relative;flex:none;width:44px;height:44px;padding:0;border-radius:50%;overflow:hidden;background:var(--tr);opacity:.72}.so .so-l button:is(:hover,[aria-pressed=true]){opacity:1}.so .so-l [aria-pressed=true]{box-shadow:0 0 0 3px var(--hi)}.so-l i{position:absolute;inset:0;display:grid;place-items:center;font-style:normal}.so-l img{position:relative;width:100%;height:100%;object-fit:cover;object-position:50% 0;display:block}
@media (max-width:900px){.so-w{display:block;overflow:auto}.so-ph{height:52vh}.so-r{overflow:visible}}`;
})();
