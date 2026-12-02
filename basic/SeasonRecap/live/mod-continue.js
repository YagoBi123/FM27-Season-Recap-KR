/* Yagobi v5.19 — ▶ 진행: FM's own Continue from Yagobi.
   - Space (outside a live match, not while typing) or the ▶ 진행 button = one FM continue step.
   - ⏩ 경기 날 / 🌙 경기 전날: keeps continuing until that day, and stops by itself when FM wants an answer or a new
     inbox item looks like it needs the manager (concerns 우려 · complaints 불만 · promises · offers · contracts · injuries ·
     board · media · meetings). The mod decides that (ContinueWrite.Judge); this page shows why it stopped.
   - After every step the 비서 sums up the day's new inbox items in a speech bubble.
   The mod sends only FM's own continue event (/api/continue). Choice of target lives in localStorage 'yagobi.cont'. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var CFG = 'yagobi.cont', LOG = 'yagobi.cont.log';
  var S = { run: false, mode: null, seqBefore: 0, poll: null, last: null, d: null, warned: 0, shownSeq: 0, menu: false };

  function cfg() { var c = Y.loadJson(CFG, null) || {}; return { target: c.target === 'eve' ? 'eve' : 'matchday' }; }
  function setTarget(t) { var c = Y.loadJson(CFG, null) || {}; c.target = t; Y.saveJson(CFG, c); }
  function jos(w, a, b) { try { return Y.jos(w, a, b); } catch (e) { return w + a; } }
  function cname() { try { return Y.coachName(); } catch (e) { return '비서'; } }
  function av() { try { return Y.coachAv('sm') || ''; } catch (e) { return ''; } }
  function liveNow(d) { try { var m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done); } catch (e) { return false; } }
  function md(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? (+m[2]) + '월 ' + (+m[3]) + '일' : ''; }
  function days(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 86400000); }
  function next(d) { var n = (d && d.next || []).filter(function (g) { return g && g.date && g.opp; })[0]; return n || null; }

  // ── CSS (own block; the theme tokens follow dark / light) ──
  function css() {
    if (document.getElementById('ycont-css')) return;
    var st = document.createElement('style'); st.id = 'ycont-css';
    st.textContent = [
      '.yct{display:inline-flex;align-items:center;gap:6px;margin-right:4px}',
      '.yct button{height:34px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:13.5px;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}',
      '.yct button:hover{border-color:rgba(var(--acc-rgb),.7)}',
      '.yct .yct-go{background:rgba(var(--acc-rgb),.18);border-color:rgba(var(--acc-rgb),.75)}',
      '.yct .yct-go kbd{font:700 10.5px/1 inherit;padding:3px 5px;border-radius:5px;background:rgba(255,255,255,.1);color:var(--muted)}',
      '.yct .yct-run{position:relative;padding-right:30px}.yct .yct-run .dd{position:absolute;right:0;top:0;bottom:0;width:26px;border-left:1px solid var(--line);display:flex;align-items:center;justify-content:center;color:var(--muted)}',
      '.yct .yct-run small{color:var(--muted);font-weight:700}',
      '.yct .yct-stop{background:rgba(229,96,79,.16);border-color:#e5604f}',
      '.yct .spin{width:12px;height:12px;border-radius:50%;border:2px solid rgba(var(--acc-rgb),.35);border-top-color:rgb(var(--acc-rgb));animation:yctspin .8s linear infinite}',
      '@keyframes yctspin{to{transform:rotate(360deg)}}',
      '.yct-menu{position:fixed;z-index:120;min-width:250px;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 18px 40px -14px #000;padding:6px}',
      '.yct-menu button{display:flex;width:100%;gap:10px;align-items:center;text-align:left;background:none;border:0;color:var(--ink);padding:9px 10px;border-radius:8px;cursor:pointer;font-size:13.5px}',
      '.yct-menu button:hover,.yct-menu button.on{background:var(--soft)}.yct-menu small{display:block;color:var(--muted);font-size:12px;margin-top:2px}',
      '.ycb{position:fixed;z-index:110;top:calc(var(--toph,65px) + 10px);right:18px;width:390px;max-width:calc(100vw - 36px);background:var(--panel);border:1px solid rgba(var(--acc-rgb),.55);border-radius:16px;box-shadow:0 20px 44px -16px #000;padding:14px 14px 12px;animation:ycbin .22s ease-out}',
      '@keyframes ycbin{from{opacity:0;transform:translateY(-8px)}}',
      '.ycb.stop{border-color:#f0b23c}.ycb .hd{display:flex;gap:10px;align-items:center}.ycb .hd .co-av{flex:none}',
      '.ycb .hd b{font-size:14.5px}.ycb .hd small{display:block;color:var(--muted);font-size:12px;margin-top:1px}.ycb .hd .x{margin-left:auto;background:none;border:0;color:var(--muted);font-size:16px;cursor:pointer;padding:4px}',
      '.ycb .say{position:relative;margin:10px 0 0;background:var(--soft);border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.5}',
      '.ycb .say:before{content:"";position:absolute;left:14px;top:-6px;border:6px solid transparent;border-top:0;border-bottom-color:var(--soft)}',
      '.ycb ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px;max-height:300px;overflow:auto}',
      '.ycb li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;padding:8px 10px;border:1px solid var(--line);border-radius:10px}',
      '.ycb li.stop{border-color:#f0b23c;background:rgba(240,178,60,.08)}',
      '.ycb li b{font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ycb li i{font-style:normal;font-size:11.5px;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(240,178,60,.18);color:#f0b23c;align-self:start}',
      '.ycb li span{grid-column:1/-1;color:var(--muted);font-size:12.5px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.ycb li em{grid-column:1/-1;font-style:normal;font-size:12px;font-weight:800;color:#e5604f}',
      '.ycb .more{color:var(--muted);font-size:12px;margin-top:6px}',
      '.ycb .act{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}.ycb .act button{height:32px;border-radius:9px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:700;padding:0 12px;cursor:pointer}',
      '.ycb .act .pri{background:rgba(var(--acc-rgb),.2);border-color:rgba(var(--acc-rgb),.7)}',
      '@media (max-width:1000px){.yct .yct-run small{display:none}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // ── header controls ──
  function ctl() {
    var box = document.getElementById('yct');
    if (!box) {
      var host = document.querySelector('.top .state'); if (!host) return null;
      box = document.createElement('span'); box.id = 'yct'; box.className = 'yct';
      var before = document.getElementById('gameDate'); host.insertBefore(box, before || host.firstChild);
      box.addEventListener('click', onClick);
    }
    return box;
  }
  function drawCtl() {
    var box = ctl(), d = S.d; if (!box) return;
    if (!d || !d.club) { box.hidden = true; return; }
    box.hidden = false;
    // In a match: one press of FM's own continue (half-time, a stoppage, after a highlight). Space stays FM's play/pause.
    if (liveNow(d)) { box.innerHTML = '<button type="button" class="yct-go" data-yct="press" title="FM의 계속 버튼을 한 번 눌러요 (하프타임 · 경기 중단 · 하이라이트 뒤)">' + (S.run ? '<span class="spin"></span>' : '') + '▶ 진행</button>'; return; }
    if (S.run) {
      var st = S.last || {}, n = st.steps || 0;
      box.innerHTML = '<button type="button" class="yct-stop" data-yct="stop" title="진행을 멈춰요"><span class="spin"></span>' + (S.mode === 'step' ? '진행 중…' : '⏹ 멈추기 <small>· ' + (n ? n + '일째' : '시작') + '</small>') + '</button>';
      return;
    }
    var nx = next(d), dd = nx ? days(d.gameDate, nx.date) : null, t = cfg().target;
    var lbl = t === 'eve' ? '🌙 경기 전날' : '⏩ 경기 날', sub = nx && dd != null ? (dd <= 0 ? '오늘' : 'D-' + dd) : '';
    box.innerHTML = '<button type="button" class="yct-go" data-yct="step" title="FM에서 계속을 한 번 눌러요 (스페이스바)">▶ 진행 <kbd>Space</kbd></button>'
      + (nx ? '<button type="button" class="yct-run" data-yct="run" title="' + esc((t === 'eve' ? '경기 전날' : '경기 날') + '까지 진행해요. 우려·불만·제안·부상처럼 확인할 소식이 오면 멈춰요') + '">' + lbl + (sub ? ' <small>' + esc(sub) + '</small>' : '') + '<span class="dd" data-yct="menu">▾</span></button>' : '');
  }
  function onClick(e) {
    var b = e.target.closest('[data-yct]'); if (!b) return;
    var k = b.getAttribute('data-yct');
    if (k === 'menu') { e.stopPropagation(); menu(b); return; }
    if (k === 'stop') { post('stop'); return; }
    if (k === 'step') { go('step'); return; }
    if (k === 'press') { go('press'); return; }
    if (k === 'run') { go(cfg().target); return; }
  }
  function menu(anchor) {
    var old = document.querySelector('.yct-menu'); if (old) { old.remove(); return; }
    var d = S.d, nx = next(d), t = cfg().target, opp = nx ? nx.opp + '전' : '다음 경기';
    var m = document.createElement('div'); m.className = 'yct-menu';
    m.innerHTML = '<button type="button" data-t="matchday" class="' + (t === 'matchday' ? 'on' : '') + '">⏩<div>경기 날까지<small>' + esc(opp) + (nx ? ' · ' + esc(md(nx.date)) : '') + ' 아침에 멈춰요</small></div></button>'
      + '<button type="button" data-t="eve" class="' + (t === 'eve' ? 'on' : '') + '">🌙<div>경기 전날까지<small>하루 전에 멈춰서 준비할 시간을 둬요</small></div></button>';
    var r = anchor.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px'; m.style.left = Math.max(8, r.right - 260) + 'px';
    document.body.appendChild(m);
    m.addEventListener('click', function (ev) { var x = ev.target.closest('[data-t]'); if (!x) return; setTarget(x.getAttribute('data-t')); m.remove(); drawCtl(); go(x.getAttribute('data-t')); });
    setTimeout(function () { document.addEventListener('click', function off(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', off); } }); }, 0);
  }

  // ── talking to the mod ──
  function go(mode) {
    if (S.run) return;
    var d = S.d; if (!d || !d.club) return;
    if (liveNow(d) && mode !== 'press') { say({ state: 'stopped', reason: '경기 중' }, true); return; }
    S.run = true; S.mode = mode; S.seqBefore = S.last && S.last.seq || 0; drawCtl();
    post(mode).then(function (j) {
      if (!j || !j.ok) throw 0;
      poll();
    }).catch(function () {
      S.run = false; drawCtl();
      if (Date.now() - S.warned > 8000) { S.warned = Date.now(); try { Y.toast('▶', '진행', '다음 야고비 업데이트(FM을 끈 뒤 설치)부터 돼요'); } catch (er) { } }
    });
  }
  function post(mode) {
    return fetch('/api/continue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: mode }) }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  function poll() {
    clearTimeout(S.poll);
    fetch('/api/continue', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (st) {
      if (!st) throw 0;
      var mine = (st.seq || 0) > S.seqBefore;
      if (mine) { S.last = st; }
      if (mine && st.state !== 'running') { S.run = false; drawCtl(); done(st); return; }
      if (mine) drawCtl();
      S.poll = setTimeout(poll, 450);
    }).catch(function () { S.poll = setTimeout(poll, 1200); });
  }
  // A page opened while a run goes on (or after F5) picks it up.
  function peek() {
    fetch('/api/continue', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (st) {
      if (!st) return; S.last = st; S.shownSeq = st.seq || 0;
      if (st.state === 'running') { S.run = true; S.mode = st.mode; S.seqBefore = (st.seq || 1) - 1; drawCtl(); poll(); }
    }).catch(function () { });
  }

  // ── the 비서's bubble ──
  var WHY_TIP = { '선수 우려': '우려는 미루면 불만이 돼요', '선수 불만': '빨리 대화하는 게 좋아요', '선수 실망': '한마디 해 주는 게 좋아요', '대화 요청': '면담을 기다리고 있어요', '면담 요청': '면담을 기다리고 있어요', '약속': '약속은 기한을 꼭 지켜야 해요', '출전 시간': '출전 시간 얘기는 불만으로 번지기 쉬워요' };
  function done(st) {
    if (S.mode === 'press' && st.state !== 'pressed' && st.reason === '경기 중') { try { Y.toast('▶', '진행', '경기 중 진행은 다음 야고비 업데이트(FM 재시작)부터 돼요'); } catch (e) { } return; }
    if (st.state === 'pressed') { try { Y.toast('▶', '진행', 'FM에서 계속을 눌렀어요'); } catch (e) { } return; }
    try { var L = Y.loadJson(LOG, null) || []; L.push({ at: Date.now(), st: st.state, r: st.reason, date: st.date, n: (st.items || []).length, items: (st.items || []).slice(0, 8) }); Y.saveJson(LOG, L.slice(-30)); } catch (e) { }
    say(st, false);
    try { if (Y.rerender) Y.rerender(); } catch (e) { }
  }
  function say(st, quick) {
    var d = S.d || {}, items = st.items || [], stops = items.filter(function (i) { return i.stop; }), nx = next(d);
    var reason = String(st.reason || ''), head = '', tip = '', isStop = st.state === 'stopped' || st.state === 'failed' || st.state === 'blocked';
    var day = st.date ? md(st.date) : '';
    if (st.state === 'blocked') head = reason || '지금은 진행할 수 없어요.';
    else if (st.state === 'arrived') head = st.mode === 'eve' ? '내일이 ' + (nx ? nx.opp + '전' : '경기') + '이에요. 오늘 준비 마무리해요 🌙' : '경기 날이에요! ' + (nx ? '오늘 ' + nx.opp + '전' + '이에요 ⚽' : '');
    else if (reason.indexOf('확인할 소식') === 0 && stops.length) {
      var f = stops[0], who = f.from || '누군가';
      head = '감독님, 여기서 멈췄어요. ' + jos(who, '이', '가') + ' 보낸 소식이에요' + (f.why ? ' (' + f.why + ')' : '') + '.';
      tip = WHY_TIP[f.why] || (f.respond ? '답장이 필요해요.' : '');
      if (f.deadline && /\d/.test(f.deadline)) tip = (tip ? tip + ' ' : '') + '기한: ' + f.deadline;
    }
    else if (reason === 'FM이 답을 기다려요') head = 'FM이 답을 기다리고 있어요' + (st.fmTask ? ': ' + st.fmTask : '') + '. FM에서 처리하면 이어서 갈게요.';
    else if (reason === '경기 중') head = '경기가 진행 중이라 멈췄어요.';
    else if (reason === '선발 명단 확인') head = '선발 명단을 확인할 차례예요. FM에서 명단을 정해 주세요.';
    else if (reason === '멈춤 요청') head = '알겠어요, 여기서 멈출게요.' + (day ? ' 오늘은 ' + day + '이에요.' : '');
    else if (reason === 'FM이 진행하지 않아요') head = 'FM이 다음 날로 넘어가지 않아요' + (st.fmReason ? ' (' + st.fmReason + ')' : '') + '. FM 화면을 한 번 봐 주세요.';
    else if (reason === '기자회견' || reason === '팀 토크' || reason === '인터뷰') head = jos(reason, '이', '가') + ' 기다리고 있어서 멈췄어요. FM에서 마치면 이어서 갈게요.';
    else if (reason === '경기') head = '경기 차례라 멈췄어요. FM에서 경기를 시작해 주세요 ⚽';
    else if (isStop) head = (reason || '멈췄어요') + (st.fmReason ? ' (' + st.fmReason + ')' : '') + '.';
    else head = items.length ? (day ? day + ' ' : '') + '새 소식 ' + items.length + '개예요.' : '새 소식은 없어요.' + (day ? ' ' + day + '로 넘어왔어요.' : '');
    if (!isStop && stops.length && st.state !== 'stopped') { var s0 = stops[0]; tip = '이건 꼭 보세요: ' + jos(s0.from || s0.title || '소식', '이', '가') + ' 보낸 ' + (s0.why || '소식') + (s0.deadline ? ' (기한 ' + s0.deadline + ')' : '') + '.'; }
    var show = items.slice().sort(function (a, b) { return (b.stop ? 1 : 0) - (a.stop ? 1 : 0); }), more = Math.max(0, show.length - 5);
    var list = show.slice(0, 5).map(function (i) {
      return '<li class="' + (i.stop ? 'stop' : '') + '"><b>' + esc(i.title || i.task || '소식') + '</b>' + (i.why && i.stop ? '<i>' + esc(i.why) + '</i>' : '<i style="visibility:hidden">·</i>')
        + '<span>' + esc((i.from ? i.from + ' · ' : '') + (i.body || '')) + '</span>' + (i.deadline ? '<em>⏰ ' + esc(i.deadline) + '</em>' : '') + '</li>';
    }).join('');
    var canGoOn = isStop && st.mode && st.mode !== 'step' && reason !== '경기 중' && st.state !== 'blocked';
    var old = document.querySelector('.ycb'); if (old) old.remove();
    var b = document.createElement('div'); b.className = 'ycb' + (isStop ? ' stop' : '');
    b.innerHTML = '<div class="hd">' + av() + '<div><b>' + esc(cname()) + '</b><small>' + (st.mode === 'step' ? '▶ 진행' : st.mode === 'eve' ? '🌙 경기 전날까지' : st.mode === 'matchday' ? '⏩ 경기 날까지' : '진행') + (st.steps ? ' · ' + st.steps + '일 진행' : '') + (day ? ' · ' + day : '') + '</small></div><button type="button" class="x" aria-label="닫기">✕</button></div>'
      + '<div class="say">' + esc(head) + (tip ? '<br><b>' + esc(tip) + '</b>' : '') + '</div>'
      + (list ? '<ul>' + list + '</ul>' : '') + (more ? '<div class="more">+ ' + more + '개 더 · FM 받은 편지함에서 볼 수 있어요</div>' : '')
      + (canGoOn ? '<div class="act"><button type="button" data-ycb="close">확인했어요</button><button type="button" class="pri" data-ycb="go">그래도 계속 ' + (st.mode === 'eve' ? '🌙' : '⏩') + '</button></div>' : '');
    document.body.appendChild(b);
    b.querySelector('.x').onclick = function () { b.remove(); };
    b.addEventListener('click', function (e) { var x = e.target.closest('[data-ycb]'); if (!x) return; b.remove(); if (x.getAttribute('data-ycb') === 'go') go(st.mode); });
    if (!isStop && !stops.length) setTimeout(function () { if (b.parentNode) { b.style.transition = 'opacity .4s'; b.style.opacity = '0'; setTimeout(function () { b.remove(); }, 450); } }, items.length ? 9000 : quick ? 4000 : 5000);
  }

  // ── Space = one step (FM's own key), outside a live match ──
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.key !== ' ') return;
    var t = e.target, tag = t && t.tagName;
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || (t && t.isContentEditable)) return;
    var d = S.d; if (!d || !d.club || liveNow(d)) return; // in a match Space is FM's play/pause (mod-subs)
    if (document.querySelector('.cc-ov, .modal, .ov-modal, dialog[open]')) return;
    e.preventDefault();
    if (S.run) { post('stop'); return; }
    go('step');
  });

  var started = false;
  Y.mods.cont = {
    tick: function (d) {
      S.d = d; css();
      if (!started) { started = true; peek(); }
      drawCtl();
    },
    go: go, _state: S, _say: say
  };
})();
