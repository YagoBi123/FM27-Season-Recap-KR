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
  let why = 'not run';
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
      // st-root-v1: the app's own sheet has '.chip', '.cb', '.cb i', '.cb i:last-child' rules (a bar on another page); keep them off the board
      '#ovBoard .cb{grid-column:auto;gap:0}#ovBoard .cb i:last-child{flex:0 0 auto}#ovBoard .chip{border:0}',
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
    ].join('') + [
      // board-up-v1 (jacob 12-22 '지금 가능한 것 전부'): same 60px card, more inside it.
      '#ovBoard .fl{color:#ffe08a;text-shadow:0 0 10px #f6b73c}#ovBoard .up{font-size:11px;color:#3ddc84;font-weight:900;margin-left:3px;letter-spacing:0}',
      '#ovBoard .dots{display:inline-flex;gap:4px;margin-left:8px;vertical-align:middle}#ovBoard .dots i{width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.28)}#ovBoard .dots i.on{width:12px;border-radius:3px;background:var(--gold)}',
      '@keyframes ovbTurn{from{width:0}to{width:100%}}@keyframes ovbBig{0%,100%{box-shadow:inset 0 0 0 2px var(--gold)}50%{box-shadow:inset 0 0 0 2px var(--gold),inset 0 0 22px rgba(246,183,60,.55)}}',
      '#ovBoard .pg{position:absolute!important;left:0;bottom:0;height:3px;width:100%;background:var(--gold);opacity:.85;animation:ovbTurn 8s linear both;z-index:2}',
      '#ovBoard .cb.big{animation:ovbBig 1.2s ease-in-out 3}',
      '#ovBoard .fc{flex:none;width:46px;height:46px;margin-left:10px;border-radius:50%;border:2px solid var(--gold);background:#2a3140 center/cover no-repeat;display:grid;place-items:center;font-weight:900;font-size:15px;overflow:hidden}#ovBoard .fc i{width:100%;height:100%;background:center/cover no-repeat}',
      '#ovBoard .kp{display:flex;gap:14px;align-items:center;padding:0 16px 0 0;flex:none}#ovBoard .kp div{text-align:center}#ovBoard .kp b{display:block;font-size:19px;font-weight:800;line-height:22px}#ovBoard .kp b.hi{color:var(--gold)}#ovBoard .kp span{font-size:10px;color:#9aa4b2;font-weight:700;white-space:nowrap}',
      '#ovBoard .chip.ur{background:#ff5a5f;color:#fff}#ovBoard .cb.ur .kp b.hi{color:#ff8a8d}',
      '#ovBoard .cd{flex:none;width:190px;padding:0 14px 0 0;font-size:11.5px;font-weight:700}#ovBoard .cd div{display:flex;align-items:center;gap:6px;line-height:15px}#ovBoard .cd span{width:58px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ovBoard .cd u{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.11);overflow:hidden;text-decoration:none}#ovBoard .cd u i{display:block;height:100%;border-radius:3px}#ovBoard .cd em{font-style:normal;width:30px;text-align:right}',
      '#ovBoard .ld{display:flex;align-items:center;gap:6px;padding:0 14px 0 0;flex:none;font-weight:800;font-size:13px}#ovBoard .ld div{border-radius:8px;padding:4px 9px;background:rgba(255,255,255,.08);text-align:center;line-height:1.15;white-space:nowrap}#ovBoard .ld small{display:block;font-size:9.5px;color:#9aa4b2;font-weight:700}#ovBoard .ld .on{background:var(--gold);color:#14100a}#ovBoard .ld .on small{color:#5a430a}',
      '#ovBoard .pp{display:flex;gap:4px;margin-top:3px}#ovBoard .pp i{width:16px;height:5px;border-radius:3px;background:rgba(255,255,255,.16)}#ovBoard .pp i.on{background:var(--gold)}',
      '#ovBoard.w2 .kp b{font-size:15px;line-height:17px;font-weight:600}#ovBoard.w2 .fc{width:34px;height:34px}#ovBoard.w2 .pp,#ovBoard.w2 .cd,#ovBoard.w2 .dots{display:none}#ovBoard.w2 .ld{font-size:11.5px}#ovBoard.w2 .ld div{padding:2px 8px}',
      // board-more-v1: flow bars, last-five squares, bench bars in green
      '#ovBoard .sk{flex:none;display:flex;align-items:center;gap:2px;height:50px;padding:0 18px 3px 0}#ovBoard .sk i{display:block;width:7px;height:22px;position:relative}#ovBoard .sk i u{position:absolute;left:0;right:0;border-radius:2px}#ovBoard .sk i.a u{bottom:0;background:var(--gold)}#ovBoard .sk i.b u{top:0;background:#93a4bd}#ovBoard .sk i.a{align-self:flex-start}#ovBoard .sk i.b{align-self:flex-end}#ovBoard .sk i.z{align-self:center;height:2px;background:rgba(255,255,255,.2)}',
      '#ovBoard .fm{display:flex;gap:3px;margin-top:2px}#ovBoard .sd.r .fm{justify-content:flex-end}#ovBoard .fm i{width:14px;height:14px;border-radius:4px;font-style:normal;font-size:9px;font-weight:900;line-height:14px;text-align:center;color:#0d1118}#ovBoard .fm .W{background:#3ddc84}#ovBoard .fm .D{background:#9aa4b2}#ovBoard .fm .L{background:#ff5a5f}',
      '#ovBoard.w2 .sk,#ovBoard.w2 .fm{display:none}',
      '@media (prefers-reduced-motion:reduce){#ovBoard .pg,#ovBoard .cb.big{animation:none}}'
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
    // Nothing but zeros (0.00 – 0.00, no shot yet): the possession share is the headline instead.
    const flat = +c.a === 0 && +c.b === 0 && !any && count(poss.a) + count(poss.b) > 0;
    const A = flat ? String(poss.a).replace('%', '') : c.a, B = flat ? String(poss.b).replace('%', '') : c.b, what = flat ? '점유율' : c.main;
    const mini = (p, s) => any ? '슈팅 ' + esc(s) : !flat && count(p) ? '점유 ' + esc(p) : '';
    const fa = flat ? '' : flash('a', c.a), fb = flat ? '' : flash('b', c.b);
    // The chat column is narrow: a long club name keeps its first word ("레이턴 오리엔트" → "레이턴").
    const names = String(c.top || '').split(' / ').map(n => { n = n.trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; });
    return '<div class="cb duo" style="--c1:' + c1 + ';--c2:' + c2 + '">' +
      '<div class="sd">' + crest(t.lu, names[0], c1) + '<span>' + esc(names[0] || '') + '<small>' + mini(poss.a, shots.a) + '</small></span></div>' +
      '<div class="md"><span class="chip">' + esc(d.min || '') + ' · ' + esc(what || '') + '</span><div class="nm"><span' + (fa ? ' class="fl"' : '') + '>' + esc(A) + fa + '</span><i>–</i><span' + (fb ? ' class="fl"' : '') + '>' + esc(B) + fb + '</span></div></div>' +
      '<div class="sd r">' + crest(t.lt, names[1], c2) + '<span>' + esc(names[1] || '') + '<small>' + mini(poss.b, shots.b) + '</small></span></div>' +
      (poss.p >= 0 ? '<div class="ps"><i style="width:' + (+poss.p) + '%;background:' + c1 + '"></i><i style="flex:1;background:' + c2 + '"></i></div>' : '') + '</div>';
  }
  // A figure that went up since the last look glows for 3 s with its step (▲0.31). Kept per side of the stat card.
  const seen = { a: null, b: null, ua: 0, ub: 0, da: '', db: '' };
  function flash(side, value) {
    const n = +value, now = Date.now();
    if (!Number.isFinite(n)) return '';
    if (seen[side] != null && n > seen[side] + 1e-9) { seen['u' + side] = now + 3000; seen['d' + side] = (n - seen[side]).toFixed(String(value).indexOf('.') >= 0 ? 2 : 0); }
    seen[side] = n;
    return seen['u' + side] > now ? '<span class="up">▲' + esc(seen['d' + side]) + '</span>' : '';
  }
  // Which card of how many, and a thin line that fills until the next turn (not for a pinned note).
  function turnHtml(d, c) {
    const n = (d.cards || []).length, i = (d.cards || []).indexOf(c);
    if (i < 0 || n < 2) return ['', ''];
    let dots = ''; if (n <= 8) { for (let j = 0; j < n; j++) dots += '<i' + (j === i ? ' class="on"' : '') + '></i>'; dots = '<span class="dots">' + dots + '</span>'; }
    return [dots, '<div class="pg" style="animation-delay:-' + Math.max(0, Math.min(TURN, Date.now() - at) / 1000).toFixed(1) + 's"></div>'];
  }
  // "이기면 12위" pieces of the rank card as three boxes; the lit one is the result as it stands.
  function ladder(c) {
    const parts = [String(c.main || '')].concat(String(c.sub || '').split(' · ')).map(s => /^(.+?)\s+(\d+위)$/.exec(s.trim())).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) return '';
    const order = { '이기면': 0, '비기면': 1, '지면': 2 }, lit = parts[0];
    parts.sort((x, y) => (order[x[1]] != null ? order[x[1]] : 9) - (order[y[1]] != null ? order[y[1]] : 9));
    return '<div class="ld">' + parts.map(m => '<div' + (m === lit ? ' class="on"' : '') + '>' + esc(m[2]) + '<small>' + esc(m[1]) + '</small></div>').join('') + '</div>';
  }
  // Two lines that say the same thing ("… 시즌 5도움까지 1도움" twice) keep one; "N까지 M" becomes N small boxes.
  const squash = s => String(s || '').replace(/[\s·]/g, '');
  function twin(x, y) {
    const a = squash(x), b = squash(y); if (!a || !b) return false;
    let n = 0; while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) n++;
    return n >= 5 && n >= Math.min(a.length, b.length) * .55;
  }
  function pips(text) {
    const m = /(\d+)\s*(?:골|도움|경기|승|득점|클린시트|출전)\s*까지\s*(\d+)/.exec(String(text || ''));
    const goal = m ? +m[1] : 0, left = m ? +m[2] : 0;
    if (!(goal >= 2 && goal <= 10 && left >= 1 && left < goal)) return '';
    let h = ''; for (let j = 0; j < goal; j++) h += '<i' + (j < goal - left ? ' class="on"' : '') + '></i>';
    return '<div class="pp">' + h + '</div>';
  }
  // board-more-v1: two sides and one figure each (league place at kick-off, pass completion), small text or last five under the names.
  function duoHtml(c, d) {
    const t = d.tm || {}, c1 = hex(c.c1, '#35557d'), c2 = hex(c.c2, '#7d3535');
    const names = String(c.top || '').split(' / ').map(n => { n = n.trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; });
    const KO = { W: '승', D: '무', L: '패' }, form = f => /^[WDL]{1,5}$/.test(f || '') ? '<div class="fm">' + f.split('').map(x => '<i class="' + x + '">' + KO[x] + '</i>').join('') + '</div>' : '';
    const under = (f, l) => form(f) || (l ? '<small>' + esc(l) + '</small>' : '');
    return '<div class="cb duo" style="--c1:' + c1 + ';--c2:' + c2 + '">' +
      '<div class="sd">' + crest(t.lu, names[0], c1) + '<span>' + esc(names[0] || '') + under(c.fa, c.la) + '</span></div>' +
      '<div class="md"><span class="chip">' + esc(d.min || '') + ' · ' + esc(c.tag || '') + '</span><div class="nm"><span>' + esc(c.a) + '</span><i>–</i><span>' + esc(c.b) + '</span></div></div>' +
      '<div class="sd r">' + crest(t.lt, names[1], c2) + '<span>' + esc(names[1] || '') + under(c.fb, c.lb) + '</span></div>' +
      (c.p >= 0 && c.p <= 100 ? '<div class="ps"><i style="width:' + (+c.p) + '%;background:' + c1 + '"></i><i style="flex:1;background:' + c2 + '"></i></div>' : '') + '</div>';
  }
  // The flow of the match as small bars: ours rise in gold, theirs hang in grey (values −100…100, oldest first).
  function spark(bars) {
    const b = (bars || []).filter(v => Number.isFinite(+v)).slice(-18);
    if (b.length < 4) return '';
    return '<div class="sk">' + b.map(v => { const h = Math.round(Math.min(100, Math.abs(v)) * .22);
      return h < 1 ? '<i class="z"></i>' : '<i class="' + (v > 0 ? 'a' : 'b') + '"><u style="height:' + h + 'px"></u></i>'; }).join('') + '</div>';
  }
  function cardHtml(c, d) {
    const turn = turnHtml(d, c);
    if (c.k === 'duo' && c.a && c.b) return duoHtml(c, d).replace(/<\/div>$/, turn[1] + '</div>');
    if (c.k === 'stat' && c.a && c.b && String(c.top || '').indexOf(' / ') > 0) return statHtml(c, d).replace(/<\/div>$/, turn[1] ? '' : '</div>') + (turn[1] ? '</div>' : '');
    // A list card already shows its figures in the rows; its headline is the card's name.
    const tired = c.key === 'tired' && c.rows && c.rows.length;
    if (tired) c = Object.assign({}, c, { main: c.top + ' ' + c.rows.length + '명', top: '', sub: '' });
    const c1 = hex(c.c1, '#35557d'), pair = c.a && c.b ? '  ' + c.a + ' – ' + c.b : '';
    let top = String(c.top || '').split('·').map(s => s.trim()).filter(s => s && s !== c.tag && String(c.main || '').indexOf(s) !== 0).join(' · ');
    let sub = c.sub || '';
    if (sub && top.indexOf(sub) >= 0) sub = '';
    if (c.main && twin(c.main, top)) top = '';
    if (c.main && twin(c.main, sub)) sub = '';
    if (top && sub && twin(top, sub)) sub = '';
    const head = (c.main || top) + pair, under = c.main ? [top, sub].filter(Boolean).join(' · ') : sub, pp = pips(head) || pips(under);
    let side = '';
    if (c.stats && c.stats.length) side = '<div class="kp">' + c.stats.slice(0, 4).map(v => '<div><b' + (v.hi ? ' class="hi"' : '') + '>' + esc(v.v) + '</b><span>' + esc(v.k) + '</span></div>').join('') + '</div>';
    else if (tired) side = '<div class="cd">' + c.rows.slice(0, 3).map(r => { const n = Math.max(0, Math.min(100, parseInt(r.b, 10) || 0));
      return '<div><span>' + esc(r.k) + '</span><u><i style="width:' + n + '%;background:' + (n <= 62 ? '#ff5a5f' : n <= 65 ? '#ff9d4d' : '#f6b73c') + '"></i></u><em>' + esc(r.b) + '</em></div>'; }).join('') + '</div>';
    else if (c.k === 'rank') side = ladder(c);
    else if (c.cond && c.cond.length) side = '<div class="cd">' + c.cond.slice(0, 3).map(r => { const n = Math.max(0, Math.min(100, parseInt(r.b, 10) || 0));
      return '<div><span>' + esc(r.k) + '</span><u><i style="width:' + n + '%;background:' + (n >= 85 ? '#3ddc84' : n >= 70 ? '#f6b73c' : '#ff9d4d') + '"></i></u><em>' + esc(r.b) + '</em></div>'; }).join('') + '</div>';
    else if (c.bars) side = spark(c.bars);
    if (!side) side = (c.rows || []).length ? '<div class="rw">' + c.rows.slice(0, 3).map(r => '<div' + (r.on ? ' class="on"' : '') + '><span>' + esc([r.a, r.k].filter(Boolean).join(' ')) + '</span><span>' + esc(r.b) + '</span></div>').join('') + '</div>' : '';
    const face = c.k === 'star' ? '<div class="fc">' + (/^\/img\/face\/\d+$/.test(c.face || '') ? '<i style="background-image:url(' + c.face + ')"></i>' : esc(String(c.main || '?').slice(0, 1))) + '</div>' : '';
    const big = c.k === 'note' || c.major || c.urgent;
    return '<div class="cb' + (big ? ' big' : '') + (c.urgent ? ' ur' : '') + '" style="--c1:' + (c.urgent ? '#c0392b' : c1) + '">' + face +
      '<div class="tx"><span class="chip' + (c.urgent ? ' ur' : '') + '">' + esc(d.min || '') + ' · ' + esc(c.tag || '정보') + '</span>' + turn[0] +
      '<b>' + esc(head) + '</b>' + (pp || '<small>' + esc(c.k === 'rank' && side.indexOf('class="ld"') >= 0 ? top : under) + '</small>') + '</div>' + side + turn[1] + '</div>';
  }
  function capHtml(c) {
    const av = Y.coachAv && Y.coachAv('');
    return '<div class="cc' + (c.urgent ? ' urgent' : '') + '">' + (av && av.includes('co-ph') ? av : '<span class="co-av">비</span>') +
      '<div><div class="k">' + (c.urgent ? '긴급' : '비서') + (c.minute ? ' · ' + esc(c.minute) : '') + '</div><div class="t">' + esc(c.text) + '</div></div></div>';
  }

  // ov-stage-v1: the 비서 line as its own piece (looks: mod-ovstage.js): photo, then a small label over the line.
  // cap-up-v1 (jacob 12-22 '다 가능한거 넣어줘'): names in gold and figures in blue, a kind tag, the named player's face
  // (or a % ring), a line that runs out with the caption, and a long line turned sentence by sentence.
  // cap-more-v1 (jacob 12-22 14:27 KST): a 할 일 tag at the right, kinds 결과 · 상대 · 하프타임 · 종료, and the last three lines under
  // the pill while Alt is held (kept in this window only; nothing is stored).
  const CATS = { fit: ['체력', 'r'], flow: ['흐름', 'b'], plan: ['전술', ''], goal: ['골', 'g'], res: ['결과', 'g'], opp: ['상대', 'b'], half: ['하프타임', ''], end: ['종료', ''] };
  const said = [];
  function recall(c) {
    if (said[0] && said[0].t === c.text) return;
    said.unshift({ t: c.text, m: c.minute || '', mid: c.mid }); if (said.length > 4) said.pop();
  }
  let capKey = '', capOut = '';
  function mark(text, names) {
    let h = esc(text);
    (names || []).slice(0, 4).forEach(n => { const e = esc(n); if (e.length >= 2) h = h.split(e).join('<b>' + e + '</b>'); });
    return h.replace(/(\d+(?:\.\d+)?%|\d+(?:\.\d+)?(?=골|도움|분|명|위|점|장|번|개|회|경기))/g, '<em>$1</em>');
  }
  function pages(text) {
    const parts = String(text || '').split(/(?<=[.!?。])\s+/).filter(Boolean).map(x => x + ' ');   // not inside a figure (평점 8.1)
    if (String(text).length <= 46 || parts.length < 2) return [String(text)];
    const out = []; let cur = '';
    parts.forEach(s => { if (cur && (cur + s).length > 46) { out.push(cur.trim()); cur = s; } else cur += s; });
    if (cur.trim()) out.push(cur.trim());
    return out.slice(0, 3);
  }
  function capAlone(c, card) {
    const now = Date.now(), from = Number.isFinite(c.from) && c.from <= now ? c.from : now, end = Number.isFinite(c.end) && c.end > from ? c.end : from + 15000;
    const pg = pages(c.text), each = (end - from) / pg.length, at = Math.max(0, Math.min(pg.length - 1, Math.floor((now - from) / each)));
    recall(c);
    const key = [c.text, at, c.urgent ? 1 : 0, look(), c.todo || ''].join('|');
    if (key === capKey) return capOut;   // the same markup while nothing changed, so the entrance and the time line are not restarted
    const av = Y.coachAv && Y.coachAv(''), cat = !c.urgent && CATS[c.cat], pl = c.pl, pct = /(\d{1,3})%/.exec(pg[at]);
    const dots = pg.length > 1 ? '<span class="pd">' + pg.map((x, n) => '<i' + (n === at ? ' class="on"' : '') + '></i>').join('') + '</span>' : '';
    let side = '';
    if (pl && pl.n && pg[at].indexOf(pl.n) >= 0) side = '<div class="pf">' + (pl.id ? '<i style="background-image:url(/img/face/' + esc(pl.id) + ')"></i>' : '') +
      '<s>' + esc(pl.n.slice(0, 1)) + '</s>' + (c.cat === 'fit' && pl.cond ? '<u>' + pl.cond + '%</u>' : '') + '</div>';
    else if (pct && +pct[1] <= 100 && !c.todo) side = '<div class="rg" style="--v:' + (+pct[1]) + '"><i>' + (+pct[1]) + '%</i></div>';
    capKey = key;
    const todo = !c.urgent && typeof c.todo === 'string' && c.todo.length <= 22 ? c.todo : '';
    const old = said.filter(x => x.mid === c.mid && x.t !== c.text).slice(0, 3).map(x => '<div>' + (x.m ? '<b>' + esc(x.m) + '</b> ' : '') + esc(x.t) + '</div>').join('');
    capOut = '<div class="cw"><div class="cs' + (c.urgent ? ' urgent' : '') + '" style="--c1:' + hex(card && card.c1, '#1d4ed8') + '">' +
      (av && av.includes('co-ph') ? av : '<span class="co-av">비</span>') + '<div class="bd"><div class="k"><span>' + (c.urgent ? '긴급' : '비서') +
      (c.minute ? ' · ' + esc(c.minute) : '') + '</span>' + (cat ? '<em class="' + cat[1] + '">' + cat[0] + '</em>' : '') + dots + '</div><div class="t">' + mark(pg[at], c.names) + (c.cat === 'res' ? ' <span class="ok">✓</span>' : '') + '</div></div>' +
      (todo ? '<div class="do"><small>지금 할 일</small>' + esc(todo) + '</div>' : '') + side +
      '<div class="tl"><i style="animation-duration:' + ((end - from) / 1000).toFixed(1) + 's;animation-delay:-' + ((now - from) / 1000).toFixed(1) + 's"></i></div></div>' + (old ? '<div class="hs">' + old + '</div>' : '') + '</div>';
    return capOut;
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
    // st-seen-v1 (PC 12-22: the stage drew nothing): a stage window with no box yet has an empty outline, so the browser calls the
    // page hidden; waiting to be seen before naming the first box meant it never showed. The stage draws whether or not it is 'seen'.
    if (!host || !mid || (!ST && (document.hidden || !host.firstElementChild))) return clear();
    const now = Date.now();
    const b = read(KEY); if (b[0] !== raw) { raw = b[0]; deck = b[1]; }
    const c = read(CAP); if (c[0] !== capRaw) { capRaw = c[0]; cap = c[1]; }
    const live = deck && deck.mid === mid && Number.isFinite(deck.at) && now - deck.at < STALE && deck.at <= now + 2000 ? deck : null;
    // st-diag-v1: why the board is or is not drawn, for the stage's one log line
    why = !deck ? 'lease none' : deck.mid !== mid ? 'lease other match' : !live ? 'lease old ' + Math.round((now - deck.at) / 1000) + 's' : 'lease ok ' + (deck.cards || []).length + ' cards';
    // per-piece-v2 (jacob 12-22 '하나하나 fm안 - 웹 정할수있게'): in the stage window the 비서 line and the scorer card are drawn
    // with no board lease too (the board may be the FM one). In the chat window the line still needs the board, as before.
    // cap-chat-v1: while the fan chat shows the line at its top (it says so every few seconds), nobody else draws it
    const inChat = get(CAPW) === 'chat' && now - (+get('yagobi.capchat.at') || 0) < 6000;
    const say = !inChat && (live || ST) && cap && cap.mid === mid && typeof cap.text === 'string' && cap.text.trim() &&
      Number.isFinite(cap.until) && cap.until > now && cap.until <= now + 2300 ? cap : null;
    const up = !ST && stageUp(now);
    Y.mods.chatboard.ownsCap = (!!live || up) && get(CAPW) !== 'chat';   // with the stage up, its window shows the line: the chat's own caption stands down
    if (up) { clear(); timer = setTimeout(refresh, 1000); return; }   // the stage window shows it all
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
      put(document.getElementById('ovCapS'), say && (!joined || !card) ? capAlone(say, card) : '', 'stp');
      put(document.getElementById('ovScorer'), guest ? '<div class="cx">' + guest.replace(/#ovBoard/g, '#ovScorer') + '</div>' : '', 'stp ' + lk);
      const top = (card ? cardHtml(card, live) : '') + (say && joined && card ? capHtml(say) : '');
      if (!top) { if (box) { box.remove(); box = null; shown = ''; } }
      else {
        if (!box || box.parentNode !== host.parentNode) { if (box) box.remove(); box = document.createElement('div'); box.id = 'ovBoard'; shown = ''; host.parentNode.insertBefore(box, host); }
        const tc = lk + (card ? ' brd' : '') + (say && joined && card ? ' cap' : '');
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
  Y.mods.chatboard = { ownsCap: false, look: look, why() { return !host ? 'no host' : !mid ? 'no live match' : why; }, sync(el, id) { host = el; mid = id; refresh(); },
    extra(html) { html = typeof html === 'string' ? html : ''; if (html === extra) return; extra = html; refresh(); } };
})(window.YG);
