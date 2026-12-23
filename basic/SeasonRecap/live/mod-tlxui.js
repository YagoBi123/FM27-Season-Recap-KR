/* mod-tlxui.js — 선수단 › 전술 › 바꿔 보기: ✏️ 편집 + ⚖️ 두 전술 비교 (tlx-v1, lazy). Draws only; logic comes from api (YG.mods.tlx adapter).
   Reads nothing from FM, sends nothing to FM. 💾 shows only when api.canSave() (private codec on jacob's PC). */
(function () {
  var Y = window.YG || (window.YG = {}); Y.mods = Y.mods || {};
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ST = { ph: 'ip', pop: null, all: 0, msg: null };
  var css = '.tlx{display:grid;grid-template-columns:minmax(340px,500px) minmax(0,1fr);gap:12px}.tlx-c{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px;min-width:0}'
    + '.tlx h3{margin:0 0 6px;font-size:14px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.tlx h3 small{color:var(--faint);font-weight:600;font-size:11.5px}'
    + '.tlx-seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden;margin-left:auto}.tlx-seg button{border:0;border-right:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:11.5px;font-weight:800;padding:2px 9px;cursor:pointer}.tlx-seg button:last-child{border-right:0}.tlx-seg button.on{background:var(--acc);color:var(--on-acc,#fff)}'
    + '.tlx-pitch{position:relative;aspect-ratio:68/80;max-height:600px;border-radius:10px;background:linear-gradient(#1d5a37,#184d2f);border:2px solid #2f7a4d;overflow:hidden}.tlx-pitch:before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1.5px solid rgba(255,255,255,.25)}'
    + '.tlx-bx{position:absolute;left:28%;right:28%;height:13%;border:1.5px solid rgba(255,255,255,.25)}.tlx-bx.t{top:-2px;border-top:0}.tlx-bx.b{bottom:-2px;border-bottom:0}'
    + '.tlx-p{position:absolute;transform:translate(-50%,-50%);text-align:center;width:22%;max-width:118px;cursor:pointer;z-index:1}.tlx-p i.d{display:grid;place-items:center;width:26px;height:26px;margin:0 auto 2px;border-radius:50%;background:#fff;color:#152;font:normal 900 10.5px/1 inherit;border:3px solid var(--acc)}'
    + '.tlx-p b{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:rgba(8,13,20,.8);color:#fff;border-radius:6px;padding:0 6px;font-size:12px}'
    + '.tlx-r{display:flex;gap:3px;justify-content:center;flex-wrap:wrap;margin-top:2px}.tlx-r em{font-style:normal;font-size:10.5px;font-weight:800;border-radius:5px;padding:0 5px;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}'
    + '.tlx-r .ip{background:rgba(70,50,8,.85);color:#ffe7a8;border:1px solid var(--uic3_17_1,#f2c14e)}.tlx-r .oop{background:rgba(14,36,70,.85);color:#d6e7ff;border:1px solid var(--uic9_15_1,#7fb4ff)}.tlx-pitch.m-ip .oop,.tlx-pitch.m-oop .ip{display:none}'
    + '.tlx-p.ch i.d{border-color:var(--ok);box-shadow:0 0 0 4px rgba(98,208,143,.35)}.tlx-p.sel{z-index:2}.tlx-p.sel i.d{border-color:#fff;box-shadow:0 0 0 5px rgba(var(--acc-rgb),.55)}'
    + '.tlx-pop{position:absolute;z-index:5;width:250px;max-height:72%;overflow:auto;background:var(--panel);border:1px solid var(--acc);border-radius:10px;padding:8px 10px;box-shadow:0 8px 24px rgba(0,0,0,.5);text-align:left}.tlx-pop h4{margin:0;font-size:12.5px}.tlx-pop p{margin:2px 0 4px;font-size:11.5px;color:var(--muted)}'
    + '.tlx-pop>button{display:grid;grid-template-columns:1fr 44px;width:100%;gap:4px;padding:3px 0;border:0;border-top:1px solid var(--line);background:none;color:var(--ink);font-size:12px;text-align:left;cursor:pointer}.tlx-pop>button:hover{color:var(--acc)}.tlx-pop>button.now{color:var(--acc);font-weight:800}.tlx-pop>button span:last-child{text-align:right;color:var(--muted)}.tlx-pop>button span.hi{color:var(--ok);font-weight:800}'
    + '.tlx-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11.5px;color:var(--muted);margin-top:6px}'
    + '.tlx-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px}.tlx-sum div{background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:6px 9px;font-size:11.5px;color:var(--muted)}.tlx-sum b{display:block;font-size:15px;color:var(--ink)}.tlx-sum b.ok{color:var(--ok)}.tlx-sum b.w{color:var(--warn)}'
    + '.tlx-cols{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tlx-g{font-size:11.5px;font-weight:900;color:var(--faint);margin:6px 0 2px}'
    + '.tlx-ti{display:grid;grid-template-columns:minmax(72px,96px) minmax(0,1fr) minmax(70px,120px);gap:6px;align-items:center;padding:4px 0;border-top:1px solid var(--line);font-size:12.5px}.tlx-ti>span{color:var(--muted);font-weight:700}'
    + '.tlx-ti select{min-width:0;max-width:100%;height:26px;border-radius:7px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:12px}.tlx-ti.ch select{border-color:var(--ok);color:var(--ok)}.tlx-ti s{color:var(--faint);font-size:11px;margin-right:4px}'
    + '.tlx-bar{position:relative;height:16px;background:var(--soft);border-radius:5px;overflow:hidden;font-size:10.5px;font-weight:800}.tlx-bar u{position:absolute;left:0;top:0;bottom:0;background:rgba(98,208,143,.35)}.tlx-bar.lo u{background:rgba(240,181,74,.3)}.tlx-bar span{position:relative;padding-left:5px;line-height:16px;white-space:nowrap}'
    + '.tlx-act{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px}.tlx-act button{border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:8px;padding:5px 10px;font-weight:800;font-size:12px;cursor:pointer}.tlx-act button.pri{background:var(--acc);color:var(--on-acc,#fff);border-color:var(--acc)}.tlx-act button:disabled{opacity:.45;cursor:default}'
    + '.tlx-note{margin:6px 0 0;font-size:11.5px;color:var(--muted)}.tlx-msg{margin:6px 0 0;font-size:12px;font-weight:700}.tlx-msg.ok{color:var(--ok)}.tlx-msg.bad{color:var(--warn)}.tlx-ref{display:inline-block;font-size:11px;font-weight:800;border:1px dashed var(--line);border-radius:6px;padding:0 6px;color:var(--muted);background:none;cursor:pointer}'
    + '.tlx-cmp{display:grid;align-items:start;grid-template-columns:minmax(300px,420px) minmax(0,1fr) minmax(300px,420px);gap:12px}.tlx-cmp .tlx-pitch{max-height:none;aspect-ratio:68/104}.tlx-cmp .tlx-p{width:18.5%}.tlx-cmp .tlx-p i.d{width:20px;height:20px;font-size:9.5px;border-width:2px}.tlx-cmp .tlx-p b{font-size:10.5px}.tlx-cmp .tlx-r em{font-size:9.5px}'
    + '.tlx-hd{display:flex;justify-content:space-between;align-items:baseline;gap:6px;margin-bottom:6px}.tlx-hd select{min-width:0;max-width:62%;height:28px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:12.5px}.tlx-hd small{color:var(--faint);font-size:11.5px}'
    + '.tlx-dr{display:grid;grid-template-columns:minmax(96px,150px) minmax(0,1fr) 18px minmax(0,1fr);gap:6px;padding:4px 0;border-top:1px solid var(--line);font-size:12.5px;align-items:center}.tlx-dr>span:first-child{color:var(--faint);font-weight:900;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tlx-dr .b{color:var(--ok);font-weight:800}.tlx-dr .ar{color:var(--faint);text-align:center}.tlx-dr.same .b{color:var(--ink);font-weight:600}'
    + '.tlx-mm{display:grid;grid-template-columns:110px minmax(0,1fr);gap:8px;align-items:center;font-size:12px;padding:3px 0}.tlx-say{margin-top:8px;padding:7px 9px;background:var(--soft);border-radius:8px;font-size:12px;line-height:1.5}'
    + '.tlx-c.win{border-color:var(--ok)}@media(max-width:1700px){.tlx-cmp{grid-template-columns:1fr 1fr}.tlx-cmp>.tlx-mid{grid-column:1/-1;order:3}.tlx-cmp .tlx-pitch{aspect-ratio:68/80}}@media(max-width:1100px){.tlx{grid-template-columns:1fr}}';
  function pct(p, lab) { if (p == null) return '<div class="tlx-bar"><span style="color:var(--faint)">—</span></div>'; return '<div class="tlx-bar' + (p < 50 ? ' lo' : '') + '"><u style="width:' + Math.max(0, Math.min(100, p)) + '%"></u><span>' + E(lab || (p + '%')) + '</span></div>'; }
  function pitch(m, opt) {
    opt = opt || {}; var ph = opt.ph || 'both';
    return '<div class="tlx-pitch' + (ph === 'ip' ? ' m-ip' : ph === 'oop' ? ' m-oop' : '') + '"><div class="tlx-bx t"></div><div class="tlx-bx b"></div>'
      + (m.slots || []).map(function (s) {
        var x = ph === 'oop' && s.ox != null ? s.ox : s.x, y = ph === 'oop' && s.oy != null ? s.oy : s.y; y = Math.max(8, Math.min(91, 9 + (y - 11) * 1.06)); var show = opt.roles === 'diff' ? !!(opt.dk && opt.dk[s.key]) : opt.roles !== false;
        return '<div class="tlx-p' + (s.changed ? ' ch' : '') + (opt.sel === s.key ? ' sel' : '') + '"' + (opt.click ? ' data-tlxs="' + E(s.key) + '"' : '') + ' style="left:' + x + '%;top:' + y + '%" title="' + E(s.name) + '"><i class="d">' + E(s.num || '') + '</i><b>' + E(s.name || s.key) + '</b>'
          + (show ? '<div class="tlx-r">' + (s.ipRole ? '<em class="ip">' + E(s.ipRole) + '</em>' : '') + (s.oopRole && !opt.mini ? '<em class="oop">' + E(s.oopRole) + (s.oopGuess ? '?' : '') + '</em>' : '') + '</div>' : '') + '</div>';
      }).join('') + (opt.pop || '') + '</div>';
  }
  function popHtml(api, m) {
    if (!ST.pop) return ''; var s = (m.slots || []).filter(function (x) { return x.key === ST.pop.k; })[0]; if (!s) return '';
    var ph = ST.pop.ph, list = api.roleOptions(s.key, ph) || [], sy = ph === 'oop' && s.oy != null ? s.oy : s.y, sx = ph === 'oop' && s.ox != null ? s.ox : s.x, py = 9 + (sy - 11) * 1.06, top = py > 50 ? 'bottom:' + (100 - py + 7) + '%' : 'top:' + (py + 7) + '%', side = sx > 50 ? 'right:' + Math.max(2, 100 - sx - 8) + '%' : 'left:' + Math.max(2, sx - 8) + '%';
    return '<div class="tlx-pop" style="' + top + ';' + side + '"><h4>' + E(s.name) + ' · ' + (ph === 'ip' ? '공 있을 때' : '공 없을 때') + ' 역할</h4>' + (list.some(function (o) { return !o.now && (o.pct != null || o.tag); }) ? '<p>옆 숫자 = FMAX 27.2 상위 전술에서 쓴 비율·횟수</p>' : '<p>이 자리는 27.2 상위 전술 자료가 없어요</p>')
      + '<div class="tlx-seg" style="margin:0 0 4px"><button type="button" data-tlxph2="ip" class="' + (ph === 'ip' ? 'on' : '') + '">공 있을 때</button><button type="button" data-tlxph2="oop" class="' + (ph === 'oop' ? 'on' : '') + '">없을 때</button></div>'
      + (list.length ? list.map(function (o) { return '<button type="button" data-tlxrole="' + E(o.role) + '" class="' + (o.now ? 'now' : '') + '"><span>' + E(o.label) + '</span><span class="' + (o.pct >= 50 ? 'hi' : '') + '">' + (o.now ? '지금' : o.pct != null ? o.pct + '%' : E(o.tag || '')) + '</span></button>'; }).join('') : '<p>이 자리에서 고를 역할 자료가 없어요</p>')
      + '<p style="margin-top:4px">FM 자리 규칙 밖 역할은 안 보여요 · Esc 닫기</p></div>';
  }
  function tiRows(list) {
    return list.map(function (t) {
      var ch = t.was != null && t.was !== t.v;
      return '<div class="tlx-ti' + (ch ? ' ch' : '') + '"><span>' + E(t.k) + '</span><span>' + (ch ? '<s>' + E(t.was) + '</s>' : '') + (t.opts && t.opts.length ? '<select data-tlxti="' + E(t.k) + '">' + t.opts.map(function (o) { return '<option' + (o === t.v ? ' selected' : '') + '>' + E(o) + '</option>'; }).join('') + '</select>' : '<b>' + E(t.v) + '</b>') + '</span>' + pct(t.pct, t.pct != null ? (t.top && t.top !== t.v ? '상위: ' + t.top + ' ' : '✓ 상위와 같음 ') + t.pct + '%' : '') + '</div>';
    }).join('');
  }
  function msg() { return ST.msg ? '<p class="tlx-msg ' + (ST.msg.ok ? 'ok' : 'bad') + '">' + E(ST.msg.t) + '</p>' : ''; }
  function edit(el, api) {
    var m = api.model() || { slots: [], ti: [] }, sm = api.summary ? api.summary() : {}, can = !!(api.canSave && api.canSave());
    var ip = (m.ti || []).filter(function (t) { return t.grp === 'ip'; }), oop = (m.ti || []).filter(function (t) { return t.grp !== 'ip'; });
    el.innerHTML = '<div class="tlx" data-tlxroot="edit"><div class="tlx-c"><h3>' + E(m.title || 'FM 전술에서 시작') + ' <small>' + E((m.form || '') + (m.mentality ? ' · ' + m.mentality : '')) + '</small><span class="tlx-seg">' + [['ip', '공 있을 때'], ['oop', '공 없을 때']].map(function (x) { return '<button type="button" data-tlxph="' + x[0] + '" class="' + (ST.ph === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span></h3>'
      + pitch(m, { ph: ST.ph, click: 1, sel: ST.pop && ST.pop.k, pop: popHtml(api, m) })
      + '<div class="tlx-leg"><span style="color:var(--uic3_17_1,#f2c14e)">■ 공 있을 때</span><span style="color:var(--uic9_15_1,#7fb4ff)">■ 없을 때</span><span style="color:var(--ok)">● 바꾼 자리</span><span>? = FM이 안 알려 줘서 추정</span><span>자리 눌러 역할 바꾸기</span></div></div>'
      + '<div class="tlx-c"><h3>팀 지침 <small>FM 순서 · 막대 = FMAX 27.2 상위 50개 중 같은 선택 비율</small>' + (api.toMeta ? '<button type="button" class="tlx-ref" style="margin-left:auto" data-tlxa="toMeta">🔥 27.2 메타 표</button>' : '') + '</h3>'
      + '<div class="tlx-sum"><div>바뀐 것<b class="ok">' + E(sm.changes != null ? sm.changes + '개' : '—') + '</b></div><div>27.2 메타와 닮음<b>' + E(sm.meta || '—') + '</b></div><div>익숙함 영향<b class="' + (/↓/.test(sm.fam || '') ? 'w' : '') + '">' + E(sm.fam || '—') + '</b></div><div>되돌리기<b>' + (sm.undo ? 'Ctrl+Z' : '—') + '</b></div></div>'
      + '<div class="tlx-cols"><div><div class="tlx-g">공 소유 시</div>' + tiRows(ip) + '</div><div><div class="tlx-g">공 미소유 시</div>' + tiRows(oop) + '</div></div>' + (m.tiMore ? '<button type="button" class="tlx-ref" style="margin-top:6px" data-tlxa="tiAll">' + (m.tiMore > 0 ? '팀 지침 ' + m.tiMore + '개 더 보기' : '자주 쓰는 것만 보기') + '</button>' : '')
      + '<div class="tlx-act"><button type="button" data-tlxa="undo"' + (sm.undo ? '' : ' disabled') + '>↩ 되돌리기</button><button type="button" data-tlxa="redo"' + (sm.redo ? '' : ' disabled') + '>↪</button><button type="button" data-tlxa="reset">FM 전술로 리셋</button><button type="button" data-tlxa="keepB" title="비교 탭 B 자리에 지금 편집안을 담아 둬요">B안으로 담기</button><button type="button" data-tlxa="toCmp">⚖️ 비교로 보내기</button>'
      + (can ? '<button type="button" class="pri" data-tlxa="saveE">💾 .fmf 파일로 저장</button>' : '') + (api.score ? '<button type="button" class="tlx-ref" data-tlxa="score" title="야고비 연구소 자체 2D 장면 점수 · FM 경기 결과 아님">참고 · 2D 모의' + (sm.score != null ? ' ' + E(sm.score) : '') + '</button>' : '') + '</div>'
      + (can ? '<p class="tlx-note">💾 FM 전술 폴더에 \'야고비 …\' 이름으로 새 파일만 저장해요 → FM 전술 화면 › 불러오기 › <b>빈 칸</b>에 넣기. 세트피스는 원래 전술 그대로.</p>' : '<p class="tlx-note">FM에 바로 넣으려면 <b>⚡ 원터치</b> 파일(계획 탭)을 가져가 바뀐 줄만 고치면 돼요. 야고비는 FM을 바꾸지 않아요.</p>') + msg() + '</div></div>';
  }
  function compare(el, api) {
    var P = api.pair() || {}, A = P.A || { slots: [] }, B = P.B || { slots: [] }, d = (api.diff() || []), can = !!(api.canSave && api.canSave()), ch = (api.choices ? api.choices() : []);
    var dk = {}; (A.slots || []).forEach(function (s) { var o = (B.slots || []).filter(function (x) { return x.key === s.key; })[0]; if (!o || o.ipRole !== s.ipRole || o.oopRole !== s.oopRole || o.x !== s.x || o.y !== s.y) dk[s.key] = 1; });
    var rows = d.filter(function (r) { return r.a !== r.b; }), n = rows.filter(function (r) { return !r.unk; }).length, gs = [];
    rows.forEach(function (r) { if (gs.indexOf(r.grp) < 0) gs.push(r.grp); });
    var sel = function (w, cur) { return ch.length ? '<select data-tlxpick="' + w + '">' + ch.map(function (c) { return '<option value="' + E(c.id) + '"' + (c.id === cur ? ' selected' : '') + '>' + E(c.label) + '</option>'; }).join('') + '</select>' : '<b>' + E(w === 'A' ? A.title : B.title) + '</b>'; };
    var side = function (w, m, win) { return '<div class="tlx-c' + (win ? ' win' : '') + '"><div class="tlx-hd">' + sel(w, m.id) + '<small>' + E((m.form || '') + (m.mentality ? ' · ' + m.mentality : '')) + '</small></div>' + pitch(m, { ph: 'ip', roles: 'diff', dk: dk, mini: 1 }) + '<p class="tlx-note" style="margin:4px 0">역할 칩 = 둘이 다른 자리만</p><div class="tlx-mm"><span>27.2 메타와 닮음</span>' + pct(m.metaPct, m.meta || '') + '</div>' + (m.rec ? '<div class="tlx-mm"><span>내 성적</span><b style="font-size:12px">' + E(m.rec) + '</b></div>' : '') + (m.score != null ? '<div class="tlx-mm"><span title="야고비 연구소 자체 2D 장면 점수 · FM 경기 결과 아님">참고 · 2D 모의</span><b style="font-size:12px">' + E(m.score) + '</b></div>' : '') + '</div>'; };
    el.innerHTML = '<div class="tlx-cmp" data-tlxroot="cmp">' + side('A', A, A.metaPct > B.metaPct) + '<div class="tlx-c tlx-mid"><h3>다른 점 ' + n + '개 <small>같은 선수 · 자리별' + (rows.length > n ? ' · FM이 값을 안 준 지침 ' + (rows.length - n) + '개는 맨 아래' : '') + '</small></h3>'
      + (rows.length ? gs.map(function (g) { return '<div class="tlx-g">' + E(g) + '</div>' + rows.filter(function (r) { return r.grp === g; }).map(function (r) { return '<div class="tlx-dr' + (r.a === r.b ? ' same' : '') + '"><span title="' + E(r.k) + '">' + E(r.k) + '</span><span>' + E(r.a) + '</span><span class="ar">' + (r.a === r.b ? '=' : '→') + '</span><span class="b">' + E(r.b) + '</span></div>'; }).join(''); }).join('') : '<p class="tlx-note">두 전술이 같아요</p>')
      + (api.say ? '<div class="tlx-say">💬 <b>비서:</b> ' + E(api.say()) + '</div>' : '')
      + '<div class="tlx-act"><button type="button" data-tlxa="swap">A ↔ B 바꾸기</button><button type="button" data-tlxa="bEdit">B를 편집으로</button>' + (can ? '<button type="button" class="pri" data-tlxa="saveB">💾 B를 .fmf로 저장</button>' : '') + (api.score ? '<button type="button" class="tlx-ref" data-tlxa="score" title="야고비 연구소 자체 2D 장면 점수 · FM 경기 결과 아님">참고 · 2D 모의</button>' : '') + '</div>' + msg() + '</div>' + side('B', B, B.metaPct > A.metaPct) + '</div>';
  }
  // one delegated handler per root; host passes redraw()
  function bind(el, api, redraw) {
    if (el._tlx) { el._tlx.api = api; el._tlx.redraw = redraw; return; }
    var H = el._tlx = { api: api, redraw: redraw };
    el.addEventListener('click', function (e) {
      var a = H.api, t = e.target, b;
      if ((b = t.closest('[data-tlxph]'))) { ST.ph = b.getAttribute('data-tlxph'); ST.pop = null; return H.redraw(); }
      if ((b = t.closest('[data-tlxph2]'))) { if (ST.pop) ST.pop.ph = ST.ph = b.getAttribute('data-tlxph2'); return H.redraw(); }
      if ((b = t.closest('[data-tlxrole]'))) { if (ST.pop) a.setRole(ST.pop.k, ST.pop.ph, b.getAttribute('data-tlxrole')); ST.pop = null; ST.msg = null; return H.redraw(); }
      if ((b = t.closest('[data-tlxs]'))) { var k = b.getAttribute('data-tlxs'); ST.pop = ST.pop && ST.pop.k === k ? null : { k: k, ph: ST.ph }; return H.redraw(); }
      if ((b = t.closest('[data-tlxa]'))) {
        var w = b.getAttribute('data-tlxa'); ST.msg = null;
        if (w === 'undo') a.undo(); else if (w === 'redo') a.redo(); else if (w === 'reset') a.resetToFM(); else if (w === 'swap') a.swap(); else if (a[w]) a[w]();
        if (w === 'saveE' || w === 'saveB') { b.disabled = true; Promise.resolve(a.save(w === 'saveB' ? 'B' : 'E')).then(function (r) { ST.msg = { ok: !!(r && r.ok), t: r && r.ok ? '저장했어요 · FM 전술 화면 › 불러오기 › 빈 칸에 \'' + (r.name || '야고비 …') + '\'' + (r.note || '') : '저장 못 했어요 · ' + ((r && r.msg) || '이유 모름') }; H.redraw(); }, function (er) { ST.msg = { ok: false, t: '저장 못 했어요 · ' + (er && er.message || er) }; H.redraw(); }); return; }
        return H.redraw();
      }
      if (ST.pop && !t.closest('.tlx-pop')) { ST.pop = null; H.redraw(); }
    });
    el.addEventListener('change', function (e) { var t = e.target, a = H.api; if (t.matches('[data-tlxti]')) { a.setTI(t.getAttribute('data-tlxti'), t.value); ST.msg = null; H.redraw(); } else if (t.matches('[data-tlxpick]') && a.pick) { a.pick(t.getAttribute('data-tlxpick'), t.value); H.redraw(); } });
    if (bind.k) return; bind.k = 1;   // one key handler for every root
    document.addEventListener('keydown', function (e) {
      var el = [].filter.call(document.querySelectorAll('[data-tlxroot="edit"]'), function (r) { return r.offsetParent; })[0]; el = el && el.parentNode; var H = el && el._tlx; if (!H) return;
      if (e.key === 'Escape' && ST.pop) { ST.pop = null; H.redraw(); return; }
      var f = document.activeElement; if (f && /INPUT|TEXTAREA|SELECT/.test(f.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); H.api.undo(); H.redraw(); } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); H.api.redo(); H.redraw(); }
    });
  }
  // ── glue: YG.mods.tlx (GPT logic) → the small api above. One state per career; edit model persists as slot A, 'B안으로 담기' as slot B.
  var G = null, XY = null;
  function xyMap(B) {
    if (XY) return XY; XY = {}; var F = (Y.mods.tactic && Y.mods.tactic.FORMS) || {};
    Object.keys(F).forEach(function (f) { try { B.slotsOf(f).forEach(function (s) { if (!XY[s.id]) XY[s.id] = { x: s.x, y: s.y, lab: s.lab }; }); } catch (e) { } });
    return XY;
  }
  function spot(B, pos) { var p = pos && B.fmPos(pos), m = xyMap(B); return p && m[p.row + '_' + p.lane] || null; }
  function view(X, t, base, id, title) {
    var B = Y.mods.tactic.tlx, bs = {}; ((base && base.slots) || []).forEach(function (s) { bs[s.key] = s; });
    var fm = G && G.fm, fmXY = fm ? fm.slots.map(function (s) { var p = spot(B, s.ipPos) || {}; return { n: s.name, x: p.x, y: p.y }; }) : [], nm = {};
    if (t && t.slots && fmXY.length && t.slots.some(function (s) { return !s.name; })) {   // a file's spots get the nearest FM man, closest pairs first
      var pr = []; t.slots.forEach(function (s, i) { var p = spot(B, s.ipPos); if (p) fmXY.forEach(function (f, j) { if (f.n && f.x != null) pr.push([(f.x - p.x) * (f.x - p.x) + (f.y - p.y) * (f.y - p.y) * 1.6, i, j]); }); });
      pr.sort(function (a, b) { return a[0] - b[0]; }); var ui = {}, uj = {}; pr.forEach(function (q) { if (ui[q[1]] || uj[q[2]]) return; ui[q[1]] = uj[q[2]] = 1; nm[q[1]] = fmXY[q[2]].n; });
    }
    var slots = ((t && t.slots) || []).map(function (s, i) {
      var p = spot(B, s.ipPos) || xyMap(B)[s.key] || { x: 50, y: 50, lab: '' }, o = spot(B, s.oopPos), b = bs[s.key], name = s.name || nm[i];
      return { key: s.key, name: name || s.ipPos || s.key, num: p.lab || '', x: p.x, y: p.y, ox: o ? o.x : null, oy: o ? o.y : null,
        ipRole: s.ipRole ? X.roleLabel(s.ipRole) : '', oopRole: s.oopRole ? X.roleLabel(s.oopRole) : '', oopGuess: !!s.oopGuess,
        changed: !!(b && (b.ipRole !== s.ipRole || b.oopRole !== s.oopRole)) };
    });
    var mm = X.metaMatch(t), mp = mm.of ? Math.round(mm.hit / mm.of * 100) : null;
    return { id: id, title: title || t.name || '전술', form: t.form, mentality: t.mentality, slots: slots, metaPct: mp, meta: mm.of ? mm.hit + '/' + mm.of + ' 같음' : '', score: G && G.sc ? G.sc[id] : null };
  }
  function tiList(X, t, base) {
    var rows = [], hid = 0;
    X.tiFields().forEach(function (f) {
      var ops = X.tiOptions(f.field), v = (t.ti || {})[f.field] || 'FM에서 확인', was = base && base.ti ? base.ti[f.field] || 'FM에서 확인' : v, wasK = was === 'FM에서 확인' ? null : was, top = null;
      ops.forEach(function (o) { if (o.pct != null && (!top || o.pct > top.pct)) top = o; });
      var names = ops.filter(function (o) { return !o.preserveOnly; }).map(function (o) { return o.name; }); if (names.indexOf(v) < 0) names.unshift(v);
      var show = G.tiAll || top || v !== was; if (!show) { hid++; return; }
      rows.push({ k: f.name, field: f.field, grp: f.phase === 'ip' ? 'ip' : 'oop', v: v, was: wasK, opts: names, pct: top ? Math.round(top.pct) : null, top: top ? top.name : '' });
    });
    return { rows: rows, hid: hid };
  }
  function pickModel(X, id) {
    if (id === 'fm') return G.fm; if (id === 'e') return G.e; if (id === 'b') return G.b;
    var m = /^lib:(.+)$/.exec(id || ''); if (m) { G.lc = G.lc || {}; return G.lc[m[1]] || (G.lc[m[1]] = X.fromLib(m[1], Y.mods.taclib)); }
    return null;
  }
  function unk(v) { return v === '—' || v === 'FM에서 확인' || /FM에서 확인/.test(v); }
  function label(id) { var c = (G.ch || []).filter(function (x) { return x.id === id; })[0]; return c ? c.label : id; }
  function mount(el, kind, env) {
    var X = Y.mods.tlx, ck = env.ck || '';
    if (!X || !Y.mods.tactic || !Y.mods.tactic.tlx) { el.innerHTML = '<p class="empty">전술 편집 도구를 못 불러왔어요.</p>'; return; }
    if (!G || G.ck !== ck || G.mineSig !== env.mineSig) {
      var lib = Y.mods.taclib, fm = env.mine ? X.fromFM(env.mine, lib) : null;
      if (fm && !fm.slots.length) fm = null;
      if (!fm) { var k0 = lib && lib.files && (lib.files['4231m'] ? '4231m' : Object.keys(lib.files)[0]); fm = k0 ? X.fromLib(k0, lib) : null; if (fm) { fm.name = 'FM 전술을 아직 못 읽어 기본 틀'; fm._guess = 1; } }
      var old = G && G.ck === ck ? G : null, kept = old && old.eOwn ? old.e : null, slotA = kept ? null : X.loadSlot(ck, 'A');
      G = { ck: ck, mineSig: env.mineSig, fm: fm, eOwn: !!(kept || slotA), e: kept || slotA || (fm && X.fromJSON(X.toJSON(fm))), b: X.loadSlot(ck, 'B'), cmp: old ? old.cmp : null, tiAll: 0, sc: {}, codec: !!(Y.mods.fmfc) };
      if (G.e && fm && !G.e.slots.length) G.e = X.fromJSON(X.toJSON(fm));
      // tlx-guess-v1 (PC 12-23 버밍엄: FM's tactic was not read, the stand-in 4-2-3-1 was called '지금 FM 전술' and compared with its own
      //   copy: '두 전술이 같아요' while the team played 4-3-3): the stand-in is named for what it is and never spoken of as FM's tactic.
      G.guess = !!(fm && fm._guess);
      G.ch = [{ id: 'fm', label: G.guess ? '기본 틀 (FM 전술 못 읽음)' : '지금 FM 전술' }, { id: 'e', label: '✏️ 편집안' }];
      var files = (lib && lib.files) || {}; Object.keys(files).forEach(function (k) { G.ch.push({ id: 'lib:' + k, label: '⚡ ' + (files[k].name || k) }); });
      if (!G.cmp) G.cmp = { A: 'fm', B: G.b ? 'b' : 'e' };
    }
    if (G.e && G.e.name === 'FM 전술을 아직 못 읽어 기본 틀') G.e.name = '편집안';   // tlx-guess-v1b: the stand-in's name is not carried into an edit or a saved file
    if (G.b && !G.ch.some(function (c) { return c.id === 'b'; })) G.ch.splice(2, 0, { id: 'b', label: '담아 둔 B안' });
    if (!G.fm || !G.e) { el.innerHTML = '<p class="empty">전술을 읽지 못했어요. FM에서 전술 화면을 한 번 열어 주세요.</p>'; return; }
    var keep = function () { G.eOwn = true; X.saveSlot(ck, 'A', G.e); }, say = function (t, ok) { ST.msg = { ok: ok !== false, t: t }; };
    var draw = function () { try { (kind === 'cmp' ? compare : edit)(el, api); } catch (e) { Y.diag && Y.diag('tlxui', e); el.innerHTML = '<p class="empty">화면을 그리지 못했어요.</p>'; } };
    var api = {
      model: function () { var v = view(X, G.e, G.fm, 'e', G.e.name || 'FM 전술에서 시작'), tl = tiList(X, G.e, G.fm); v.ti = tl.rows; v.tiMore = G.tiAll ? -1 : tl.hid; v.title = '✏️ ' + (G.e.name || '편집안'); return v; },
      summary: function () { var mm = X.metaMatch(G.e); return { changes: X.changes(G.e, G.fm), meta: mm.hit + '/' + mm.of, fam: G.guess ? 'FM 전술을 못 읽어 알 수 없어요' : X.famHint(G.e, G.fm), undo: X.canUndo(G.e), redo: X.canRedo(G.e), score: G.sc.e != null ? G.sc.e : null }; },
      roleOptions: function (key, ph) {
        var s = G.e.slots.filter(function (x) { return x.key === key; })[0], cur = s && s[ph + 'Role'];
        return X.roleOptions(G.e, key, ph).map(function (o) { return { role: o.key, label: o.name, pct: o.pct != null ? Math.round(o.pct) : null, tag: o.count ? o.count + '번' : '', now: o.key === cur }; });
      },
      setRole: function (k, ph, r) { X.setRole(G.e, k, ph, r); delete G.sc.e; keep(); },
      setTI: function (lab, v) { var f = X.tiFields().filter(function (x) { return x.name === lab; })[0]; if (f) { X.setTI(G.e, f.field, v); delete G.sc.e; keep(); } },
      undo: function () { if (!X.canUndo(G.e)) return; X.undo(G.e); delete G.sc.e; keep(); }, redo: function () { if (!X.canRedo(G.e)) return; X.redo(G.e); delete G.sc.e; keep(); },
      resetToFM: function () { if (!X.changes(G.e, G.fm)) return; var n0 = X.canUndo(G.e); X.resetToFM(G.e); if (X.changes(G.e, G.fm)) { G.e = X.fromJSON(X.toJSON(G.fm)); say((G.guess ? '기본 틀로' : 'FM 전술로') + ' 되돌렸어요'); } else say((G.guess ? '기본 틀로' : 'FM 전술로') + ' 되돌렸어요' + (n0 || X.canUndo(G.e) ? ' · Ctrl+Z로 취소' : '')); delete G.sc.e; keep(); },
      tiAll: function () { G.tiAll = G.tiAll ? 0 : 1; },
      toMeta: function () { ST.pop = null; ST.msg = null; try { Y.mods.tactic.fold('tab:meta'); } catch (e) { } },
      keepB: function () { X.saveSlot(ck, 'B', G.e); G.b = X.loadSlot(ck, 'B'); G.cmp.B = 'b'; say('B안으로 담았어요 · ⚖️ 비교에서 골라 볼 수 있어요'); },
      toCmp: function () { G.cmp = { A: 'fm', B: 'e' }; ST.pop = null; env.go && env.go('cmp'); },
      pair: function () { var a = pickModel(X, G.cmp.A) || G.fm, b = pickModel(X, G.cmp.B) || G.e; return { A: view(X, a, null, G.cmp.A, label(G.cmp.A)), B: view(X, b, null, G.cmp.B, label(G.cmp.B)) }; },
      diff: function () { var k = [], u = []; X.diff(pickModel(X, G.cmp.A) || G.fm, pickModel(X, G.cmp.B) || G.e).forEach(function (r) { if (r.grp === '팀 지침' && (unk(r.a) || unk(r.b))) { r.unk = 1; r.grp = 'FM이 값을 안 준 지침 (모름 · 다르다는 뜻 아님)'; u.push(r); } else k.push(r); }); return k.concat(u); },
      choices: function () { return G.ch; },
      pick: function (w, id) { G.cmp[w] = id; },
      swap: function () { var t = G.cmp.A; G.cmp.A = G.cmp.B; G.cmp.B = t; },
      bEdit: function () { var b = pickModel(X, G.cmp.B); if (!b || b === G.e) { env.go && env.go('edit'); return; } var c = X.fromJSON(X.toJSON(b)); if (!c.slots.some(function (s) { return s.name; })) c.slots.forEach(function (s, i) { var v = api.pair().B.slots[i]; if (v) s.name = v.name; }); G.e = c; keep(); say('B를 편집안으로 옮겼어요 · FM 전술로 리셋하면 되돌아가요'); env.go && env.go('edit'); },
      say: function () {
        var a = pickModel(X, G.cmp.A) || G.fm, b = pickModel(X, G.cmp.B) || G.e, n = api.diff().filter(function (r) { return !r.unk; }).length, gz = G.guess && (G.cmp.A === 'fm' || G.cmp.B === 'fm') ? 'FM 전술을 아직 못 읽어서 한쪽은 기본 틀이에요. FM에서 전술 화면을 한 번 열면 지금 전술로 바뀌어요. ' : ''; if (!n) return gz ? gz + '지금은 기본 틀끼리 견준 것이라 차이가 없어요.' : '두 전술이 같아요.';
        if (gz) return gz + n + '곳이 달라요.';
        var ma = X.metaMatch(a).hit, mb = X.metaMatch(b).hit, line = n + '곳이 달라요. ';
        line += mb > ma ? 'B가 27.2 상위 전술과 ' + (mb - ma) + '개 더 닮았어요. ' : mb < ma ? 'A가 27.2 상위 전술과 ' + (ma - mb) + '개 더 닮았어요. ' : '27.2 상위 전술과 닮은 정도는 같아요. ';
        if (G.cmp.A === 'fm') line += 'FM 지금 전술에서 바꾸면 익숙함은 ' + X.famHint(b, a) + ' · ' + X.famReason(b, a);
        return line;
      },
      canSave: function () { return !!Y.mods.fmfc; },
      save: function (w) { var t = w === 'B' ? (pickModel(X, G.cmp.B) || G.e) : G.e; return X.saveFmf(t, (t.name || '') + ' ' + (t.form || ''), {}).then(function (r) { var miss = X.tiFields().filter(function (f) { return !(t.ti || {})[f.field]; }).length; if (r && r.ok && miss) r.note = ' · FM이 안 알려 준 지침 ' + miss + '개는 기본 파일 값이라 FM에서 한 번 확인해 주세요'; if (r && !r.ok && !r.msg) r.msg = { nocodec: '저장 도구가 없어요', busy: '저장 중이에요', nobase: '같은 모양의 원본 파일이 없어요', timeout: '저장 결과를 못 받았어요' }[r.why] || r.why; return r; }); },
      score: function () {
        var ids = kind === 'cmp' ? [G.cmp.A, G.cmp.B] : ['e']; say('2D 모의 계산 중…');
        var tmo = setTimeout(function () { if (ST.msg && /계산 중/.test(ST.msg.t)) { say('2D 모의를 불러오지 못했어요', false); draw(); } }, 15000);
        Y.loadMod('tlsim', function () {
          clearTimeout(tmo); var S2 = Y.mods.tlsim; if (!S2) return;
          Promise.all(ids.map(function (id) { var t = pickModel(X, id); return t ? S2.score(t) : null; })).then(function (rs) {
            rs.forEach(function (r, i) { G.sc[ids[i]] = r && r.v != null ? Math.round(r.v * 10) / 10 : '—'; }); ST.msg = { ok: true, t: '참고 · 2D 모의 · FM 경기 결과 아님' }; draw();
          }, function () { say('2D 모의를 계산하지 못했어요', false); draw(); });
        });
      }
    };
    bind(el, api, draw); draw();
  }
  Y.mods.tlxui = { css: css, edit: edit, compare: compare, bind: bind, mount: mount, st: ST };
})();
