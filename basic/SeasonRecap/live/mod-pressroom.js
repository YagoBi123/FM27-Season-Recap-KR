/* 야고비 · 클럽하우스 › 기자회견 (pressroom-v1, jacob 12-27 "전부 만들기" on 시안 4). One question over the picture, the answers with what each does,
   then what was said, how the paper wrote it and how the match went. app.js keeps the store, the questions and the judging (pressAnswer, pressTick);
   this file only draws. The home card and the old menu keep pressBlock. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.pressroom)) return;
  var UI = { id: null, all: false }, X = null, SHOWN = null, TN = { humble: '겸손', bold: '자신감', provoke: '도발', dodge: '회피', joke: '농담' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function md(s) { var m = /^\d+-(\d+)-(\d+)/.exec(String(s || '')); return m ? +m[1] + '.' + +m[2] : ''; }
  function mdk(s) { var m = /^\d+-(\d+)-(\d+)/.exec(String(s || '')); return m ? +m[1] + '월 ' + +m[2] + '일 ' : ''; }
  function sg(n) { return n > 0 ? '+' + n : n < 0 ? '−' + (-n) : '±0'; }
  function plain(s) { return String(s || '').replace(/^[^가-힣A-Za-z0-9"']+/, ''); }

  var CSS = '.kpr{--kb:10,9,14;container-type:inline-size;min-width:0;font-variant-numeric:tabular-nums}.kpr .card{margin:0;min-width:0;max-width:none}'
    + '.kpr-hero{position:relative;display:flex;flex-direction:column;box-sizing:border-box;min-height:clamp(360px,36cqw,500px);padding:26px 28px 28px;margin-bottom:14px;border-radius:var(--r,10px);overflow:hidden;background:linear-gradient(90deg,rgba(var(--kb),.86) 0,rgba(var(--kb),.45) 70%,rgba(var(--kb),.3) 100%),linear-gradient(0deg,rgba(var(--kb),.6),rgba(var(--kb),0) 60%),var(--mgt-conf,var(--mga-conf,none)) center 40%/cover,rgb(var(--kb));color:#fff}'
    + 'html[data-uiskin=claude-isle] .kpr{--kb:30,4,40}.kpr-hero.no{min-height:230px}.kpr-hero :is(p,h2,b,span,small,li){color:#fff}'
    + '.kpr-top{display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap;font-size:16px;font-weight:750;margin-bottom:auto;padding-bottom:26px}.kpr-top>span{margin-left:auto;white-space:nowrap}'
    + '.kpr button.kpr-tab{all:unset;cursor:pointer;color:rgba(255,255,255,.72)!important;font-size:15px;font-weight:700;border-bottom:2px solid transparent;padding:2px 0}.kpr button.kpr-tab.on{color:#fff!important;border-color:#fff}.kpr button.kpr-tab:focus-visible{outline:2px solid #fff;outline-offset:4px}'
    + '.kpr-hero p.kpr-by{margin:0 0 6px;font-size:16px;font-weight:750;color:color-mix(in srgb,var(--acc) 45%,#fff)}.kpr-by i{font-style:normal;font-weight:600;color:rgba(255,255,255,.8)}'
    + '.kpr-hero h2.kpr-q{margin:0;max-width:30em;font-size:clamp(23px,2.7cqw,36px);line-height:1.3;font-weight:850;letter-spacing:-.02em;text-wrap:balance;word-break:keep-all;overflow-wrap:anywhere}'
    + '.kpr-f{display:flex;flex-wrap:wrap;gap:4px 24px;margin-top:12px;font-size:15px}.kpr-f b{margin-right:7px;font-weight:600;color:rgba(255,255,255,.75)}.kpr-f span{font-weight:750}'
    + '.kpr-was{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:5px;font-size:15px}.kpr-was li{color:rgba(255,255,255,.8)}.kpr-was b{margin-right:9px}'
    + '.kpr-o{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:20px}'
    + '.kpr .kpr-o button{display:grid;gap:5px;align-content:start;box-sizing:border-box;width:100%;min-width:0;height:auto;padding:15px 18px;text-align:left;white-space:normal;cursor:pointer;border:1px solid rgba(255,255,255,.3)!important;border-radius:9px;background:rgba(var(--kb),.8)!important;box-shadow:none;color:#fff!important;font:inherit}'
    + '.kpr .kpr-o button:is(:hover,:focus-visible){border-color:color-mix(in srgb,var(--acc) 55%,#fff)!important;background:rgba(var(--kb),.97)!important;outline:0}.kpr-o button>small{font-size:14px;font-weight:750;color:color-mix(in srgb,var(--acc) 45%,#fff)}.kpr-o button>b{font-size:18px;line-height:1.35;font-weight:750;word-break:keep-all}.kpr-o button>span{font-size:14px;color:rgba(255,255,255,.8)}'
    + '.kpr-pap{padding:11px 14px;border-radius:5px;background:#f4efe4;color:#1b1712}.kpr .kpr-pap :is(b,small){display:block;color:#1b1712!important}.kpr .kpr-pap small{font-size:13px;font-weight:600;color:#625a4e!important}.kpr .kpr-pap b{margin-top:2px;font-size:17px;line-height:1.35;font-weight:750;word-break:keep-all}'
    + '.kpr-hero .kpr-pap{max-width:820px;padding:20px 24px}.kpr .kpr-hero .kpr-pap b{font-size:clamp(22px,2.4cqw,31px);font-weight:850;letter-spacing:-.02em}'
    + '.kpr-re{display:grid;gap:6px;margin:16px 0 0;font-size:16px}.kpr-re p{margin:0}.kpr-re b{font-weight:800}'
    + '.kpr-b{display:grid;grid-template-columns:minmax(0,2.1fr) minmax(0,1fr);gap:14px;align-items:start}.kpr-r{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0}'
    + '.kpr-h{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 10px}.kpr-h small{font-size:14px;color:var(--muted)}#main#main#main#main .kpr button.kpr-l{all:unset;cursor:pointer;margin-left:auto;background:none!important;color:var(--acc-t,var(--acc))!important;font-size:14px;font-weight:750;white-space:nowrap}.kpr button.kpr-l:is(:hover,:focus-visible){text-decoration:underline}'
    + '.kpr-s{display:grid;grid-template-columns:104px minmax(0,1fr) 150px;gap:4px 16px;padding:16px 0;border-top:1px solid var(--line)}.kpr-s:first-of-type{border-top:0;padding-top:6px}.kpr-s:last-child{padding-bottom:4px}.kpr-s>div:first-child{min-width:0;font-size:16px;font-weight:750}.kpr-s>div:first-child small{display:block;margin-top:2px;font-size:14px;font-weight:500;color:var(--muted);word-break:keep-all}'
    + '.kpr-s>div>q{display:block;quotes:none;font-size:17px;line-height:1.4;font-weight:750;word-break:keep-all}.kpr-s .kpr-pap{margin-top:9px;max-width:660px}.kpr-e{text-align:right;font-size:16px;font-weight:750;font-variant-numeric:tabular-nums}.kpr-e small{display:block;margin-top:2px;font-size:14px;font-weight:600;color:var(--muted)}.kpr-e .w{color:var(--ok)}.kpr-e .l{color:var(--bad)}'
    + '.kpr-t{display:grid;grid-template-columns:62px minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line);font-size:16px}.kpr-t:first-of-type{border-top:0}.kpr-t i{height:10px;border-radius:3px;background:var(--line);overflow:hidden}.kpr-t i u{display:block;height:100%;background:var(--acc)}.kpr-t b{font-weight:800}'
    + '.kpr-n{margin:10px 0 0;font-size:14px;line-height:1.5;color:var(--muted)}.kpr-big{display:block;margin-top:2px;font-size:32px;line-height:1.2;font-weight:850;letter-spacing:-.02em}'
    + 'html[data-uiskin=claude-white] .kpr-b{column-gap:44px}.kpr .kpr-1{grid-template-columns:minmax(0,1fr)}.kpr>.pc-ai{margin-top:14px}'
    + '@container(max-width:900px){.kpr-b{grid-template-columns:minmax(0,1fr)}.kpr-r{grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));align-items:start}}'
    + '@container(max-width:620px){.kpr-hero{padding:20px 18px}.kpr-o{grid-template-columns:minmax(0,1fr)}.kpr-s{grid-template-columns:minmax(0,1fr) auto}.kpr-s>div:nth-child(2){grid-column:1/-1;grid-row:2}}';
  function css() {
    if (!document.getElementById('kpr-css')) { var s = document.createElement('style'); s.id = 'kpr-css'; s.textContent = CSS; document.head.appendChild(s); }
    Y.loadMod('art', function () { if (Y.art) Y.art.pic('conf'); });   // the picture belongs to the page, so every theme gets it (설정 › 배경 그림 turns it off)
  }

  function by(q) { var r = X.R[q.rep]; return r ? esc(r.o) + ', ' + esc(r.n) + (/편집부$/.test(r.n) ? '' : ' 기자') : '기자'; }
  function outlet(k) { var r = X.R.filter(function (z) { return z.k === k; })[0]; return r ? r.o : ''; }
  function when(e) { return e.kind === 'pre' ? mdk(e.date) + e.opp + '전, 경기 전 회견' : e.opp + '전 ' + e.gf + '-' + e.ga + ', 경기 후 회견'; }

  function hero(d, open) {
    var e = open.filter(function (x) { return x.id === UI.id; })[0] || open.filter(function (x) { return !x.done; }).pop() || open[open.length - 1], nx = (d.next || [])[0]; SHOWN = e && e.done ? e : null;
    if (!e) return '<div class="kpr-hero no"><div class="kpr-top">기자회견장</div><h2 class="kpr-q">지금 열린 기자회견이 없어요</h2><div class="kpr-re"><p>' + (nx && nx.opp ? '다음 경기는 ' + esc(mdk(nx.date)) + (nx.home ? '홈 ' : '원정 ') + esc(nx.opp) + '전이에요. ' : '') + '경기 3일 전부터, 그리고 경기가 끝나면 기자들이 와요.</p></div></div>';
    X.fill(e);
    var top = open.length > 1 ? open.slice(-3).map(function (x) { return '<button type="button" class="kpr-tab' + (x === e ? ' on' : '') + '" data-kprs="' + esc(x.id) + '">' + esc(when(x)) + '</button>'; }).join('') : '<b>' + esc(when(e)) + '</b>', at = -1;
    if (e.done) return '<div class="kpr-hero"><div class="kpr-top">' + top + '<span>회견 끝</span></div><div class="kpr-pap"><small>다음 날 ' + esc(outlet(e.lead) || '신문') + '</small><b>' + esc(e.head) + '</b></div>'
      + '<div class="kpr-re">' + (e.react || []).map(function (r) { return '<p>' + esc(r) + '</p>'; }).join('') + '<p><b>민심 ' + sg((e.mood || 0) + (e.vmood || 0)) + '</b>' + (e.kind === 'pre' && !e.verdict && /bold|provoke/.test(e.tone) ? '. 경기 결과에 따라 한 번 더 움직여요' : '') + '</p></div></div>';
    e.qs.some(function (q, i) { if (!(q.pick >= 0)) { at = i; return true; } return false; }); if (at < 0) at = e.qs.length - 1;
    var q = e.qs[at], rp = X.R[q.rep], tag = q.fu ? '꼬리 질문' : q.mem ? '지난 답을 기억해요 (' + md(q.mem.date) + ' ' + (q.mem.opp || '') + '전)' : q.sit ? q.sit.t : '';
    return '<div class="kpr-hero"><div class="kpr-top">' + top + '<span>질문 ' + (at + 1) + ' / ' + e.qs.length + '</span></div>'
      + (at ? '<ul class="kpr-was">' + e.qs.slice(0, at).map(function (x) { var o = x.o[x.pick]; return '<li><b>' + TN[o.tone] + '</b>"' + esc(o.t) + '"</li>'; }).join('') + '</ul>' : '')
      + '<p class="kpr-by">' + by(q) + (tag ? ' <i>· ' + esc(tag) + '</i>' : '') + '</p><h2 class="kpr-q">' + esc(q.q) + '</h2>'
      + (q.sit && (q.sit.f || []).length ? '<div class="kpr-f">' + q.sit.f.map(function (f) { return '<span><b>' + esc(f[0]) + '</b>' + esc(f[1]) + '</span>'; }).join('') + '</div>' : '')
      + '<div class="kpr-o">' + q.o.map(function (o, i) { return '<button type="button" data-prpick="' + esc(e.id) + '|' + at + '|' + i + '"><small>' + TN[o.tone] + '</small><b>' + esc(o.t) + '</b><span>' + esc(X.hint(e, o.tone).replace(/ · /g, ', ')) + (o.tone === 'dodge' && rp && rp.push && !e.fu ? ', 다시 물을 수 있어요' : '') + '</span></button>'; }).join('') + '</div></div>';
  }

  function said() {
    var S = X.mine.filter(function (e) { return e.done && e !== SHOWN; }).map(function (e) {
      var q = (e.qs || []).filter(function (x) { return x.pick >= 0 && x.o[x.pick].tone === e.tone; })[0], g = e.kind === 'post' ? e : X.game(e.gid), sc = g ? g.gf + '-' + g.ga : e.vres || '';
      return { date: e.date, sub: e.opp ? e.opp + '전' : '', say: q ? q.o[q.pick].t : '', out: outlet(e.lead), head: e.head, res: g ? g.res : e.vmood > 0 ? 'W' : e.vmood < -1 ? 'L' : 'D', sc: sc, mood: (e.mood || 0) + (e.vmood || 0) };
    }).concat(X.posts.map(function (p) { return { date: p.date, sub: '팬 광장', say: p.text, likes: p.likes }; }));
    return S.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
  }
  function row(s) {
    var c = s.res === 'W' ? 'w' : s.res === 'L' ? 'l' : '';
    return '<div class="kpr-s"><div>' + esc(md(s.date)) + '<small>' + esc(s.sub) + '</small></div><div>' + (s.say ? '<q>"' + esc(s.say) + '"</q>' : '') + (s.head ? '<div class="kpr-pap"><small>' + esc(s.out || '다음 날 신문') + '</small><b>' + esc(plain(s.head) || s.head) + '</b></div>' : '') + '</div>'
      + '<div class="kpr-e">' + (s.likes != null ? '좋아요 ' + Number(s.likes).toLocaleString('ko-KR') : (s.sc ? '<span class="' + c + '">' + esc(s.sc) + (s.res === 'W' ? ' 승' : s.res === 'L' ? ' 패' : ' 무') + '</span>' : '') + '<small>민심 ' + sg(s.mood) + '</small>') + '</div></div>';
  }
  function page(d, x) {
    css(); X = x;
    var top = hero(d, x.open), S = said(), n = UI.all ? 40 : 4, K = Object.keys(TN).filter(function (k) { return x.t[k]; }).sort(function (a, b) { return x.t[b] - x.t[a]; }), tot = K.reduce(function (a, k) { return a + x.t[k]; }, 0);
    var big = x.mine.filter(function (e) { return e.kind === 'pre' && e.done && e.verdict && /bold|provoke/.test(e.tone); }), won = big.filter(function (e) { return e.vmood > 0; }).length, lost = big.filter(function (e) { return e.vmood < -1; }).length;
    if (!x.open.length && !S.length && !tot) return Y.modPiece('empty', 'page', ['press', d]);
    var right = (tot >= 3 ? '<div class="card"><h3>나의 말투</h3>' + K.map(function (k) { return '<div class="kpr-t"><span>' + TN[k] + '</span><i><u style="width:' + Math.round(100 * x.t[k] / x.t[K[0]]) + '%"></u></i><b>' + x.t[k] + '번</b></div>'; }).join('') + '<p class="kpr-n">기자들은 지금 ' + esc(x.T[K[0]][2]) + ' 감독으로 기사를 쓰고 있어요.</p></div>' : '')
      + (big.length ? '<div class="card"><h3>큰소리친 경기</h3><b class="kpr-big">' + big.length + '번 중 ' + won + '승</b><p class="kpr-n">경기 전에 자신감이나 도발로 답한 경기예요.' + (lost ? ' ' + lost + '번은 져서 민심이 떨어졌어요.' : '') + '</p></div>' : '')
      + '<button type="button" class="kpr-l" data-nav="diary">시즌 수첩은 다이어리에서 봐요</button>';
    return '<div class="kpr">' + top + '<div class="kpr-b' + (S.length ? '' : ' kpr-1') + '"><div class="card"><h3 class="kpr-h">내가 한 말, 그 뒤' + (x.adj ? '<small>최근 회견 8번이 민심을 ' + sg(x.adj) + ' 움직였어요</small>' : '') + (S.length > 4 ? '<button type="button" class="kpr-l" data-kpra="1">' + (UI.all ? '줄이기' : '모두 보기') + '</button>' : '') + '</h3>'
      + (S.length ? S.slice(0, n).map(row).join('') : '<p class="kpr-n">회견에 답하면 다음 날 신문과 경기 결과가 여기에 나란히 쌓여요.</p>') + '</div><div class="kpr-r">' + right + '</div></div>' + x.ai + '</div>';
  }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-kprs],[data-kpra]'); if (!b) return;
    if (b.hasAttribute('data-kpra')) UI.all = !UI.all; else UI.id = b.getAttribute('data-kprs');
    if (X) X.redraw();
  });
  Y.mods.pressroom = { page: page, keep: function (id) { UI.id = id; } };
})();
