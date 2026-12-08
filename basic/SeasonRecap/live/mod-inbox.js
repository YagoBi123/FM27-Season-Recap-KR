/* Yagobi v5.19 — 📬 받은 편지함: FM's inbox inside Yagobi (read only).
   - Sidebar 매치데이 › 받은 편지함 (with an unread badge), a list with category filters, unread dots, time and sender.
   - Open a message to read it in full; when FM wants an answer, the answer buttons FM shows are listed (the 비서 says
     which one FM recommends). Answering still happens in FM for now; nothing here changes the game.
   Data: /api/inbox (InboxReader in the mod reads FM's inbox through the game's UI bindings). */
(function () {
  'use strict';
  // Our own small "FM" monogram for buttons that go to FM (no official logo or artwork is ever bundled).
  var YFMB = '<i class="yfm-b" aria-hidden="true">FM</i>';
  (function () { if (document.getElementById('yfm-b-css')) return; var c = document.createElement('style'); c.id = 'yfm-b-css';
    c.textContent = '.yfm-b{display:inline-flex;align-items:center;justify-content:center;font:900 9.5px/1 inherit;font-style:normal;letter-spacing:-.03em;width:20px;height:15px;border-radius:4px;margin-right:6px;vertical-align:-2px;color:#fff;background:linear-gradient(160deg,var(--uin12, #2b2f3a),var(--uin8, #11131a));box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 -2px 0 rgb(var(--acc-rgb,229 96 79))}';
    document.head.appendChild(c); })();
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var S = { d: null, st: null, open: null, filter: 'all', q: '', poll: null, busy: false, lastAsk: 0, seenRead: {} };
  var SEEN = 'yagobi.inbox.seen';

  var CATS = [
    [/선수 불만|선수 우려|선수 실망|대화 요청|면담|불만|우려|실망|약속|출전 시간|unhapp|concern|promise/i, 'player', '선수', '#f0b23c'],
    [/부상|회복|의료|injur/i, 'med', '의료', '#e5604f'],
    [/이적|제안|입찰|계약|임대|offer|bid|contract|loan/i, 'deal', '이적', '#ff8a3d'],
    [/이사회|구단주|재정|예산|board|financ/i, 'board', '이사회', '#a78bfa'],
    [/대표팀|소집|국가대표|대회|조 추첨|international/i, 'comp', '대회', '#f472b6'],
    [/조언|전술|스태프|스탭|advice/i, 'staff', '스탭 조언', '#eab308'],
    [/스카우트|스카우팅|scout/i, 'scout', '스카우트', '#2dd4bf'],
    [/훈련|training/i, 'train', '훈련', '#38bdf8'],
    [/채용|지휘봉|선임|경질|사임|부임|appoint/i, 'jobs', '채용', '#4ade80'],
    [/기자|언론|프리뷰|인터뷰|루머|헤드라인|제외|press|media|rumou?r/i, 'media', '언론', '#e879f9'],
    [/경기|상대|대진|u-?2[13]|리저브|match|fixture/i, 'match', '경기', '#60a5fa']
  ];
  function cat(i) {
    var tg = String(i.tag || '').trim(), useTag = tg.length && tg.length < 12 && !/^[\d.\-]+$/.test(tg);
    var txt = (i.why || '') + ' ' + (i.task || '') + ' ' + (i.title || '') + ' ' + (useTag ? tg : '');
    for (var k = 0; k < CATS.length; k++) if (CATS[k][0].test(txt)) return { k: CATS[k][1], l: CATS[k][2], c: CATS[k][3] };
    return { k: 'etc', l: useTag ? tg : '소식', c: '#94a3b8' };
  }
  var FILTERS = [['all', '전체'], ['unread', '안 읽음'], ['answer', '답장 필요'], ['player', '선수'], ['deal', '이적'], ['media', '언론'], ['match', '경기'], ['staff', '스탭 조언'], ['etc', '그 밖']];
  var WHY_TIP = { '선수 우려': '우려는 미루면 불만이 돼요. 빨리 대화해 주세요.', '선수 불만': '불만은 빨리 대화하는 게 좋아요.', '선수 실망': '한마디 해 주는 게 좋아요.', '대화 요청': '면담을 기다리고 있어요.', '면담 요청': '면담을 기다리고 있어요.', '약속': '약속은 기한을 꼭 지켜야 해요.', '출전 시간': '출전 시간 얘기는 불만으로 번지기 쉬워요.', '이적 제안': '제안에는 기한이 있어요.', '계약': '계약 얘기는 놓치지 마세요.' };
  function cname() { try { return Y.coachName(); } catch (e) { return '비서'; } }
  function av() { try { return Y.coachAv('sm') || ''; } catch (e) { return ''; } }
  function jos(w, a, b) { try { return Y.jos(w, a, b); } catch (e) { return w + a; } }
  function seen() { try { return Y.loadJson(SEEN, null) || {}; } catch (e) { return {}; } }
  function markSeen(id) { try { var s = seen(); s[id] = 1; var k = Object.keys(s); if (k.length > 400) k.slice(0, k.length - 400).forEach(function (x) { delete s[x]; }); Y.saveJson(SEEN, s); } catch (e) { } }
  // FM's own read state, or opened here (Yagobi doesn't mark it read in FM).
  function unread(i) { return !i.read && !seen()[i.id]; }
  function needs(i) { return (i.respond && !i.responded) || i.stop; }

  function css() {
    if (document.getElementById('yinbox-css')) return;
    var st = document.createElement('style'); st.id = 'yinbox-css';
    st.textContent = [
      '#view-inbox .ib{display:grid;grid-template-columns:minmax(330px,420px) minmax(0,1fr);gap:14px;height:calc(100vh - var(--toph,65px) - 40px);min-height:520px}',
      '#view-inbox .ib-l,#view-inbox .ib-r{background:var(--panel);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;min-height:0}',
      '#view-inbox .ib-h{padding:12px 14px 10px;border-bottom:1px solid var(--line);display:grid;gap:9px}',
      '#view-inbox .ib-t{display:flex;align-items:center;gap:10px}#view-inbox .ib-t b{font-size:16px;font-weight:900}',
      '#view-inbox .ib-t .ib-n{display:flex;gap:10px;margin-left:auto;font-size:11.5px;color:var(--muted);font-weight:700}#view-inbox .ib-t .ib-n b{font-size:12px;color:var(--ink)}#view-inbox .ib-t .ib-n .ib-w b{color:var(--uic3_16_1, #f0b23c)}#view-inbox .ib-t .ib-n .ib-u b{color:rgb(var(--acc-rgb))}',
      '#view-inbox .ib-rf{height:26px;width:26px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer;font-size:13px}',
      '#view-inbox .ib-rf.ib-spin{animation:ibspin .9s linear infinite}@keyframes ibspin{to{transform:rotate(360deg)}}',
      '#view-inbox .ib-q{height:30px;border-radius:9px;border:1px solid var(--line);background:var(--soft);color:var(--ink);padding:0 10px;font-size:12.5px;width:100%;box-sizing:border-box}',
      '#view-inbox .ib-f{display:flex;flex-wrap:wrap;gap:5px}#view-inbox .ib-f button{height:24px;padding:0 9px;border-radius:999px;border:1px solid var(--line);background:none;color:var(--muted);font-size:11.5px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;gap:5px}',
      '#view-inbox .ib-f button.ib-on{background:rgba(var(--acc-rgb),.18);border-color:rgba(var(--acc-rgb),.7);color:var(--ink)}#view-inbox .ib-f button i{font-style:normal;font-size:10.5px;opacity:.75}',
      '#view-inbox .ib-ls{overflow:auto;flex:1;scrollbar-width:thin}',
      '#view-inbox .ib-g{position:sticky;top:0;z-index:1;padding:5px 14px;font-size:10.5px;font-weight:800;color:var(--muted);background:var(--soft)}',
      '#view-inbox .ib-i{display:grid;grid-template-columns:8px minmax(0,1fr) auto;gap:2px 9px;align-items:center;padding:9px 14px 9px 10px;border-bottom:1px solid var(--line);cursor:pointer;border-left:3px solid transparent}',
      '#view-inbox .ib-i:hover{background:var(--soft)}#view-inbox .ib-i.ib-on{background:rgba(var(--acc-rgb),.1);border-left-color:rgb(var(--acc-rgb))}',
      '#view-inbox .ib-i .ib-dt{grid-row:1/3;width:7px;height:7px;border-radius:50%}#view-inbox .ib-i.ib-un .ib-dt{background:rgb(var(--acc-rgb))}',
      '#view-inbox .ib-i small{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#view-inbox .ib-i b{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;grid-column:2}#view-inbox .ib-i.ib-un b{font-weight:800}',
      '#view-inbox .ib-i .ib-tm{font-size:10.5px;color:var(--muted);font-variant-numeric:tabular-nums;font-weight:700;text-align:right}',
      '#view-inbox .ib-i .ib-ch{grid-column:3;justify-self:end}',
      '#view-inbox .chip{font-size:10px;font-weight:800;padding:2px 6px;border-radius:5px;border:1px solid currentColor;white-space:nowrap;line-height:1.2}',
      '#view-inbox .ib-i.ib-hot{border-left-color:var(--uic3_16_1, #f0b23c)}#view-inbox .ib-i .ib-fl{color:var(--uic3_16_1, #f0b23c);font-weight:800}',
      '#view-inbox .ib-e{padding:40px 20px;text-align:center;color:var(--muted);font-size:13px;line-height:1.6}',
      '#view-inbox .ib-r .ib-rh{padding:16px 20px 14px;border-bottom:1px solid var(--line);display:grid;gap:8px}',
      '#view-inbox .ib-r .ib-rh .ib-who{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted);font-weight:700}#view-inbox .ib-r .ib-rh .ib-who b{color:var(--ink)}',
      '#view-inbox .ib-r .ib-rh .ib-who .ib-tm{margin-left:auto;font-variant-numeric:tabular-nums}',
      '#view-inbox .ib-fm{margin-left:8px;height:28px;padding:0 11px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap}#view-inbox .ib-fm:hover{border-color:rgba(var(--acc-rgb),.7)}#view-inbox .ib-fm.ib-hotbtn{background:rgba(var(--uic3_16_1r, 240, 178, 60), .16);border-color:rgba(var(--uic3_16_1r, 240, 178, 60), .7)}',
      '#view-inbox .ib-r .ib-rh h2{margin:0;font-size:19px;line-height:1.35;font-weight:900;letter-spacing:-.01em}',
      '#view-inbox .ib-r .ib-rh .ib-tags{display:flex;gap:6px;flex-wrap:wrap}#view-inbox .ib-r .ib-rh .ib-tags span{font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px;background:var(--soft)}',
      '#view-inbox .ib-r .ib-rh .ib-tags .ib-w{background:rgba(var(--uic3_16_1r, 240, 178, 60), .15);color:var(--uic3_16_1, #f0b23c)}#view-inbox .ib-r .ib-rh .ib-tags .ib-dl{background:rgba(var(--uic1_13_2r, 229, 96, 79), .14);color:var(--uic1_13_2, #e5604f)}#view-inbox .ib-r .ib-rh .ib-tags .ib-ok{background:rgba(var(--uic5_15_1r, 61, 196, 125), .14);color:var(--uic5_15_1, #3dc47d)}',
      '#view-inbox .ib-r .ib-rb{overflow:auto;flex:1;padding:16px 20px 20px;display:grid;gap:14px;align-content:start;scrollbar-width:thin}',
      '#view-inbox .ib-r .ib-bs{display:flex;gap:10px;align-items:flex-start;background:rgba(var(--uic3_16_1r, 240, 178, 60), .08);border:1px solid rgba(var(--uic3_16_1r, 240, 178, 60), .35);border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.5}#view-inbox .ib-r .ib-bs .co-av{flex:none}',
      '#view-inbox .ib-r .ib-bs b{display:block;font-size:12px;color:var(--uic3_16_1, #f0b23c)}',
      '#view-inbox .ib-r .ib-tx{font-size:14px;line-height:1.75;white-space:pre-wrap;max-width:760px}',
      '#view-inbox .ib-r .ib-an{border:1px solid var(--line);border-radius:12px;overflow:hidden;max-width:760px}',
      '#view-inbox .ib-r .ib-an h3{margin:0;padding:9px 12px;font-size:12px;font-weight:800;color:var(--muted);background:var(--soft);display:flex;justify-content:space-between;gap:8px}',
      '#view-inbox .ib-r .ib-an li{list-style:none;display:flex;align-items:center;gap:10px;padding:9px 12px;border-top:1px solid var(--line);font-size:13px}#view-inbox .ib-r .ib-an ul{margin:0;padding:0}',
      '#view-inbox .ib-r .ib-an li small{display:block;color:var(--muted);font-size:11.5px;margin-top:1px}#view-inbox .ib-r .ib-an li.ib-off{opacity:.45}',
      '#view-inbox .ib-r .ib-an li .ib-rec{margin-left:auto;font-size:10.5px;font-weight:800;color:var(--uic5_15_1, #3dc47d);border:1px solid currentColor;border-radius:5px;padding:2px 6px;white-space:nowrap}',
      '#view-inbox .ib-r .ib-an .ib-rs{padding:9px 12px;font-size:13px;border-top:1px solid var(--line)}',
      '@media (max-width:1100px){#view-inbox .ib{grid-template-columns:1fr;height:auto}#view-inbox .ib-r{min-height:420px}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // ── nav + view ──
  function mount() {
    var subs = document.getElementById('subs');
    // Only once the mod answered: an older mod (or the basic edition) has no inbox, and then no menu entry shows.
    if (subs && S.st && !subs.querySelector('[data-view="inbox"]') && !(document.body && document.body.classList.contains('v6'))) {   // inbox-off-v1: no menu entry under 야고비 6
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sub'; b.setAttribute('data-view', 'inbox');
      b.innerHTML = '<i>📬</i><span>받은 편지함</span>';
      var after = subs.querySelector('[data-view="now"]');
      if (after && after.nextSibling) subs.insertBefore(b, after.nextSibling); else subs.appendChild(b);
      b.onclick = function () { try { Y.navGo('inbox'); } catch (e) { } };
    }
    var v = document.getElementById('view-inbox');
    if (!v) { var first = document.getElementById('view-now'); if (!first) return null; v = document.createElement('section'); v.className = 'view'; v.id = 'view-inbox'; first.parentNode.insertBefore(v, first.nextSibling); v.addEventListener('click', onClick); v.addEventListener('input', onInput); }
    return v;
  }
  function badge() {
    var b = document.querySelector('#subs .sub[data-view="inbox"]'); if (!b) return;
    var items = (S.st && S.st.items) || [], n = items.filter(unread).length, w = items.filter(function (i) { return needs(i) && !i.responded; }).length;
    var dot = b.querySelector('.nv-new');
    if (n || w) { if (!dot) { dot = document.createElement('b'); dot.className = 'nv-new'; b.appendChild(dot); } dot.textContent = w ? w : n > 99 ? '99+' : n; dot.style.background = w ? '#f0b23c' : ''; dot.title = '안 읽음 ' + n + (w ? ' · 답장 필요 ' + w : ''); }
    else if (dot) dot.remove();
  }
  function visible() { var v = document.getElementById('view-inbox'); return !!(v && v.classList.contains('on')); }

  // ── data ──
  function load(force) {
    if (S.busy) return;
    S.busy = true; S.lastAsk = Date.now(); spin(true);
    fetch('/api/inbox', force ? { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } } : { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (st) { S.busy = false; spin(false); S.missing = false; try { if (Y.xferLearn) Y.xferLearn(st); } catch (e) { } // xfer-dl-v1
        if (st && st.items) { var seenId = {}; st.items = st.items.filter(function (i) { var k = i.id || i.title; if (seenId[k]) return false; seenId[k] = 1; return true; }); } // new + unread can hold the same message
        if (st && st.items && (st.state === 'ok' || !S.st)) { S.st = st; draw(); badge(); } else if (st && !S.st) { S.st = st; draw(); }
        // a fresh read was asked: come back for it
        if (force || (st && st.state !== 'ok')) setTimeout(function () { if (visible()) load(false); }, 1600); })
      .catch(function () { S.busy = false; spin(false); S.missing = true; if (visible()) draw(); });
  }
  function spin(on) { var r = document.querySelector('#view-inbox .ib-rf'); if (r) r.classList.toggle('ib-spin', !!on); }

  // ── drawing ──
  function list() {
    var items = (S.st && S.st.items) || [], q = S.q.trim().toLowerCase();
    return items.filter(function (i) {
      if (S.filter === 'unread' && !unread(i)) return false;
      if (S.filter === 'answer' && !needs(i)) return false;
      if (S.filter !== 'all' && S.filter !== 'unread' && S.filter !== 'answer' && cat(i).k !== S.filter) return false;
      if (q && ((i.title || '') + ' ' + (i.from || '') + ' ' + (i.body || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function draw() {
    var v = mount(); if (!v) return; css();
    var items = (S.st && S.st.items) || [], L = list();
    if (S.open == null && L.length) { var first = L.filter(needs)[0] || L.filter(unread)[0] || L[0]; S.open = first.id; }
    var cur = items.filter(function (i) { return i.id === S.open; })[0];
    var counts = {}; items.forEach(function (i) { var k = cat(i).k; counts[k] = (counts[k] || 0) + 1; });
    counts.all = items.length; counts.unread = items.filter(unread).length; counts.answer = items.filter(needs).length;
    var fl = FILTERS.filter(function (f) { return f[0] === 'all' || f[0] === 'unread' || f[0] === 'answer' || counts[f[0]]; }).map(function (f) {
      return '<button type="button" data-ibf="' + f[0] + '" class="' + (S.filter === f[0] ? 'ib-on' : '') + '">' + f[1] + (counts[f[0]] ? ' <i>' + counts[f[0]] + '</i>' : '') + '</button>';
    }).join('');
    var rows = '', group = null;
    L.forEach(function (i) {
      var g = i.age || '';
      if (g !== group) { group = g; if (g) rows += '<div class="ib-g">' + esc(g) + '</div>'; }
      var c = cat(i), un = unread(i), hot = needs(i);
      rows += '<div class="ib-i' + (un ? ' ib-un' : '') + (hot ? ' ib-hot' : '') + (i.id === S.open ? ' ib-on' : '') + '" data-ibo="' + esc(i.id) + '"><span class="ib-dt"></span>'
        + '<small>' + esc(i.from || '') + (i.fromTeam ? ' · ' + esc(i.fromTeam) : '') + (hot ? ' · <span class="ib-fl">' + esc(i.why || '답장 필요') + '</span>' : '') + '</small>'
        + '<span class="ib-tm">' + esc(i.time || '') + '</span><b>' + esc(i.title || i.task || '소식') + '</b><span class="ib-ch"><span class="chip" style="color:' + c.c + '">' + esc(c.l) + '</span></span></div>';
    });
    var empty = S.missing ? '받은 편지함은 다음 야고비 업데이트(FM 재시작)부터 보여요.' : !S.st ? 'FM 받은 편지함을 읽는 중이에요…' : S.st.state === 'blocked' ? '세이브를 불러오면 받은 편지함이 보여요.' : S.st.state === 'failed' ? '받은 편지함을 읽지 못했어요. ⟳로 다시 읽어 주세요.' : items.length ? '이 조건에 맞는 메시지가 없어요.' : '받은 편지함이 비어 있어요.';
    var left = '<div class="ib-l"><div class="ib-h"><div class="ib-t"><b>📬 받은 편지함</b><span class="ib-n"><span>전체 <b>' + items.length + '</b></span><span class="ib-u">안 읽음 <b>' + counts.unread + '</b></span>' + (counts.answer ? '<span class="ib-w">답장 필요 <b>' + counts.answer + '</b></span>' : '') + '</span><button type="button" class="ib-rf' + (S.busy ? ' ib-spin' : '') + '" data-ibr="1" title="FM에서 다시 읽기">⟳</button></div>'
      + '<input class="ib-q" type="search" placeholder="보낸 사람 · 제목 · 내용 검색" value="' + esc(S.q) + '">'
      + '<div class="ib-f">' + fl + '</div></div><div class="ib-ls">' + (rows || '<div class="ib-e">' + esc(empty) + '</div>') + '</div></div>';
    var right = '<div class="ib-r">' + (cur ? reader(cur) : '<div class="ib-e">' + (items.length ? '왼쪽에서 메시지를 골라 주세요.' : esc(empty)) + '</div>') + '</div>';
    var ls = v.querySelector('.ib-ls'), keep = ls ? ls.scrollTop : 0, focus = document.activeElement && document.activeElement.classList.contains('ib-q');
    var html = '<div class="ib">' + left + right + '</div>';
    if (v._ibh !== html) { v._ibh = html; v.innerHTML = html; var ls2 = v.querySelector('.ib-ls'); if (ls2) ls2.scrollTop = keep; if (focus) { var qi = v.querySelector('.ib-q'); if (qi) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); } } }
    if (cur && unread(cur)) { markSeen(cur.id); badge(); }
  }
  function reader(i) {
    var c = cat(i), tags = '<span class="chip" style="color:' + c.c + '">' + esc(c.l) + '</span>';
    if (i.respond && !i.responded) tags += '<span class="ib-w">답장 필요</span>';
    if (i.responded) tags += '<span class="ib-ok">답장함</span>';
    if (i.deadline) tags += '<span class="ib-dl">⏰ 기한 ' + esc(i.deadline) + '</span>';
    if (i.important) tags += '<span>중요</span>';
    var tip = '';
    if (needs(i) && !i.responded) {
      var rec = (i.acts || []).filter(function (a) { return a.rec; })[0];
      tip = '<div class="ib-bs">' + av() + '<div><b>' + esc(cname()) + '</b>' + esc((i.why ? jos(i.why, '이에요', '예요') + '. ' : '') + (WHY_TIP[i.why] || (i.respond ? 'FM이 답을 기다려요.' : '한 번 확인해 주세요.')))
        + (rec ? ' FM 추천은 “' + esc(rec.t) + '”이에요.' : '') + (i.deadline ? ' 기한은 ' + esc(i.deadline) + '까지예요.' : '') + '</div></div>';
    }
    var acts = (i.acts || []);
    var ans = '';
    if (acts.length) ans = '<div class="ib-an"><h3><span>FM 답장 선택지</span><span>답장은 FM에서 해 주세요</span></h3><ul>' + acts.map(function (a) {
      return '<li class="' + (a.off ? 'ib-off' : '') + '"><div>' + esc(a.t) + (a.s ? '<small>' + esc(a.s) + '</small>' : '') + '</div>' + (a.rec ? '<span class="ib-rec">추천</span>' : '') + '</li>';
    }).join('') + '</ul></div>';
    else if (i.respond && !i.responded) ans = '<div class="ib-an"><h3><span>FM 답장</span></h3><div class="ib-rs">FM에서 이 메시지를 열어 답해 주세요.</div></div>';
    if (i.response) ans += '<div class="ib-an"><h3><span>보낸 답장</span></h3><div class="ib-rs">' + esc(i.response) + '</div></div>';
    return '<div class="ib-rh"><div class="ib-who"><b>' + esc(i.from || '보낸 사람 없음') + '</b>' + (i.fromTeam ? '<span>' + esc(i.fromTeam) + '</span>' : '') + '<span class="ib-tm">' + esc([i.age, i.time].filter(Boolean).join(' · ')) + '</span><button type="button" class="ib-fm' + (needs(i) && !i.responded ? ' ib-hotbtn' : '') + '" data-ibfm="' + esc(i.id) + '" title="FM 받은 편지함에서 이 메시지를 바로 열어요">' + YFMB + (i.respond && !i.responded ? 'FM에서 답하기' : 'FM에서 열기') + '</button></div>'
      + '<h2>' + esc(i.title || i.task || '소식') + '</h2><div class="ib-tags">' + tags + '</div></div>'
      + '<div class="ib-rb">' + tip + (Y.mods && Y.mods.kit && Y.mods.kit.dealBox && /^(deal|player)$/.test(cat(i).k) ? Y.mods.kit.dealBox(i, S.d) : '') + '<div class="ib-tx">' + esc(i.body || '내용이 없어요.') + '</div>' + ans + '</div>';
  }

  function onClick(e) {
    var o = e.target.closest('[data-ibo]'); if (o) { S.open = o.getAttribute('data-ibo'); draw(); return; }
    var f = e.target.closest('[data-ibf]'); if (f) { S.filter = f.getAttribute('data-ibf'); S.open = null; draw(); return; }
    if (e.target.closest('[data-ibr]')) { load(true); return; }
    var fm = e.target.closest('[data-ibfm]');
    if (fm) { var id = fm.getAttribute('data-ibfm'), t0 = fm.innerHTML; fm.disabled = true; fm.textContent = 'FM 여는 중…'; fmOpen(id).then(function () { setTimeout(function () { fm.disabled = false; fm.innerHTML = t0; }, 1500); }); }
  }
  function host(msg) { try { if (window.chrome && window.chrome.webview) { window.chrome.webview.postMessage(msg); return true; } } catch (e) { } return false; }
  function fmOpen(id) {
    if (Y.fmOpen) return Y.fmOpen({ id: id });
    var front = function () { try { if (Y.fmFront) Y.fmFront(); else host('pop:fm'); } catch (e) { } };
    return fetch('/api/inbox/open', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: String(id) }) }).then(function () { setTimeout(front, 350); }, front);
  }
  function onInput(e) { if (e.target.classList.contains('ib-q')) { S.q = e.target.value; clearTimeout(S.qt); S.qt = setTimeout(draw, 120); } }
  document.addEventListener('keydown', function (e) {
    if (!visible() || e.ctrlKey || e.altKey || e.metaKey) return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'j' && e.key !== 'k') return;
    var L = list(), ix = L.map(function (i) { return i.id; }).indexOf(S.open), n = ix + (e.key === 'ArrowDown' || e.key === 'j' ? 1 : -1);
    if (n < 0 || n >= L.length) return; e.preventDefault(); S.open = L[n].id; draw();
    var on = document.querySelector('#view-inbox .ib-i.ib-on'); if (on) on.scrollIntoView({ block: 'nearest' });
  });

  var wasVisible = false;
  Y.mods.inbox = {
    tick: function (d) {
      S.d = d; css(); mount();
      var lv = !!(d && d.liveMatch && d.liveMatch.match && d.liveMatch.match.live && !d.liveMatch.match.done); // ib-live-v2: no automatic read during our match
      if (!lv && !S.st && !S.missing && !S.busy && Date.now() - S.lastAsk > 20000) load(false);
      var vis = visible();
      if (vis && !wasVisible) { load(true); draw(); }
      else if (vis && !lv && Date.now() - S.lastAsk > 12000) load(false);
      else if (!vis && Date.now() - S.lastAsk > 60000 && !(d && d.liveMatch && d.liveMatch.match && d.liveMatch.match.live && !d.liveMatch.match.done)) load(false); // keeps the sidebar badge fresh (ib-live-v1: not during our match)
      wasVisible = vis;
    },
    _state: S, _draw: draw, _cat: cat
  };
  // showView only toggles the section: watch it so the list loads the moment it opens.
  try { new MutationObserver(function () { if (visible() && !wasVisible) { wasVisible = true; load(true); draw(); } else if (!visible()) wasVisible = false; }).observe(mount() || document.body, { attributes: true, attributeFilter: ['class'] }); } catch (e) { }
})();
