// board-web-v1 (jacob 12-22: 정보판·비서를 웹으로, W1 방송 유리판 + W2 유리 알약): the 정보판 drawn inside the
// chat window, above the fan chat. The main window owns the deck and publishes it as a short lease
// (mod-infm.js relayBoardChat); this page only turns the cards and draws. No fetch, no second window.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.chatboard) return;
  const KEY = 'yagobi.boardchat.v1', CAP = 'yagobi.capchat.v1', LOOK = 'yagobi.boardchat.look', FJ = 'yagobi.fjchat.v1';
  const TURN = 8000, STALE = 6500;
  // ov-stage-v1 (jacob 12-22 "다 따로보고싶은데" · "정보판은 화면 상단"): the same cards can be drawn by the stage window
  // (?overlay=1&st=1, mod-ovstage.js), each piece in its own spot. While that window is alive and the board's place is
  // not 'chat', this (chat) window draws nothing of it. An old Yagobi.exe never opens the stage, so the chat keeps drawing.
  const ST = typeof location !== 'undefined' && /[?&]st=1/.test(location.search || ''), WHERE = 'yagobi.stage.where', ALIVE = 'yagobi.stage.at', CAPW = 'yagobi.stage.cap';
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function stageUp(now) { const t = +get(ALIVE); return get(WHERE) !== 'chat' && t > now - 6000 && t <= now + 2000; }
  function put(el, html, cls) { if (!el) return; if (el.className !== cls) el.className = cls; if (el.__h !== html) { el.__h = html; el.innerHTML = html; } }
  let host, mid, box, raw, deck, capRaw, cap, at = 0, index = 0, key = '', leadDone = '', shown = '', timer = 0, extra = '', fjRaw, fj;

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
  function ink(c) {
    const n = parseInt(c.slice(1), 16), l = (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255;
    return l > .6 ? '#111' : '#fff';
  }

  function style() {
    const node = document.createElement('style');
    node.textContent = [
      '#ovBoard{--gold:#f6b73c;box-sizing:border-box;min-width:340px;margin:0 0 6px;font-variant-numeric:tabular-nums;color:#f4f6f9;word-break:keep-all;text-shadow:none}',
      '#ovBoard *{box-sizing:border-box}',
      '#ovBoard .cb{position:relative;display:flex;align-items:center;height:60px;overflow:hidden;background:rgba(14,18,24,.78);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-radius:14px;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),inset 0 0 0 1px rgba(255,255,255,.08)}',
      '#ovBoard.cap .cb{border-radius:14px 14px 0 0}',
      '#ovBoard .cb:before,#ovBoard .cb:after{content:"";position:absolute;top:0;bottom:0;width:38%;opacity:.7;pointer-events:none}',
      '#ovBoard .cb:before{left:0;background:linear-gradient(90deg,var(--c1),transparent)}',
      '#ovBoard .cb.duo:after{right:0;background:linear-gradient(270deg,var(--c2),transparent)}',
      '#ovBoard .cb>*{position:relative;z-index:1}',
      '#ovBoard .sd{display:flex;flex:1 1 0;min-width:0;align-items:center;gap:7px;padding:0 10px 4px;font-weight:800;font-size:13px;line-height:1.2}',
      '#ovBoard .sd.r{flex-direction:row-reverse;text-align:right}',
      '#ovBoard .sd span{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '#ovBoard .sd small{display:block;font-size:11px;font-weight:600;color:#d5dbe3}',
      '#ovBoard .cr{display:grid;place-items:center;flex:none;width:30px;height:30px;border-radius:50%;font-size:10px;font-weight:900;box-shadow:inset 0 0 0 2px rgba(255,255,255,.35);background-size:contain;background-position:center;background-repeat:no-repeat}',
      '#ovBoard .cr.img{border-radius:0;box-shadow:none;background-color:transparent!important;color:transparent}',
      '#ovBoard .md{display:flex;flex:none;flex-direction:column;align-items:center;justify-content:center;padding-bottom:4px}',
      '#ovBoard .chip{font-size:11px;font-weight:800;line-height:15px;color:#111;background:var(--gold);border-radius:9px;padding:0 8px;white-space:nowrap}',
      '#ovBoard .nm{display:flex;align-items:baseline;gap:8px;font-size:25px;font-weight:800;line-height:30px;letter-spacing:-.3px}',
      '#ovBoard .nm i{font-style:normal;font-size:12px;color:#8892a0}',
      '#ovBoard .ps{position:absolute!important;left:0;right:0;bottom:0;height:4px;display:flex;z-index:2}',
      '#ovBoard .ps i{display:block;height:100%}',
      '#ovBoard .tx{flex:1 1 0;min-width:0;padding:0 12px 3px 14px}',
      '#ovBoard .tx .chip{display:inline-block}',
      '#ovBoard .tx b{display:block;font-size:16px;font-weight:800;line-height:21px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '#ovBoard .tx small{display:block;font-size:11.5px;line-height:15px;color:#c3cad4;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '#ovBoard .rw{flex:none;max-width:44%;padding:0 12px 3px 0;font-size:11.5px;font-weight:700;line-height:16px}',
      '#ovBoard .rw div{display:flex;gap:8px;justify-content:space-between;white-space:nowrap}',
      '#ovBoard .rw div span{overflow:hidden;text-overflow:ellipsis}',
      '#ovBoard .rw .on{color:var(--gold)}',
      '#ovBoard .cc{display:flex;align-items:center;gap:10px;padding:8px 14px 9px 10px;background:rgba(14,18,24,.78);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}',
      '#ovBoard.brd .cc{border-radius:0 0 14px 14px;border-top:1px solid rgba(255,255,255,.08)}',
      '#ovBoard .cc.urgent{--gold:#ff656c}',
      '#ovBoard .cx{margin-top:6px}',
      '#ovBoard .cc>.co-av{box-sizing:border-box;display:grid;place-items:center;flex:none;width:40px!important;height:40px!important;border:2px solid var(--gold)!important;border-radius:50%!important;box-shadow:none!important;cursor:default;font-size:16px;font-weight:700;color:var(--gold)}',
      '#ovBoard .cc .k{font-size:11.5px;font-weight:800;line-height:14px;color:var(--gold)}',
      '#ovBoard .cc .t{font-size:14.5px;font-weight:600;line-height:20px;max-height:60px;overflow:hidden;overflow-wrap:anywhere}',
      // W2 유리 알약
      '#ovBoard.w2 .cb{height:46px;border-radius:23px!important;background:rgba(255,255,255,.14);backdrop-filter:blur(16px) saturate(1.3);-webkit-backdrop-filter:blur(16px) saturate(1.3);box-shadow:inset 0 0 0 1px rgba(255,255,255,.26)}',
      '#ovBoard.w2 .cb:before,#ovBoard.w2 .cb:after{display:none}',
      '#ovBoard.w2 .ps{display:none}',
      '#ovBoard.w2 .cr{width:9px;height:9px;border-radius:50%!important;box-shadow:none;background-image:none!important;font-size:0}',
      '#ovBoard.w2 .cr.img{background-color:var(--dot)!important}',
      '#ovBoard.w2 .sd{font-weight:600;padding:0 14px}',
      '#ovBoard.w2 .sd small{display:none}',
      '#ovBoard.w2 .md{flex-direction:row;gap:10px;padding:0}',
      '#ovBoard.w2 .chip{background:none;color:var(--gold);padding:0;font-size:12.5px}',
      '#ovBoard.w2 .nm{font-weight:300;font-size:23px}',
      '#ovBoard.w2 .tx{display:flex;align-items:center;gap:10px;padding:0 16px}',
      '#ovBoard.w2 .tx b{font-size:14.5px;font-weight:600}',
      '#ovBoard.w2 .tx small{display:none}',
      '#ovBoard.w2 .rw{display:none}',
      '#ovBoard.w2 .cc{margin-top:6px;border-radius:22px!important;border-top:0!important;background:rgba(255,255,255,.14);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.26)}',
      '#ovBoard.w2 .cc .t{font-weight:500}',
      '#ovBoard.w2 .cc>.co-av{width:34px!important;height:34px!important}'
    ].join('');
    // The stage's 득점 카드 box wears the same look under its own id.
    if (ST) node.textContent += node.textContent.replace(/#ovBoard/g, '#ovScorer');
    document.head.appendChild(node);
  }

  function read(k) {
    try { const v = localStorage.getItem(k); return v ? [v, JSON.parse(v)] : ['', null]; } catch (e) { return ['', null]; }
  }
  function look() { try { return localStorage.getItem(LOOK) === 'w2' ? 'w2' : 'w1'; } catch (e) { return 'w1'; } }

  function crest(logo, name, colour) {
    const c = hex(colour, '#3a4658'), src = /^(\/|data:image\/)[^"'()\s]*$/.test(logo || '') ? logo : '';
    return '<i class="cr' + (src ? ' img' : '') + '" style="--dot:' + c + ';background-color:' + c + ';color:' + ink(c) +
      (src ? ';background-image:url(&quot;' + esc(src) + '&quot;)' : '') + '">' + esc(String(name || '?').replace(/\s/g, '').slice(0, 2).toUpperCase()) + '</i>';
  }
  function count(v) { const n = parseInt(v, 10); return n > 0 ? n : 0; }

  function statHtml(c, d) {
    const t = d.tm || {}, c1 = hex(c.c1, '#35557d'), c2 = hex(c.c2, '#7d3535'), rows = c.rows || [];
    const find = k => rows.find(r => r && r.k === k) || {};
    const poss = find('점유율'), shots = find('슈팅'), any = count(shots.a) + count(shots.b) > 0;
    const mini = (p, s) => any ? '슈팅 ' + esc(s) : count(p) ? '점유 ' + esc(p) : '';
    // The chat column is narrow: a long club name keeps its first word ("레이턴 오리엔트" → "레이턴").
    const names = String(c.top || '').split(' / ').map(n => { n = n.trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; });
    return '<div class="cb duo" style="--c1:' + c1 + ';--c2:' + c2 + '">' +
      '<div class="sd">' + crest(t.lu, names[0], c1) + '<span>' + esc(names[0] || '') + '<small>' + mini(poss.a, shots.a) + '</small></span></div>' +
      '<div class="md"><span class="chip">' + esc(d.min || '') + ' · ' + esc(c.main || '') + '</span><div class="nm"><span>' + esc(c.a) + '</span><i>–</i><span>' + esc(c.b) + '</span></div></div>' +
      '<div class="sd r">' + crest(t.lt, names[1], c2) + '<span>' + esc(names[1] || '') + '<small>' + mini(poss.b, shots.b) + '</small></span></div>' +
      (poss.p >= 0 ? '<div class="ps"><i style="width:' + (+poss.p) + '%;background:' + c1 + '"></i><i style="flex:1;background:' + c2 + '"></i></div>' : '') + '</div>';
  }
  function cardHtml(c, d) {
    if (c.k === 'stat' && c.a && c.b && String(c.top || '').indexOf(' / ') > 0) return statHtml(c, d);
    // A list card already shows its figures in the rows; its headline is the card's name.
    if (c.key === 'tired' && c.rows && c.rows.length) c = Object.assign({}, c, { main: c.top, top: '', sub: '' });
    const c1 = hex(c.c1, '#35557d'), pair = c.a && c.b ? '  ' + c.a + ' – ' + c.b : '';
    let top = String(c.top || '').split('·').map(s => s.trim()).filter(s => s && s !== c.tag && String(c.main || '').indexOf(s) !== 0).join(' · ');
    let sub = c.sub || '';
    if (sub && top.indexOf(sub) >= 0) sub = '';
    const rows = (c.rows || []).slice(0, 3).map(r => '<div' + (r.on ? ' class="on"' : '') + '><span>' + esc([r.a, r.k].filter(Boolean).join(' ')) + '</span><span>' + esc(r.b) + '</span></div>').join('');
    return '<div class="cb" style="--c1:' + c1 + '"><div class="tx"><span class="chip">' + esc(d.min || '') + ' · ' + esc(c.tag || '정보') + '</span>' +
      '<b>' + esc((c.main || top) + pair) + '</b><small>' + esc(c.main ? [top, sub].filter(Boolean).join(' · ') : sub) + '</small></div>' +
      (rows ? '<div class="rw">' + rows + '</div>' : '') + '</div>';
  }
  function capHtml(c) {
    const av = Y.coachAv && Y.coachAv('');
    return '<div class="cc' + (c.urgent ? ' urgent' : '') + '">' + (av && av.includes('co-ph') ? av : '<span class="co-av">비</span>') +
      '<div><div class="k">' + (c.urgent ? '긴급' : '비서') + (c.minute ? ' · ' + esc(c.minute) : '') + '</div><div class="t">' + esc(c.text) + '</div></div></div>';
  }

  // ov-stage-v1: the 비서 line as its own piece (mod-ovstage.js gives it one of four looks): photo + name + minute, then the line.
  function capAlone(c, card) {
    const av = Y.coachAv && Y.coachAv('');
    return '<div class="cs' + (c.urgent ? ' urgent' : '') + '" style="--c1:' + hex(card && card.c1, '#f6b73c') + '"><div class="np">' +
      (av && av.includes('co-ph') ? av : '<span class="co-av">비</span>') + '<b>' + (c.urgent ? '긴급' : '비서') +
      (c.minute ? '<small>' + esc(c.minute) + '</small>' : '') + '</b></div><div class="t">' + esc(c.text) + '</div></div>';
  }

  function pick(d, now) {
    const cards = d.cards || [];
    if (d.note && d.note.main) return d.note;
    if (!cards.length) return null;
    if (d.lead && d.lead !== leadDone) {
      leadDone = d.lead;
      const want = d.lead.split('|')[0], i = cards.findIndex(c => (c.key || c.k) === want);
      if (i >= 0) { index = i; at = now; key = want; return cards[i]; }
    }
    let i = cards.findIndex(c => (c.key || c.k) === key);
    if (i < 0) { i = Math.min(index, cards.length - 1); at = now; }
    else if (now - at >= TURN) { i = (i + 1) % cards.length; at = now; }
    index = i; key = cards[i].key || cards[i].k;
    return cards[i];
  }

  function clear() {
    clearTimeout(timer); timer = 0;
    if (ST) { put(document.getElementById('ovCapS'), '', 'stp'); put(document.getElementById('ovScorer'), '', 'stp'); if (Y.mods.ovstage) setTimeout(Y.mods.ovstage.fit, 0); }
    if (box) { box.remove(); box = null; }
    shown = '';
  }

  function refresh() {
    clearTimeout(timer); timer = 0;
    if (!host || !mid || document.hidden || (!ST && !host.firstElementChild)) return clear();
    const now = Date.now();
    const b = read(KEY); if (b[0] !== raw) { raw = b[0]; deck = b[1]; }
    const c = read(CAP); if (c[0] !== capRaw) { capRaw = c[0]; cap = c[1]; }
    const live = deck && deck.mid === mid && Number.isFinite(deck.at) && now - deck.at < STALE && deck.at <= now + 2000 ? deck : null;
    const say = live && cap && cap.mid === mid && typeof cap.text === 'string' && cap.text.trim() &&
      Number.isFinite(cap.until) && cap.until > now && cap.until <= now + 2300 ? cap : null;
    Y.mods.chatboard.ownsCap = !!live;
    if (!ST && live && stageUp(now)) { clear(); timer = setTimeout(refresh, 1000); return; }   // the stage window shows it all
    if (ST && get(WHERE) === 'chat') return clear();
    const card = live && pick(live, now);
    // sce3-glass-v1: the goal-scorer card (S1/S2) arrives as its own lease with an end time (mod-infm.js relayScorerChat).
    const g = read(FJ); if (g[0] !== fjRaw) { fjRaw = g[0]; fj = g[1]; }
    const goal = fj && fj.mid === mid && typeof fj.html === 'string' && Number.isFinite(fj.until) && fj.until > now &&
      fj.until <= now + 12000 && fj.at <= now + 2000 ? fj.html : '';
    const guest = goal || extra;
    if (ST) {
      // Each piece in its own box: the board at the top, the 비서 line alone (or under the board), the scorer card under FM's scoreboard.
      const joined = get(CAPW) === 'board', lk = look();
      put(document.getElementById('ovCapS'), say && !joined ? capAlone(say, card) : '', 'stp l' + (Y.mods.ovstage ? Y.mods.ovstage.capLook() : 'c'));
      put(document.getElementById('ovScorer'), guest ? '<div class="cx">' + guest.replace(/#ovBoard/g, '#ovScorer') + '</div>' : '', 'stp ' + lk);
      const top = (card ? cardHtml(card, live) : '') + (say && joined ? capHtml(say) : '');
      if (!top) { if (box) { box.remove(); box = null; shown = ''; } }
      else {
        if (!box || box.parentNode !== host.parentNode) { if (box) box.remove(); box = document.createElement('div'); box.id = 'ovBoard'; shown = ''; host.parentNode.insertBefore(box, host); }
        const tc = lk + (card ? ' brd' : '') + (say && joined ? ' cap' : '');
        if (box.className !== tc) box.className = tc;
        if (top !== shown) box.innerHTML = shown = top;
      }
      if (Y.mods.ovstage) Y.mods.ovstage.fit();
      timer = setTimeout(refresh, 1000);
      return;
    }
    if (!card && !say && !guest) return clear();
    // .cx = a short guest card from another module (see extra below), under the board and the caption.
    const html = (card ? cardHtml(card, live) : '') + (say ? capHtml(say) : '') + (guest ? '<div class="cx">' + guest + '</div>' : '');
    const cls = look() + (card ? ' brd' : '') + (say ? ' cap' : '');
    if (!box || box.parentNode !== host.parentNode) {
      if (box) box.remove();
      box = document.createElement('div'); box.id = 'ovBoard'; shown = '';
      host.parentNode.insertBefore(box, host);
    }
    if (box.className !== cls) box.className = cls;
    if (html !== shown) { box.innerHTML = shown = html; }
    timer = setTimeout(refresh, 1000);
  }

  style();
  window.addEventListener('storage', function (event) {
    if (event.key && event.key !== KEY && event.key !== CAP && event.key !== LOOK && event.key !== FJ && event.key !== WHERE && event.key !== CAPW && event.key !== ALIVE && event.key !== 'yagobi.coach.photo') return;
    if (event.key === 'yagobi.coach.photo') shown = '';
    refresh();
  });
  document.addEventListener('visibilitychange', refresh);
  // extra(html): another overlay (the goal-scorer card) may show its own trusted markup under the board for a
  // short while; '' takes it away. look() tells it which of the two web looks is on ('w1' | 'w2').
  Y.mods.chatboard = { ownsCap: false, look: look, sync(el, id) { host = el; mid = id; refresh(); },
    extra(html) { html = typeof html === 'string' ? html : ''; if (html === extra) return; extra = html; refresh(); } };
})(window.YG);
