/* 야고비 7 · 💾 예전 기록 이어 쓰기 (cid-pick-v1, PC 12-23: FM's autosave writes to other file names, and file names decided
   before cid-chain-v1 each kept a career of their own: 지갑 · 산 물건 · 카드 · 기록 looked new after a load).
   The user picks which kept career this save FILE continues. Picking changes ONE line of the file → career table
   ('yagobi.cid', '=' + file name) and reloads; no record is copied, added up, moved or deleted, and the same window
   picks the old one back. Opens from 💾 백업, and by itself once per file when a sibling career has more matches than the
   one in use; never during a match, never in the windows over FM. Loaded only when asked (app.js cpTick / mod-backup). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.cidpick)) return;
  var CID = 'yagobi.cid', KEY = 'yagobi.cidpick', SEP = '\u0002', SUF = /\s*(\(v?\d+\)|-\s*(copy|복사본))\s*$/i;
  var ST = { open: false, busy: false, t: 0 };
  function jget(k) { try { var o = JSON.parse(localStorage.getItem(k) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function jput(k, o) { try { localStorage.setItem(k, JSON.stringify(o)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // 'file name' and 'the rest' (country - start date) of a career text; the name without quotes and without ANY copy suffix
  function split(c) { c = String(c || ''); var i = c.indexOf('|'); return { nm: (i < 0 ? c : c.slice(0, i)).replace(/^"|"$/g, ''), rest: i < 0 ? '' : c.slice(i + 1).replace(/\s+/g, ' ').trim() }; }
  function base(nm) { var a = String(nm || ''), b; for (var n = 0; n < 40; n++) { b = a.replace(SUF, ''); if (b === a || !b) break; a = b; } return a.replace(/\s+/g, ' ').trim().toLowerCase(); }
  function sameFam(a, b) { var x = split(a), y = split(b); return !!x.rest && x.rest === y.rest && !!base(x.nm) && base(x.nm) === base(y.nm); }
  function sufN(c) { var a = split(c).nm, n = 0, b; while (n < 40) { b = a.replace(SUF, ''); if (b === a) break; a = b; n++; } return n; }
  function fcCanon(c) { var p = String(c).split('|'); p[0] = p[0].replace(/^"|"$/g, '').replace(SUF, '').replace(/\s+/g, ' ').trim(); return p.join('|'); }   // as mod-fanchat (wallet-v2)
  // every career id this PC keeps that belongs to the same file family as raw (same name without suffixes, same start)
  function family(raw, map, ids) {
    var out = {};
    Object.keys(map || {}).forEach(function (k) { if (k.charAt(0) === '=' && sameFam(k.slice(1), raw) && map[k]) out[map[k]] = 1; });
    (ids || []).forEach(function (id) { if (id && id.indexOf(SEP) < 0 && sameFam(id, raw)) out[id] = 1; });
    return Object.keys(out);
  }
  function storeIds() {
    var seen = {}, ks = []; try { ks = Y.store.sjKeys().concat(Y.records.names ? Y.records.names() : []); } catch (e) { }
    ks.forEach(function (k) { var m = /^yagobi\.(matches|cards)\.(.+)$/.exec(k || ''); if (m && m[2].indexOf('|') > 0) seen[m[2]] = 1; });
    try { Object.keys(Y.store.pkIdx() || {}).forEach(function (id) { if (id.indexOf(SEP) < 0) seen[id] = 1; }); } catch (e) { }
    return Object.keys(seen);
  }
  // one stored value of a career: the desk, the record shelf, then its line in the 세이브 창고 (read only)
  function parked(id) { return new Promise(function (res) { var q; try { Y.records.saves('readonly', function (st) { q = st.get(id); }).then(function () { res(q && q.result && q.result.items || null); }, function () { res(null); }); } catch (e) { res(null); } }); }
  async function readKey(k, items) {
    var v = null; try { v = localStorage.getItem(k); } catch (e) { }
    if (v == null) try { v = await Y.records.read(k, true); } catch (e) { v = null; }
    if (v == null && items && typeof items[k] === 'string') v = items[k];
    try { return v == null ? null : JSON.parse(v); } catch (e) { return null; }
  }
  // what the user needs to tell the careers apart (pure; the check script calls it)
  function sum(id, M, F, pk, ref) {
    var L = M && Array.isArray(M.list) ? M.list.filter(function (r) { return r && r.date; }) : [], last = null;
    // pick-late-v1 (PC 12-23: a picked record went 11 → 10): matches dated after the loaded save's last played one are what the
    // reload clean-up (rbTick) takes for an unsaved play-through. The row says how many, so the promise below stays true.
    var late = ref ? L.filter(function (r) { return String(r.date).slice(0, 10) > ref; }).length : 0;
    L.forEach(function (r) { if (!last || String(r.date) > String(last.date)) last = r; });
    var sh = F && F.shop, own = 0; if (sh) Object.keys(sh.own || {}).forEach(function (k) { if (sh.own[k] && !/\.base$/.test(k)) own++; });
    var club = last ? (last.mineHome != null ? (last.mineHome ? last.home : last.away) : '') : '';
    return { id: id, n: L.length, late: late, day: last ? String(last.date).slice(0, 10) : '', club: club || (pk && pk.name) || '', bal: sh ? Math.max(0, (+sh.earned || 0) - (+sh.spent || 0)) : null, own: own, at: pk && pk.at || 0, pk: !!pk, suf: sufN(id) };
  }
  async function rows(d, auto) {
    var raw = String(d.careerRaw || d.career || ''), cur = String(d.career || ''), map = jget(CID), ids = family(raw, map, storeIds()), PI = {}; try { PI = Y.store.pkIdx() || {}; } catch (e) { }
    // An unrelated name cannot pass the suffix-family rule. Only the manual
    // picker can also offer the observed predecessor and the way back.
    var prior = !auto && (jget(KEY).prior || {})[raw];
    if (prior && split(raw).rest && split(prior[0]).rest === split(raw).rest)
      [prior[0], raw].forEach(function (id) { if (!ids.includes(id)) ids.push(id); });
    if (ids.indexOf(cur) < 0) ids.push(cur);
    var d10 = function (x) { return String(x || '').slice(0, 10); }, ref = d10(d.lastMatch && d.lastMatch.done && d.lastMatch.date), r0 = d10(d.recent && d.recent[0] && d.recent[0].date);
    if (r0 > ref) ref = r0; if (!/^\d{4}-\d\d-\d\d$/.test(ref)) ref = '';
    var out = [];
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i], pk = PI[id] || null, items = pk ? await parked(id) : null;
      var r = sum(id, await readKey('yagobi.matches.' + id, items), await readKey('yagobi.fanclub.' + fcCanon(id), null), pk, id === cur ? '' : ref);
      r.cur = id === cur; if (r.cur && !r.club) r.club = String(d.club || '');
      if (r.cur || r.n || r.bal != null || r.own) out.push(r);
    }
    out.sort(function (a, b) { return (b.n - a.n) || String(b.day).localeCompare(String(a.day)); });
    return out;
  }
  // ── the choice: one line of the table, a note for after the reload, then every Yagobi window reads again ──
  function setFile(raw, id, from) {
    var map = jget(CID), S = jget(KEY); if (!raw || !id) return false;
    map['=' + raw] = id; if (!jput(CID, map)) return false;
    S.seen = S.seen || {}; S.seen[raw] = 1; S.log = S.log || {}; S.log[raw] = { from: from, to: id, at: Date.now() }; S.note = raw; jput(KEY, S);
    return true;
  }
  // pick-later-v1 (PC 12-23: '나중에', then the window came again on the same test save): FM's autosave renames the file, and '나중에'
  // was kept per file name. It is now kept for the whole file family (same name without its tails + same start), so it does not
  // open by itself again for that career. Picking a record is still kept per file, and the menu opens it any time.
  function famKey(raw) { var x = split(raw); return x.rest && base(x.nm) ? base(x.nm) + '|' + x.rest : ''; }
  function later(raw, v) { var S = jget(KEY), k = famKey(raw); S.later = S.later || {}; if (v && k) { S.later[k] = 1; jput(KEY, S); } return !!(k && S.later[k]); }
  function seen(raw, v) { var S = jget(KEY); S.seen = S.seen || {}; if (v) { S.seen[raw] = 1; jput(KEY, S); } return !!S.seen[raw]; }
  function current(d) {
    var now = Y.data && Y.data();
    return !now || (now.career === d.career && (now.careerRaw || now.career) === (d.careerRaw || d.career));
  }
  function go(d, id) {
    var raw = String(d.careerRaw || d.career || ''), cur = String(d.career || ''); if (ST.busy || !id || id === cur) return;
    if (Y.matchOn && Y.matchOn()) return;
    ST.busy = true;
    var fin = function () {
      if (!current(d) || (Y.matchOn && Y.matchOn())) { ST.busy = false; close(); return; }
      if (!setFile(raw, id, cur)) { ST.busy = false; var o = document.getElementById('cpkOut'); if (o) o.textContent = '바꾸지 못했어요 (저장 공간을 쓸 수 없어요). 아무것도 바뀌지 않았어요.'; return; }
      try { localStorage.setItem('yagobi.bk.reload', String(Date.now())); } catch (e) { }   // the windows over FM read again too
      setTimeout(function () { location.reload(); }, 250);
    };
    try { Y.records.flush().then(fin, fin); } catch (e) { fin(); }
  }
  // ── window ──
  var CSS = '#cpk{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.6);display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;padding:20px}'
    + '#cpk .cpk-b{width:860px;max-width:100%;max-height:100%;overflow:auto;background:var(--panel,#121a26);border:1px solid var(--line,#233046);border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.6);padding:24px 26px 20px;color:var(--ink,#eef2f8)}'
    + '#cpk h3{margin:0 0 6px;font-size:22px}#cpk .cpk-s{color:var(--muted,#9aa8bc);font-size:14px;line-height:1.55;margin:0 0 8px}#cpk .cpk-s b{color:var(--ink,#eef2f8)}#cpk .cpk-w{margin-bottom:16px}'
    + '#cpk .cpk-h,#cpk .cpk-r{display:grid;grid-template-columns:26px minmax(0,1fr) 84px 104px 112px;gap:10px;align-items:center}'
    + '#cpk .cpk-h{padding:0 14px 6px;color:var(--faint,#6f7b8f);font-size:13px}'
    + '#cpk .cpk-r{width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;border:1px solid var(--line,#233046);border-radius:10px;padding:12px 14px;margin:0 0 8px;background:var(--soft,#182232)}'
    + '#cpk .cpk-r:hover{border-color:rgba(var(--acc-rgb,242,173,61),.6)}#cpk .cpk-r.on{border-color:var(--acc,#f2ad3d);background:rgba(var(--acc-rgb,242,173,61),.10)}'
    + '#cpk .cpk-r:focus-visible{outline:2px solid var(--acc,#f2ad3d);outline-offset:2px}'
    + '#cpk .cpk-d{width:18px;height:18px;border-radius:50%;border:2px solid var(--faint,#6f7b8f)}#cpk .on .cpk-d{border-color:var(--acc,#f2ad3d);background:radial-gradient(var(--acc,#f2ad3d) 45%,transparent 50%)}'
    + '#cpk .cpk-n{min-width:0}#cpk .cpk-n b{font-size:16px}#cpk .cpk-n small{display:block;color:var(--muted,#9aa8bc);font-size:13px;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '#cpk .cpk-c{font-size:13px;color:var(--muted,#9aa8bc)}#cpk .cpk-c b{display:block;color:var(--ink,#eef2f8);font-size:16px;margin-top:2px;white-space:nowrap}'
    + '#cpk .cpk-t{display:inline-block;font-style:normal;font-size:12px;font-weight:700;border-radius:5px;padding:1px 7px;margin-left:8px;vertical-align:1px;background:rgba(63,191,127,.18);color:var(--ok,#3fbf7f)}#cpk .cpk-l{font-style:normal;font-weight:700;color:#e0a23a}#cpk .cpk-t.now{background:rgba(91,141,239,.2);color:#9db7e0}#cpk .cpk-t.was{background:rgba(var(--acc-rgb,242,173,61),.18);color:var(--acc,#f2ad3d)}'
    + '#cpk .cpk-safe{display:flex;gap:10px;border:1px solid rgba(63,191,127,.3);background:rgba(63,191,127,.08);border-radius:10px;padding:11px 13px;margin:12px 0 16px;font-size:14px;line-height:1.5}'
    + '#cpk .cpk-f{display:flex;gap:10px;align-items:center;justify-content:flex-end;flex-wrap:wrap}#cpk .cpk-f em{margin-right:auto;font-style:normal;color:var(--muted,#9aa8bc);font-size:13px}'
    + '#cpk .cpk-e{color:var(--muted,#9aa8bc);font-size:15px;padding:8px 0 4px}'
    + '@media (max-width:760px){#cpk .cpk-h{display:none}#cpk .cpk-r{grid-template-columns:26px minmax(0,1fr) 70px 90px}#cpk .cpk-r .cpk-c:last-child{display:none}}@media(max-width:580px){#cpk .cpk-b{padding:16px}#cpk .cpk-r{grid-template-columns:20px 1fr 2fr}#cpk .cpk-d{grid-row:1/3}#cpk .cpk-n{grid-column:2/-1;overflow-wrap:anywhere}#cpk .cpk-n small,#cpk .cpk-c b{white-space:normal;overflow-wrap:anywhere}}';
  function coin(v) { return v == null ? '–' : 'Y ' + Math.round(v / 1000).toLocaleString('ko-KR'); }
  function dayKo(s) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? m[1] + '.' + (+m[2]) + '.' + (+m[3]) : ''; }
  function whenKo(at) { if (!at) return '이 PC에 있음'; var t = new Date(at), n = new Date(), same = t.toDateString() === n.toDateString(), hm = ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2); return same ? '오늘 ' + hm : (t.getMonth() + 1) + '월 ' + t.getDate() + '일'; }
  function fileKo(id) { var s = split(id), n = sufN(id), b = s.nm; for (var i = 0; i < n; i++) b = b.replace(SUF, ''); return esc(b.trim()) + (n ? ' · 이름 뒤 꼬리 ' + n + '개' : ''); }
  function close() { var el = document.getElementById('cpk'); if (el) el.remove(); ST.open = false; ST.busy = false; if (ST.t) { clearInterval(ST.t); ST.t = 0; } document.removeEventListener('keydown', onKey, true); }
  function onKey(e) { if (e.key === 'Escape' && ST.open && !ST.busy) { e.stopPropagation(); close(); } }
  function draw(d, R, auto) {
    var raw = String(d.careerRaw || d.career || ''), was = (jget(KEY).log || {})[raw], others = R.filter(function (r) { return !r.cur; }), best = R[0];
    if (!document.getElementById('cpkCss')) { var st = document.createElement('style'); st.id = 'cpkCss'; st.textContent = CSS; document.head.appendChild(st); }
    var el = document.getElementById('cpk') || document.createElement('div'); el.id = 'cpk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '예전 기록 이어 쓰기');
    var h = '<div class="cpk-b"><h3>예전 기록 이어 쓰기</h3>';
    if (!others.length) h += '<p class="cpk-e">이 저장 파일과 이어질 다른 기록이 이 PC에 없어요. 지금 기록을 그대로 쓰고 있어요.</p><div class="cpk-f"><button type="button" class="diag-go" data-cpk="x">닫기</button></div></div>';
    else {
      h += '<p class="cpk-s">야고비는 코인 지갑 · 산 물건 · 카드 · 경기 기록을 <b>FM 저장 파일 이름</b>별로 보관해요. 자동 저장 등으로 파일 이름이 달라지면 같은 커리어도 빈 지갑과 빈 기록으로 새로 시작돼요. 예전 것은 지워지지 않고 다른 이름 밑에 그대로 있어요.</p>'
        + '<p class="cpk-s cpk-w"><b>이어 쓰기</b>는 지금 불러온 저장 파일을 아래 기록 묶음 가운데 하나에 다시 연결하는 거예요. 고른 묶음의 지갑과 기록이 다시 보여요. 두 묶음을 더하지 않고, FM 저장 파일은 건드리지 않아요.<br>같은 구단이어도 다른 커리어일 수 있으니 경기 수와 날짜를 보고 골라 주세요.</p>'
        + '<div class="cpk-h"><span></span><span>기록 묶음</span><span>치른 경기</span><span>코인 잔액</span><span>보관한 날</span></div>';
      R.forEach(function (r, i) {
        var tag = r.cur ? '<i class="cpk-t now">지금 쓰는 기록</i>' : was && was.from === r.id ? '<i class="cpk-t was">바꾸기 전 기록</i>' : r === best && r.n > 0 ? '<i class="cpk-t">경기가 가장 많아요</i>' : '';
        h += '<button type="button" class="cpk-r' + (r.cur ? ' on' : '') + '" data-cpk="r" data-i="' + i + '" aria-pressed="' + (r.cur ? 'true' : 'false') + '"><i class="cpk-d"></i>'
          + '<span class="cpk-n"><b>' + esc(r.club || d.club || '기록') + (r.day ? ' · 마지막 경기 ' + dayKo(r.day) : '') + '</b>' + tag + '<small>저장 이름 ' + fileKo(r.id) + ' · 산 물건 ' + (r.own ? r.own + '개' : '없음') + (r.late ? ' · <em class="cpk-l">지금 저장보다 뒤 경기 ' + r.late + '개</em>' : '') + '</small></span>'
          + '<span class="cpk-c">경기<b>' + r.n + '</b></span><span class="cpk-c">잔액<b>' + coin(r.bal) + '</b></span><span class="cpk-c">' + (r.cur ? '상태<b>쓰는 중</b>' : '보관<b>' + whenKo(r.at) + '</b>') + '</span></button>';
      });
      h += '<div class="cpk-safe"><span>🔒</span><span>어느 것을 골라도 지갑 · 산 물건 · 카드는 지워지지 않아요. 다만 고른 기록에 <b>지금 불러온 저장보다 뒤 날짜의 경기</b>가 있으면, 야고비는 저장하지 않은 경기로 보고 그 경기 기록을 정리해요 (FM에서 예전 저장을 불러왔을 때와 같아요). 고르지 않은 기록은 그대로 보관되고, <b>💾 기록 백업 › 예전 기록 이어 쓰기</b>에서 언제든 다시 바꿀 수 있어요. 바꾸면 야고비 화면을 한 번 다시 읽어요.</span></div>'
        + '<div class="cpk-f"><em id="cpkOut">' + (auto ? '나중에를 누르면 이 커리어에서는 저절로 다시 뜨지 않아요. 💾 기록 백업에서 언제든 열 수 있어요' : '') + '</em><button type="button" class="diag-go ghost" data-cpk="x">' + (auto ? '나중에' : '닫기') + '</button><button type="button" class="diag-go" data-cpk="go" disabled>이 기록으로 이어 쓰기</button></div></div>';
    }
    el.innerHTML = h; if (!el.parentNode) document.body.appendChild(el);
    var pick = null;
    el.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-cpk]'); if (!b) { if (e.target === el && !ST.busy) close(); return; }
      var a = b.getAttribute('data-cpk');
      if (a === 'x') { if (auto) { seen(raw, 1); later(raw, 1); } close(); return; }
      if (a === 'r') { pick = R[+b.getAttribute('data-i')]; [].forEach.call(el.querySelectorAll('.cpk-r'), function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        var g = el.querySelector('[data-cpk="go"]'); if (g) { g.disabled = !pick || pick.cur; g.textContent = pick && pick.cur ? '지금 쓰는 기록이에요' : '이 기록으로 이어 쓰기'; } return; }
      if (a === 'go' && pick && !pick.cur) { b.disabled = true; b.textContent = '바꾸는 중…'; seen(raw, 1); go(d, pick.id); }
    };
    ST.open = true; document.addEventListener('keydown', onKey, true);
    try { var f = el.querySelector('[data-cpk="x"]'); if (f) f.focus(); } catch (e) { }
    // a match began under the window: step aside without counting it as asked
    if (!ST.t) ST.t = setInterval(function () { if (ST.open && !ST.busy && Y.matchOn && Y.matchOn()) close(); }, 5000);
  }
  function open(d, auto) {
    d = d || (Y.data && Y.data()); if (!d || !d.career || ST.open || ST.busy) return Promise.resolve(false);
    if (Y.matchOn && Y.matchOn()) { if (!auto && Y.toast) Y.toast('💾', '경기가 끝난 뒤에 열 수 있어요', '예전 기록 이어 쓰기는 경기 중에는 열리지 않아요.', false); return Promise.resolve(false); }
    ST.busy = true;
    return rows(d, auto).then(function (R) {
      ST.busy = false; if (!current(d) || (Y.matchOn && Y.matchOn())) return false;
      var cur = R.filter(function (r) { return r.cur; })[0], more = R.some(function (r) { return !r.cur && r.n > (cur ? cur.n : 0); });
      if (auto && !more) return false;   // by itself only when another career of this family looks like the fuller one
      draw(d, R, !!auto); return true;
    }, function () { ST.busy = false; return false; });
  }
  // after the reload: one line saying what changed and where to change it back
  function noted(d) {
    var S = jget(KEY), raw = String(d && (d.careerRaw || d.career) || ''); if (!S.note || S.note !== raw) return;
    delete S.note; jput(KEY, S);
    try { if (Y.toast) Y.toast('💾', '이 저장이 이어 쓸 기록을 바꿨어요', '지워진 기록은 없어요. 💾 기록 백업 › 예전 기록 이어 쓰기에서 언제든 되돌릴 수 있어요.', false); } catch (e) { }
  }
  Y.mods = Y.mods || {};
  Y.mods.cidpick = { open: function (d) { return open(d, false); }, auto: function (d) { noted(d); var raw = String(d && (d.careerRaw || d.career) || ''); if (!raw || seen(raw) || later(raw)) return Promise.resolve(false);
      // the stored careers are read once per family size, not at every start
      var S = jget(KEY), n = family(raw, jget(CID), storeIds()).length; S.chk = S.chk || {}; if (S.chk[raw] === n) return Promise.resolve(false);
      return open(d, true).then(function (shown) { if (!shown && !(Y.matchOn && Y.matchOn())) { var T = jget(KEY); T.chk = T.chk || {}; T.chk[raw] = n; jput(KEY, T); } return shown; }); }, noted: noted,
    _famKey: famKey, _family: family, _sameFam: sameFam, _base: base, _sum: sum, _setFile: setFile, _rows: rows };
})();
