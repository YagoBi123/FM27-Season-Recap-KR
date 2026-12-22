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
  let goId = '', goTill = 0;
  let host, mid, box, raw, deck, capRaw, cap, at = 0, index = 0, key = '', leadDone = '', shown = '', timer = 0, extra = '', fjRaw, fj;

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  // min-foot-v1 (jacob PC 12-22: "00:32'" on the board): the lease carries FM's clock (mm:ss'); shown as the football minute (00:32 = 1′, 45:00 = 45′)
  function mnt(v) {
    const m = /^(\d{1,3}):(\d{2})/.exec(String(v || '').trim());
    if (!m) return String(v || '').replace(/'/g, '′');
    return Math.max(1, +m[1] + (+m[2] > 0 ? 1 : 0)) + '′';
  }
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
  function ink(c) {
    const n = parseInt(c.slice(1), 16), l = (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255;
    return l > .6 ? '#111' : '#fff';
  }

  function style() {
    const node = document.createElement('style');
    node.textContent = [
      /* cap-cells-v1 (PC 12-23 'xG0.55:1.79슈팅5:10점유36%'): the half-time cells had their look only in the stage's own caption slot */
      '.cw .hc{display:flex;flex-wrap:wrap;gap:6px;margin-top:3px}.cw .hc span{display:inline-flex;align-items:baseline;gap:5px;padding:1px 9px;border-radius:9px;background:rgba(255,255,255,.1);font-size:12px;line-height:18px}.cw .hc i{font-style:normal;font-size:10.5px;color:#aab3c2}.cw .hc b{color:#fff;font-weight:800}.cw .hc u{text-decoration:none;color:#7d8796}',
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
      '@keyframes ovbTurn{from{transform:scaleX(0)}to{transform:none}}@keyframes ovbBig{0%,100%{box-shadow:inset 0 0 0 2px var(--gold)}50%{box-shadow:inset 0 0 0 2px var(--gold),inset 0 0 22px rgba(246,183,60,.55)}}',
      '#ovBoard .pg{position:absolute!important;left:0;bottom:0;height:3px;width:100%;transform-origin:0 50%;background:var(--gold);opacity:.85;animation:ovbTurn 8s linear both;z-index:2}',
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
    // board-web-v2: the stage's own frame (80 px, round, team-colour rim) and the hero pictures. '#stBoard' keeps it off the scorer box.
    if (ST) node.textContent += [
      // lab-look-v1 (jacob 12-22 18:52 KST picked 'B 데이터 랩' for 정보판 · 득점 카드 · 득점왕 레이스): dark purple plate, the moment and the
      // card's name at the top left, one large figure, plain bars in the middle, a slanted purple-to-pink panel with the crest or the photo at the right.
      '#stBoard #ovBoard.w1{--gold:#ff6fa3;--lb1:#ff4a86;--lb2:#8b5cc4;--dim:#d5c3e4}',
      '#stBoard #ovBoard.w1 .cb{height:104px;border-radius:8px;box-shadow:none;background:linear-gradient(90deg,#160824,#241038)}#stBoard #ovBoard.w1.cap .cb{border-radius:8px 8px 0 0}',
      '#stBoard #ovBoard.w1 .cb:before,#stBoard #ovBoard.w1 .cb:after{display:none}#stBoard #ovBoard.w1 .cb.big{animation:none}',
      '#stBoard #ovBoard.w1 .cb.gold{background:linear-gradient(90deg,#f03c7b,#a02a9c 58%,#5f1aa0)}#stBoard #ovBoard.w1 .cb.gold .pn{background:linear-gradient(115deg,#4b1580,#7c22a8)}#stBoard #ovBoard.w1 .cb.red{background:linear-gradient(90deg,#c81e3c,#7d1038 58%,#3a0a24)}#stBoard #ovBoard.w1 .cb.red .pn{background:linear-gradient(115deg,#7d1038,#c81e3c 60%,#ff5a5f)}',
      '#stBoard #ovBoard.w1 :is(.gold,.red){--gold:#ffe3ee;--dim:#ffe3ee;--lb1:#fff}',
      '#stBoard #ovBoard .v2{gap:16px;padding:27px 164px 9px 16px}#stBoard #ovBoard .v2 .tx{flex:1 1 0;padding:0}#stBoard #ovBoard .v2 .tx b{font-size:21px;font-weight:800;line-height:27px;letter-spacing:-.4px}#stBoard #ovBoard .v2 .tx.w2 b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;word-break:keep-all;font-size:18px;line-height:22px}#stBoard #ovBoard .v2 .tx small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#stBoard #ovBoard .v2 .tx small{font-size:13px;font-weight:600;line-height:18px;color:var(--dim)}#stBoard #ovBoard .v2 .tx.t2 small:last-child{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:pre-line;word-break:keep-all}',
      '#stBoard #ovBoard .tb{position:absolute!important;padding:0;border:0;background:none;box-shadow:none;left:16px;top:8px;z-index:4!important;display:flex;align-items:center;white-space:nowrap;font-size:13px;font-weight:700;line-height:17px;color:#e3cdf4}#stBoard #ovBoard .tb b{margin-right:7px;font-weight:800;color:var(--gold)}#stBoard #ovBoard .gold .tb b,#stBoard #ovBoard .red .tb b{padding:0 7px;border-radius:3px;background:#1a0628;color:#ff86b1}#stBoard #ovBoard :is(.gold,.red) .tb{color:#fff}',
      '#stBoard #ovBoard.w1 .pn{position:absolute;right:0;top:0;bottom:0;width:150px;overflow:hidden;clip-path:polygon(36px 0,100% 0,100% 100%,0 100%);background:linear-gradient(115deg,#6a1fa8,#c23291 55%,#ff4a86)}#stBoard #ovBoard .pn .cr{position:absolute;right:26px;top:20px;width:64px;height:64px;font-size:20px}#stBoard #ovBoard .pn .cr.wm{right:-34px;top:-28px;width:160px;height:160px;opacity:.2}#stBoard #ovBoard .pn .cr.wm:not(.img){display:none}',
      '#stBoard #ovBoard .pn .ph{position:absolute;right:0;bottom:0;width:128px;height:104px;object-fit:cover;object-position:50% 10%;-webkit-mask:linear-gradient(270deg,#000 70%,transparent);mask:linear-gradient(270deg,#000 70%,transparent)}#stBoard #ovBoard .pn .ph~.cr{display:none}',
      '#stBoard #ovBoard .v2 .rw,#stBoard #ovBoard .v2 .kp,#stBoard #ovBoard .v2 .ld,#stBoard #ovBoard .v2 .cd,#stBoard #ovBoard .v2 .sk{padding-right:0}#stBoard #ovBoard .v2 .rw{max-width:52%;font-size:13px;line-height:19px}',
      '#stBoard #ovBoard .v2 .kp b{font-size:22px;font-weight:900;line-height:26px;letter-spacing:-.4px}#stBoard #ovBoard .v2 .kp span{font-size:13px;font-weight:600;color:var(--dim)}',
      '#stBoard #ovBoard .bn{flex:none}#stBoard #ovBoard .bn small{display:block;font-size:13px;font-weight:600;line-height:15px;color:var(--dim)}#stBoard #ovBoard .bn b{display:block;font-size:44px;font-weight:900;line-height:46px;letter-spacing:-2px;color:#fff;white-space:nowrap}#stBoard #ovBoard .bn.up2 b{font-size:36px;line-height:38px;color:var(--gold)}#stBoard #ovBoard .bn.up2{text-align:center}',
      '#stBoard #ovBoard .bn.rk{display:flex;align-items:baseline;gap:3px}#stBoard #ovBoard .bn.rk small{font-size:19px;font-weight:800;color:#fff}#stBoard #ovBoard .bn.sc2 b{font-size:54px;line-height:56px;letter-spacing:-2px}#stBoard #ovBoard .bn.sc2 b s{margin:0 6px;text-decoration:none;font-size:34px;opacity:.65;vertical-align:5px}',
      // one digit on its own strip: it climbs to its place when the card comes in, and from the old digit when the figure goes up
      '#stBoard #ovBoard .lod{display:inline-block;font-style:normal;height:1em;overflow:hidden;line-height:1em;text-decoration:none;vertical-align:-.12em}#stBoard #ovBoard .lod i{display:block;font-style:normal;transform:translateY(calc(var(--d)*-1em))}@keyframes labUp{from{transform:translateY(calc(var(--f)*-1em))}}#stBoard #ovBoard.go .lod i,#stBoard #ovBoard .lod.ch i{animation:labUp .8s .1s cubic-bezier(.2,.8,.2,1) both}',
      // A : B
      '#stBoard #ovBoard .vs{gap:18px}#stBoard #ovBoard .vn{flex:none;display:flex;align-items:flex-start;gap:16px}#stBoard #ovBoard .vn>div{min-width:52px;max-width:104px}#stBoard #ovBoard .vn b{position:relative;display:block;font-size:38px;font-weight:900;line-height:42px;letter-spacing:-2px;white-space:nowrap;color:#fff}#stBoard #ovBoard .vn.sm b{font-size:28px;letter-spacing:-1.2px}#stBoard #ovBoard .vn>i{font-style:normal;font-size:24px;font-weight:700;line-height:38px;color:#a98cc2}#stBoard #ovBoard .vn small{display:block;font-size:13px;font-weight:600;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--dim)}#stBoard #ovBoard .vs.la .vn>div:last-child b,#stBoard #ovBoard .vs.lb .vn>div:first-child b{font-size:28px;color:#dccbec}',
      '#stBoard #ovBoard .vr{flex:1 1 0;min-width:0;display:grid;gap:7px}#stBoard #ovBoard .vr>div{display:flex;align-items:center;gap:8px;min-width:0;font-size:13px;font-weight:700;line-height:17px;white-space:nowrap}#stBoard #ovBoard .vr u{flex:none;width:36px;text-decoration:none;font-weight:600;color:var(--dim)}#stBoard #ovBoard .vr em{flex:none;min-width:17px;font-style:normal;text-align:right}#stBoard #ovBoard .vr em:last-child{text-align:left}#stBoard #ovBoard .vr s{flex:1 1 0;display:block;height:12px;background:var(--lb2);text-decoration:none}#stBoard #ovBoard .vr s i{display:block;height:100%;border-right:2px solid #1c0b2d;background:linear-gradient(90deg,#a02a9c,var(--lb1))}#stBoard #ovBoard .vr>div>span{display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis}#stBoard #ovBoard .vr .cr{width:20px;height:20px;font-size:8px}#stBoard #ovBoard .vr .fm{margin:0}#stBoard #ovBoard .vr .fm i{width:19px;height:19px;font-size:12px;line-height:19px;color:#fff}#stBoard #ovBoard .vr .fm .W{background:#1f9d61}#stBoard #ovBoard .vr .fm .D{background:#6b7480}#stBoard #ovBoard .vr .fm .L{background:#d23b46}#stBoard #ovBoard .mf{display:inline-block;width:18px;height:18px;border-radius:50%;background-size:cover;background-position:center top;vertical-align:-4px;margin-right:0;flex:none}',
      // the flow graph, the three players, the little table
      '#stBoard #ovBoard .ag{flex:1 1 0;min-width:0;height:68px}#stBoard #ovBoard .gr .tx{flex:0 0 38%}',
      '#stBoard #ovBoard .ps3{flex:1 1 0;min-width:0;display:flex;gap:12px}#stBoard #ovBoard .p3{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8px}#stBoard #ovBoard .p3>.fc{flex:none;width:46px;height:46px;margin:0;border:2.5px solid var(--rc);background:#3a1f55;font-size:17px}#stBoard #ovBoard .p3>div:last-child{flex:1 1 0;min-width:0}#stBoard #ovBoard .p3 span{display:block;font-size:14px;font-weight:700;line-height:18px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#stBoard #ovBoard .p3 b{display:block;font-size:19px;font-weight:900;line-height:22px;color:var(--rt)}#stBoard #ovBoard .p3.sf b{font-size:14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#fff}#stBoard #ovBoard .p3 u{display:block;height:7px;margin-top:3px;background:#3a1f55;text-decoration:none}#stBoard #ovBoard .p3 u i{display:block;height:100%;background:var(--rc)}',
      '#stBoard #ovBoard .lt{flex:1 1 0;min-width:0;font-size:13px;font-weight:700}#stBoard #ovBoard .lt div{display:flex;gap:8px;height:22px;padding:0 8px;line-height:22px;white-space:nowrap}#stBoard #ovBoard .lt i{flex:none;min-width:12px;font-style:normal;color:var(--dim)}#stBoard #ovBoard .lt span{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}#stBoard #ovBoard .lt .on{background:rgba(255,74,134,.3)}',
      '#stBoard #ovBoard .v2 .ld{gap:5px}#stBoard #ovBoard .v2 .ld div{min-width:46px;padding:5px 6px;border-radius:3px;background:#43225f;font-size:17px;font-weight:900}#stBoard #ovBoard .v2 .ld small{margin-top:2px;font-size:13px;font-weight:600;color:var(--dim)}#stBoard #ovBoard .v2 .ld .on{background:#ff4a86;color:#1a0628}#stBoard #ovBoard .v2 .ld .on small{color:#1a0628}',
      '#stBoard #ovBoard .v2 .fc{position:relative}#stBoard #ovBoard .v2 .fc i{position:absolute;inset:0;width:auto;height:auto}#stBoard #ovBoard .fs{display:flex;flex:none}#stBoard #ovBoard .fc.md{width:50px;height:50px;margin:0 0 0 -12px;font-size:15px;border:2.5px solid var(--gold)}#stBoard #ovBoard .fs .fc.md:first-child{margin-left:0}',
      // 리그 득점왕 레이스: a taller plate, one row a player
      '#stBoard #ovBoard.w1 .cb.bt{display:block;height:auto;background:#180926}#stBoard #ovBoard .bt .bh{display:flex;align-items:center;gap:8px;height:36px;padding:0 14px;font-size:16px;font-weight:800;background:linear-gradient(100deg,#6a1fa8,#c23291 60%,#ff4a86)}#stBoard #ovBoard .bt .bh span{flex:1}#stBoard #ovBoard .bt .bh small{font-size:13px;font-weight:600}',
      '#stBoard #ovBoard .br{position:relative;display:flex;align-items:center;gap:9px;height:33px;padding:0 14px;font-size:14.5px;font-weight:700}#stBoard #ovBoard .br:nth-child(even){background:rgba(255,255,255,.035)}#stBoard #ovBoard .br.me{background:#4a1740;z-index:1}#stBoard #ovBoard .br.out{border-top:1px solid #6a3a90}#stBoard #ovBoard .br>i{flex:none;width:20px;font-style:normal;font-weight:900;text-align:center}#stBoard #ovBoard .br .cr{width:22px;height:22px;font-size:8px}#stBoard #ovBoard .br .bf{position:relative;flex:none;width:29px;height:29px;border-radius:50%;overflow:hidden;background:#43225f}#stBoard #ovBoard .br .bf svg{position:absolute;inset:0}#stBoard #ovBoard .br .bf img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%;background:#43225f}#stBoard #ovBoard .br>span{flex:none;width:112px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#stBoard #ovBoard .br u{flex:1 1 0;display:block;height:15px;text-decoration:none}#stBoard #ovBoard .br u i{display:block;height:100%;background:linear-gradient(90deg,#4a2470,#7d3aa8)}#stBoard #ovBoard .br.me u i{background:linear-gradient(90deg,#c23291,#ff4a86)}#stBoard #ovBoard .br>b{flex:none;width:32px;font-size:21px;font-weight:900;line-height:24px;letter-spacing:-.6px;text-align:right}#stBoard #ovBoard .br.me>b{color:#ff86b1}#stBoard #ovBoard .br>small{flex:none;width:62px;font-size:13px;font-weight:600;text-align:right;white-space:nowrap;color:var(--dim)}#stBoard #ovBoard .br>small em{font-style:normal;color:#4fe09a}',
      '@keyframes labMv{from{transform:translateY(calc(var(--mv)*33px))}}#stBoard #ovBoard.go .br.mv{animation:labMv .6s .3s cubic-bezier(.3,.8,.3,1) both}',
      // the match in one block (score + time line), the flow graph, rows of two figures, the next match, small lists
      '#stBoard #ovBoard .lbs{display:flex;align-items:center;gap:8px;justify-content:center}#stBoard #ovBoard .lbs .cr{flex:none;width:32px;height:32px;font-size:11px}#stBoard #ovBoard .lbs b{font-size:36px;font-weight:900;line-height:40px;letter-spacing:-1px}#stBoard #ovBoard .lbs em{font-style:normal;font-weight:700;color:var(--dim)}#stBoard #ovBoard .lbs.xl{flex:none}#stBoard #ovBoard .lbs.xl b{font-size:52px;line-height:56px}#stBoard #ovBoard .lbs.xl .cr{width:38px;height:38px}',
      '#stBoard #ovBoard .lbm{flex:none;width:204px}#stBoard #ovBoard .lbt{position:relative;height:6px;margin:9px 4px 5px;background:#3a1f55}#stBoard #ovBoard .gold .lbt{background:#7a1c62}#stBoard #ovBoard .lbt u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#a02a9c,#ff4a86)}#stBoard #ovBoard .lbt s{position:absolute;top:-2px;width:2px;height:10px;background:#cbb6dc}#stBoard #ovBoard .lbt i{position:absolute;top:-4px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#fff;border:3px solid #ff4a86}#stBoard #ovBoard .lbt i.b{border-color:#8b5cc4}#stBoard #ovBoard .lbt i.rd{width:9px;border:0;border-radius:2px;background:#ff3b4f}',
      '#stBoard #ovBoard .lbg{flex:1 1 0;min-width:0;position:relative;height:68px;padding-left:24px}#stBoard #ovBoard .lbg>.cr{position:absolute;left:0;top:4px;width:20px;height:20px;font-size:7px}#stBoard #ovBoard .lbg>.cr~.cr{top:31px}#stBoard #ovBoard .lbg>div{position:relative;height:56px;background:linear-gradient(#7c5a99,#7c5a99) 0 27px/100% 1px no-repeat}#stBoard #ovBoard .lbg s{position:absolute;bottom:29px;background:linear-gradient(0deg,#a02a9c,#ff4a86)}#stBoard #ovBoard .lbg s.b{bottom:auto;top:28px;background:#8b5cc4}#stBoard #ovBoard .lbg b{position:absolute;top:55px;transform:translateX(-50%);white-space:nowrap;font-size:12px;font-weight:600;line-height:13px;color:var(--dim)}#stBoard #ovBoard .lbg b:last-child{transform:translateX(-100%)}#stBoard #ovBoard .lbg b:first-of-type{transform:none}',
      '#stBoard #ovBoard .lbg em{position:absolute;top:0;width:24px;height:24px;margin-left:-12px;z-index:1}#stBoard #ovBoard .lbg em.b{top:31px}#stBoard #ovBoard .lbg em i{display:block;width:24px;height:24px;border-radius:50%;border:2px solid #fff;background:#3a1f55 center top/cover}#stBoard #ovBoard .lbg em svg{display:block;margin:4px}#stBoard #ovBoard .lbb{position:absolute;top:calc(14px - var(--j)*13px);width:11px;height:11px;margin-left:-5px;border-radius:50%;background:#ff4a86;box-shadow:0 0 0 1px #160824}#stBoard #ovBoard .lbb.b{top:calc(31px + var(--j)*13px);background:#a98cff}',
      '#stBoard #ovBoard .lbc>.cr{flex:none;width:44px;height:44px;font-size:15px}#stBoard #ovBoard .lbr{flex:1 1 0;min-width:0;display:grid;gap:5px}#stBoard #ovBoard .lbr>div{display:flex;align-items:center;gap:8px;height:19px;font-weight:700}#stBoard #ovBoard .lbr b{flex:none;width:36px;font-size:18px;font-weight:900;line-height:19px;letter-spacing:-.5px;color:#dccbec}#stBoard #ovBoard .lbr b:first-child{text-align:right}#stBoard #ovBoard .lbr .la b:first-child,#stBoard #ovBoard .lbr .lb b:last-child,#stBoard #ovBoard .lbr>div:not(.la):not(.lb) b{color:#fff}#stBoard #ovBoard .lbr u{flex:none;min-width:58px;text-align:center;text-decoration:none;font-size:13px;color:var(--dim)}#stBoard #ovBoard .lbr s{flex:1 1 0;display:flex;height:11px;background:#2f1846;text-decoration:none}#stBoard #ovBoard .lbr s.l{justify-content:flex-end}#stBoard #ovBoard .lbr s i{height:100%;background:#8b5cc4}#stBoard #ovBoard .lbr s.l i{background:linear-gradient(270deg,#a02a9c,var(--lb1))}#stBoard #ovBoard .lbr.sm{flex:0 0 196px}#stBoard #ovBoard .lbr.sm b{width:32px;font-size:15px}#stBoard #ovBoard .gold .lbr s{background:#7a1c62}',
      '#stBoard #ovBoard .lbn .bn b small{display:inline;margin-left:3px;font-size:16px;font-weight:800;letter-spacing:0;color:#fff}#stBoard #ovBoard .lbf{flex:1 1 0;min-width:0;display:grid;gap:8px}#stBoard #ovBoard .lbf>div{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700}#stBoard #ovBoard .lbf .cr{flex:none;width:24px;height:24px;font-size:8px}#stBoard #ovBoard .lbf span{flex:1 1 0;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#stBoard #ovBoard .lbf b{flex:none;font-weight:900}#stBoard #ovBoard .lbf .fm{flex:none;margin:0}#stBoard #ovBoard .fm i{width:19px;height:19px;font-size:12px;line-height:19px;color:#fff}#stBoard #ovBoard .fm .W{background:#1f9d61}#stBoard #ovBoard .fm .D{background:#6b7480}#stBoard #ovBoard .fm .L{background:#d23b46}#stBoard #ovBoard .lbn{gap:12px}#stBoard #ovBoard .lbn .bn b{font-size:38px}#stBoard #ovBoard .lbn>.p3{flex:0 0 70px;flex-direction:column;gap:2px;margin-top:-6px;text-align:center}#stBoard #ovBoard .lbn>.p3>div:last-child{flex:none;width:70px}#stBoard #ovBoard .lbn>.p3 span{display:none}#stBoard #ovBoard .lbn>.p3 b{font-size:12px;line-height:15px;white-space:nowrap}#stBoard #ovBoard .lbf .fm i{width:17px;height:17px;margin-right:0;font-size:11px;line-height:17px}',
      '#stBoard #ovBoard .lbw{flex:none;width:190px}#stBoard #ovBoard .lbw>div{display:flex;gap:2px;height:16px}#stBoard #ovBoard .lbw i{height:100%}#stBoard #ovBoard .lbw .W{background:#1f9d61}#stBoard #ovBoard .lbw .D{background:#6b7480}#stBoard #ovBoard .lbw .L{background:#d23b46}#stBoard #ovBoard .lbw p{margin:5px 0 0;font-size:13px;font-weight:600;color:var(--dim)}#stBoard #ovBoard .lbw p b{margin:0 3px 0 6px;font-size:19px;font-weight:900;color:#fff}#stBoard #ovBoard .lt .dt{flex:none;width:10px;height:10px;margin-top:6px;border-radius:50%}',
      '#stBoard #ovBoard .lbq{flex:none;overflow:visible}#stBoard #ovBoard .lbq .ar{fill:#ff4a8633}#stBoard #ovBoard .lbq .ln{fill:none;stroke:#ff4a86;stroke-width:3;stroke-linejoin:round;stroke-dasharray:1}#stBoard #ovBoard .lbq circle{fill:#fff}#stBoard #ovBoard .lbq text{fill:#fff;font-size:16px;font-weight:900}#stBoard #ovBoard.go .lbq .ln{animation:lbLn .8s ease-out both}@keyframes lbLn{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}',
      '#stBoard #ovBoard .lbhs{flex:none;position:relative;width:200px;height:52px;margin-right:14px}#stBoard #ovBoard .lbhs>s{position:absolute;left:0;right:0;top:25px;height:4px;background:#ffffff2e}#stBoard #ovBoard .lbhs>u{position:absolute;top:25px;height:4px;background:#ff4a86}#stBoard #ovBoard .lbhs>i{position:absolute;top:20px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#8b5cc4;font-style:normal}#stBoard #ovBoard .lbhs>i.on{background:#ff4a86}#stBoard #ovBoard .lbhs b,#stBoard #ovBoard .lbhs small{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap}#stBoard #ovBoard .lbhs b{bottom:17px;font-size:17px;font-weight:900;line-height:20px;color:#fff}#stBoard #ovBoard .lbhs small{top:16px;font-size:13px;line-height:16px;color:var(--dim)}',
      '#stBoard #ovBoard .lbp{flex:none;width:210px;display:grid;gap:7px}#stBoard #ovBoard .lbp>div{display:flex;align-items:center;gap:8px}#stBoard #ovBoard .lbp span{flex:none;width:44px;font-size:13px;font-weight:600;color:var(--dim);white-space:nowrap}#stBoard #ovBoard .lbp s{flex:1;height:14px;background:#ffffff14}#stBoard #ovBoard .lbp s i{display:block;height:100%;background:#8b5cc4}#stBoard #ovBoard .lbp .on s i{background:#ff4a86}#stBoard #ovBoard .lbp b{flex:none;min-width:26px;font-size:19px;font-weight:900;line-height:22px;color:#fff;text-align:right}',
      '#stBoard #ovBoard .lbz{flex:none;position:relative;display:flex;gap:4px;height:60px;padding-left:32px}#stBoard #ovBoard .lbz>div{width:22px;height:60px;opacity:.5}#stBoard #ovBoard .lbz>.on{opacity:1}#stBoard #ovBoard .lbz s,#stBoard #ovBoard .lbz u{display:flex;height:29px;text-decoration:none}#stBoard #ovBoard .lbz s{align-items:flex-end;margin-bottom:2px}#stBoard #ovBoard .lbz s i,#stBoard #ovBoard .lbz u i{display:block;width:100%;background:#ff4a86}#stBoard #ovBoard .lbz u i{background:#8b5cc4}#stBoard #ovBoard .lbz p{position:absolute;left:0;top:7px;margin:0}#stBoard #ovBoard .lbz p b{display:block;font-size:13px;font-weight:600;line-height:16px;color:#ff8db4}#stBoard #ovBoard .lbz p b+b{margin-top:13px;color:#b993e0}#stBoard #ovBoard .fc>svg{width:100%;height:100%}#stBoard #ovBoard .cr>svg{display:block}',
      '#stBoard #ovBoard .lbc>.lbsco{flex:none;min-width:30px;text-align:center;font-size:38px;font-weight:900;line-height:44px;letter-spacing:-1px;color:#dccbec}#stBoard #ovBoard .lbc>.lbsco.on{color:#fff}#stBoard #ovBoard .lbsco .lod{font-size:inherit}#stBoard #ovBoard .aw .lbr s i{background:linear-gradient(90deg,#a02a9c,var(--lb1))}#stBoard #ovBoard .aw .lbr s.l i{background:#8b5cc4}' +
      '#stBoard #ovBoard .v2 .tx small{font-size:14px;line-height:18px}#stBoard #ovBoard .lbr b{white-space:nowrap}#stBoard #ovBoard .lbr .lod{font-size:inherit}',
      '#stBoard #ovBoard .svr{flex:none;width:158px}#stBoard #ovBoard .svr>div{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-bottom:5px}#stBoard #ovBoard .svr i{width:20px;height:20px;border-radius:50%;background:#e23b52}#stBoard #ovBoard .svr i.on{background:#3ddc84}#stBoard #ovBoard .svr small{display:block;font-size:13px;font-weight:600;line-height:16px;color:var(--dim)}' +
      '#stBoard #ovBoard .fm.big{gap:5px;margin:0}#stBoard #ovBoard .fm.big i{width:27px;height:27px;border-radius:5px;font-size:15px;line-height:27px}#stBoard #ovBoard .gb{flex:none;width:176px}#stBoard #ovBoard .gb b{display:block;font-size:30px;font-weight:900;line-height:34px}#stBoard #ovBoard .gb s{position:relative;display:block;height:9px;margin-top:6px;background:#3a1f55}#stBoard #ovBoard .gb s i{display:block;height:100%;background:linear-gradient(90deg,#a02a9c,var(--lb1))}#stBoard #ovBoard .gb s u{position:absolute;top:-3px;bottom:-3px;width:2px;background:#fff}' +
      '#stBoard #ovBoard .lt.gt{flex:none;width:210px}#stBoard #ovBoard .gl2{flex:none;overflow:visible}#stBoard #ovBoard .gi{flex:none;display:grid;place-items:center;width:58px;height:58px;border-radius:50%;background:#3a1f55;font-size:30px;line-height:1}@container (max-width:520px){#stBoard #ovBoard .svr{width:104px}#stBoard #ovBoard .svr i{width:13px;height:13px}#stBoard #ovBoard .svr>div{gap:4px}#stBoard #ovBoard .svr small,#stBoard #ovBoard .gi{display:none}#stBoard #ovBoard .lt.gt,#stBoard #ovBoard .gb,#stBoard #ovBoard .gl2{width:130px}#stBoard #ovBoard .fm.big{gap:3px}#stBoard #ovBoard .fm.big i{width:21px;height:21px;font-size:13px;line-height:21px}}',
      '#stBoard #ovBoard .vn small{display:flex;align-items:center;gap:5px}#stBoard #ovBoard .vn small .cr{margin:0;font-size:0}#stBoard #ovBoard .lt .cr{font-size:0}',
      '#stBoard #ovBoard .lbh{flex:none;max-width:150px}#stBoard #ovBoard .lbh b{display:block;font-size:20px;font-weight:800;line-height:26px;letter-spacing:-.4px}#stBoard #ovBoard .lbh small{font-size:13px;font-weight:600;color:var(--dim)}#stBoard #ovBoard .lbd{flex:none;display:grid;gap:6px}#stBoard #ovBoard .lbd>div{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700}#stBoard #ovBoard .fc.xs{width:27px;height:27px;margin:0;font-size:11px;background:#3a1f55}#stBoard #ovBoard .v2 .fc.xl{width:66px;height:66px;margin:0;border:3px solid var(--gold);background:#3a1f55}',
      '#stBoard #ovBoard .pn>span{position:absolute;left:0;right:0;bottom:0;padding:0 8px 0 0;background:linear-gradient(90deg,transparent,rgba(22,8,36,.82) 40%);font-size:13px;font-weight:800;line-height:21px;text-align:right;white-space:nowrap}#stBoard #ovBoard .vn small .cr{display:inline-block;width:16px;height:16px;margin-right:5px;font-size:6px;vertical-align:-3px}#stBoard #ovBoard .lt .cr{flex:none;width:18px;height:18px;margin-top:2px;font-size:7px}#stBoard #ovBoard .lt em{flex:none;font-style:normal;color:#ffb3cd}#stBoard #ovBoard.w1 .v2 .kp b.hi{color:var(--gold)}',
      '@container (max-width:520px){#stBoard #ovBoard .lbm{width:150px}#stBoard #ovBoard .lbc .lbr s{display:none}#stBoard #ovBoard .lbc .lbr>div{justify-content:center}#stBoard #ovBoard .p3 b{font-size:15px;white-space:nowrap}#stBoard #ovBoard .p3.sf b{font-size:13px}#stBoard #ovBoard .p3 span{font-size:12px}#stBoard #ovBoard .lbs b{font-size:28px}#stBoard #ovBoard .lbr.sm{flex-basis:170px}#stBoard #ovBoard .lbd,#stBoard #ovBoard .lbn>.p3,#stBoard #ovBoard .v2 .kp div:nth-child(n+2){display:none}}',
      // the 비서 line joined under the board
      '#stBoard #ovBoard.w1 .cc{border-radius:0 0 8px 8px;border-top:0;box-shadow:none;background:#1c0b2d}#stBoard #ovBoard.w1.brd .cc{margin-top:0}',
      '@container (max-width:520px){#stBoard #ovBoard.w1 .pn{width:96px;clip-path:polygon(24px 0,100% 0,100% 100%,0 100%)}#stBoard #ovBoard .pn .cr{right:14px;top:28px;width:48px;height:48px}#stBoard #ovBoard .pn .ph{width:88px}#stBoard #ovBoard .v2{padding-right:104px}#stBoard #ovBoard .vn b{font-size:30px}#stBoard #ovBoard .vn small{max-width:64px}#stBoard #ovBoard .br>span{width:84px}#stBoard #ovBoard .p3>.fc,#stBoard #ovBoard .v2:not(.k-other) .lt:not(.gt):not(.so),#stBoard #ovBoard .k-way .tx,#stBoard #ovBoard .k-other .tx{display:none}#stBoard #ovBoard .v2 .tx>b{font-size:17px;line-height:21px;white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}#stBoard #ovBoard .k-flow .tx small{white-space:normal}}',
      '#stBoard #ovBoard .rns{display:flex;gap:14px;flex:none}#stBoard #ovBoard .rn{display:flex;align-items:center;gap:7px;flex:none;font-size:12.5px;font-weight:700}#stBoard #ovBoard .rn span{max-width:74px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '#stBoard #ovBoard .rn>i{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--rc) calc(var(--v)*1%),rgba(255,255,255,.12) 0)}#stBoard #ovBoard .rn>i b{width:33px;height:33px;border-radius:50%;background:#0d1018;display:grid;place-items:center;font-size:13px;font-weight:800;font-style:normal}',
      '#stBoard #ovBoard .ycs{flex:none;width:12px;height:17px;border-radius:2.5px;background:#facc15}#stBoard #ovBoard .rn span{max-width:110px}',
      '#stBoard #ovBoard .rn.ck>i{width:56px;height:56px}#stBoard #ovBoard .rn.ck>i b{width:45px;height:45px;font-size:14px}',
      '#stBoard #ovBoard .sc{position:relative;flex:none;width:66px;height:48px}#stBoard #ovBoard .sc .fy{position:absolute;left:24px;top:18px}#stBoard #ovBoard .sc .gl{position:absolute;left:14px;top:6px}#stBoard #ovBoard .sc .sh{position:absolute;left:36px;top:10px}',
      '#stBoard #ovBoard .sc.yw{width:40px;display:grid;place-items:center}#stBoard #ovBoard .sc.yw i{width:26px;height:36px;border-radius:4px;background:linear-gradient(160deg,#ffe066,#facc15);box-shadow:0 4px 12px rgba(250,204,21,.45);transform:rotate(-8deg)}',
      '#stBoard #ovBoard .tw{flex:none;width:250px;display:grid;gap:11px 0;padding-top:8px}#stBoard #ovBoard .tw div{position:relative;display:grid;grid-template-columns:38px 1fr 38px;align-items:center;gap:6px;font-size:13px}#stBoard #ovBoard .tw b:last-of-type{text-align:right}#stBoard #ovBoard .tw u{display:block;height:6px;border-radius:6px;overflow:hidden}#stBoard #ovBoard .tw u i{display:block;height:100%;border-right:2px solid #0c0d13}#stBoard #ovBoard .tw span{position:absolute;left:50%;top:-10px;transform:translateX(-50%);font-size:9.5px;color:#aab2c3;white-space:nowrap}',
      '#stBoard #ovBoard .sc.po .pb{position:absolute;left:-2px;top:-6px}#stBoard #ovBoard .sc.yw.rd i{background:linear-gradient(160deg,#ff6b63,#dc2626);box-shadow:0 4px 12px rgba(239,68,68,.5)}',
      '#stBoard #ovBoard .zn{flex:none;display:flex;align-items:flex-end;gap:4px;height:40px}#stBoard #ovBoard .zn i{display:flex;align-items:flex-end;width:14px;height:100%}#stBoard #ovBoard .zn u{display:block;width:100%;border-radius:3px 3px 0 0;background:rgba(255,255,255,.3)}#stBoard #ovBoard .zn i.on u{background:var(--gold)}',
      '#stBoard #ovBoard .v2 .pp{margin-top:4px}#stBoard #ovBoard .v2 .pp i{height:6px}',
      '@keyframes v2High{from{height:0}}@keyframes v2Post{from{transform:translate(70px,30px);opacity:0}70%{transform:translate(0,0)}to{transform:translate(-26px,-14px)}}#stBoard #ovBoard.go .v2h{animation:v2High .6s .1s cubic-bezier(.2,.8,.2,1) both}#stBoard #ovBoard.go .pb{animation:v2Post .6s .1s ease-out both}',
      // a narrow board (the user may size it down to 420): two rings, shorter bars, two small figures
      '#stBoard{container-type:inline-size}@container (max-width:520px){#stBoard #ovBoard .rns .rn:nth-child(n+3),#stBoard #ovBoard .v2 .kp div:nth-child(n+3){display:none}#stBoard #ovBoard .tw{width:150px}#stBoard #ovBoard .v2{gap:10px;padding-left:14px;padding-right:104px}#stBoard #ovBoard .bn.sc2 b{font-size:36px}#stBoard #ovBoard .zn i{width:9px}}',
      // one-shot motions: only the start state is named, so a card with no 'go' is simply its finished picture
      '@keyframes v2Roll{from{transform:translateY(105%)}}@keyframes v2Pop{from{transform:scale(0);opacity:0}}@keyframes v2Grow{from{width:0}}@keyframes v2Wipe{from{clip-path:inset(0 100% 0 0)}}@keyframes v2Fly{from{transform:translate(-90px,26px) scale(1.5);opacity:0}}@keyframes v2Shake{20%{transform:translateX(3px)}40%{transform:translateX(-3px)}60%{transform:translateX(2px)}}@keyframes v2Glove{from{transform:translate(-20px,12px) rotate(-30deg)}}@keyframes v2Shot{from{transform:translate(90px,20px);opacity:0}}@keyframes v2Flip{from{transform:rotateY(90deg) scale(2)}}@keyframes v2Pulse{50%{box-shadow:inset 0 0 36px rgba(239,68,68,.75)}}@keyframes v2In{from{transform:translateY(-10px) scale(.98);opacity:0}}',
      '#stBoard #ovBoard.go .cb{animation:v2In .3s cubic-bezier(.2,1.2,.4,1) both}#stBoard #ovBoard.go .cb.red{animation:v2In .3s both,v2Pulse .9s ease-in-out}',
      '#stBoard #ovBoard.go .rl i{animation:v2Roll .5s .1s cubic-bezier(.2,.9,.2,1) both}#stBoard #ovBoard.go .v2g,#stBoard #ovBoard.go .ps i:first-child{animation:v2Grow .7s .1s cubic-bezier(.2,.8,.2,1) both}#stBoard #ovBoard.go .ag{animation:v2Wipe .85s ease-out both}',
      '#stBoard #ovBoard.go .rn>i,#stBoard #ovBoard.go .fc.xl,#stBoard #ovBoard.go .sdt i{animation:v2Pop .4s .1s cubic-bezier(.2,1.5,.4,1) both}#stBoard #ovBoard.go .fy{animation:v2Fly .5s .1s cubic-bezier(.2,.8,.3,1) both}#stBoard #ovBoard.go .net{animation:v2Shake .3s .6s both}',
      '#stBoard #ovBoard.go .gl{animation:v2Glove .35s .3s cubic-bezier(.2,1.4,.4,1) both}#stBoard #ovBoard.go .sh{animation:v2Shot .35s .05s ease-in both}#stBoard #ovBoard.go .fp{animation:v2Flip .45s .2s both}',
      '@media (prefers-reduced-motion:reduce){#stBoard #ovBoard.go *,#stBoard #ovBoard.go .cb{animation:none!important}}'
    ].join('');
    document.head.appendChild(node);
  }

  function read(k) {
    try { const v = localStorage.getItem(k); return v ? [v, JSON.parse(v)] : ['', null]; } catch (e) { return ['', null]; }
  }
  function look() { try { return localStorage.getItem(LOOK) === 'w2' ? 'w2' : 'w1'; } catch (e) { return 'w1'; } }

  // cr-letter-v1 (jacob 12-22 27': an empty place where a crest should be): a picture that does not load gives way to the club's first letters.
  const pics = {};
  function letters(name) { return String(name || '?').replace(/\s/g, '').slice(0, 2).toUpperCase(); }
  function hasPic(src) {
    if (src in pics || src[0] !== '/') return pics[src] !== 0;
    pics[src] = 1; const im = new Image();
    im.onerror = function () { pics[src] = 0; document.querySelectorAll('.cr.img').forEach(e => { if (e.style.backgroundImage.indexOf('"' + src + '"') < 0) return; e.classList.remove('img'); e.style.backgroundImage = ''; e.textContent = e.getAttribute('data-n') || ''; }); };
    im.src = src; return true;
  }
  function crest(logo, name, colour) {
    const c = hex(colour, '#3a4658'), ok = /^(\/|data:image\/)[^"'()\s]*$/.test(logo || '') ? logo : '', src = ok && hasPic(ok) ? ok : '';
    return '<i class="cr' + (src ? ' img' : '') + '"' + (src ? ' data-n="' + esc(letters(name)) + '"' : '') + ' style="--dot:' + c + ';background-color:' + c + ';color:' + ink(c) +
      (src ? ';background-image:url(&quot;' + esc(src) + '&quot;)' : '') + '">' + (src ? '' : esc(letters(name))) + '</i>';   // polish-v3: no letters over a crest picture
  }
  function count(v) { const n = parseInt(v, 10); return n > 0 ? n : 0; }

  // polish-v3 (jacob PC 12-22 "방향성은 좋은데 더 다듬어야"): every 'A – B' card of the stage in one frame: crest and name at both ends, two
  // large figures, bars that grow from the middle to each side, the side ahead in gold. Same team colours on both sides → theirs turns grey-blue.
  function rgb(h) { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); return m ? [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16)) : null; }
  function vsHtml(o) {
    const num = v => { const n = parseFloat(String(v == null ? '' : v).replace('−', '-').replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : NaN; };
    const place = /위$/.test(String(o.A)), a = num(o.A), b = num(o.B), lead = !(a !== b) || isNaN(a) || isNaN(b) ? 0 : (a > b) !== place ? 1 : 2;   // a league place is better when it is smaller
    const face = f => /^\/img\/face\/\d+$/.test(f || '') ? '<i class="mf" style="background-image:url(' + f + ')"></i>' : '';
    // each figure stands over its own crest and club name, so no pair of figures reads as a score
    const col = (v, k, x, n, logo, c) => '<div><b>' + odo(v, k) + (x || '') + '</b><small>' + crest(logo, n, c) + esc(n || '') + '</small></div>', key = o.tag + '|';
    let rows = (o.rows || []).map(r => '<div><u>' + esc(r.k) + '</u><em>' + esc(r.a) + '</em><s><i class="v2g" style="width:' + r.p + '%"></i></s><em>' + esc(r.b) + '</em></div>').join('');
    if (!rows && (o.s1 || o.s2)) rows = [[o.lu, o.n1, o.c1, o.f1, o.s1], [o.lt, o.n2, o.c2, o.f2, o.s2]].map(r => r[4] ? '<div>' + (/^<div/.test(r[4]) ? crest(r[0], r[1], r[2]) + r[4] : '<span>' + (face(r[3]) || crest(r[0], r[1], r[2]) + ' ') + r[4] + '</span>') + '</div>' : '').join('');
    if (rows && !o.rows && o.p >= 0 && o.p <= 100) rows = '<div><s><i class="v2g" style="width:' + (+o.p) + '%"></i></s></div>' + rows;
    if (!rows && a >= 0 && b >= 0 && a + b > 0 && !place) rows = '<div><s><i class="v2g" style="width:' + Math.round(100 * a / (a + b)) + '%"></i></s></div>';
    return '<div class="cb v2 vs' + (lead ? lead === 1 ? ' la' : ' lb' : '') + '" style="--c1:' + o.c1 + ';--c2:' + o.c2 + '">' + tbHtml(o.min, o.tag + (o.say ? ' · ' + o.say : ''), o.turn[0]) +
      '<div class="vn' + (String(o.A).length > 4 || String(o.B).length > 4 ? ' sm' : '') + '">' + col(o.A, key + 'a', o.xa, o.n1, o.lu, o.c1) + col(o.B, key + 'b', o.xb, o.n2, o.lt, o.c2) + '</div>' +
      '<div class="vr">' + rows + '</div>' + (o.top ? panel(o.top.o ? o.lu : o.lt, o.top.o ? o.n1 : o.n2, o.top.o ? o.c1 : o.c2, o.top.f, o.top.n + ' ' + o.top.v) : panel(o.lt, o.n2, o.c2)) + '</div>';
  }
  function tbHtml(min, tag, dots) { return '<span class="tb"><b>' + esc(mnt(min)) + '</b>' + esc(tag || '정보') + (dots || '') + '</span>'; }
  // The slanted panel at the right: the crest, or a player's photo (no photo file → the crest shows).
  function panel(logo, name, col, face, cap) {
    const c = crest(logo, name, col);
    return '<div class="pn">' + c.replace('class="cr', 'class="wm cr') + (/^\/img\/p?face\/\d+$/.test(face || '') ? '<img class="ph" src="' + face + '" alt="" onerror="this.remove()">' : '') + c + (cap && okFace(face) ? '<span>' + esc(cap) + '</span>' : '') + '</div>';
  }
  // jacob 12-22 '골 넣으면 숫자올라가는거좋아': every digit sits on its own strip 0…9. It climbs from 0 as the card comes in; when the same
  // figure goes up later it climbs from the old one. `from` names the old figure outright (the score before this goal).
  const was = {};
  function odo(v, key, from) {
    v = String(v == null ? '' : v); const now = Date.now(), w = key && was[key], n = parseFloat(v);
    if (key) {
      if (w && w.mid === mid && w.v !== v) { w.p = Number.isFinite(n) && n > parseFloat(w.v) ? w.v : ''; w.v = v; w.at = now; }
      else if (!w || w.mid !== mid) was[key] = { v: v, p: '', at: 0, mid: mid };
      if (was[key].p && now - was[key].at < 3000) from = was[key].p;
    }
    if (get('yagobi.stage.anim') === 'off' || !/\d/.test(v) || v.length > 7) return esc(v);
    const live = from != null && !!(key && was[key].p === from), f = from == null ? '' : String(from).padStart(v.length, '0').slice(-v.length);
    return v.split('').map((ch, i) => { if (!/\d/.test(ch)) return esc(ch); const d = +ch, s = /\d/.test(f[i] || '') ? +f[i] : 0, top = Math.max(d, s); let h = ''; for (let j = 0; j <= top; j++) h += (j ? '<br>' : '') + j;
      return '<var class="lod' + (live && s !== d ? ' ch' : '') + '" style="--d:' + d + ';--f:' + s + '"><i>' + h + '</i></var>'; }).join('');
  }
  // 리그 득점왕 레이스 (mod-infm.js boardBoot): rows {rk, n, v, gap, logo, c, id, f, me, out, up}
  const MAN = '<svg viewBox="0 0 29 29"><circle cx="14.5" cy="11.5" r="5.2" fill="#a98cc2"/><path d="M4 29c0-7 4.700-10.500 10.500-10.500S25 22 25 29z" fill="#a98cc2"/></svg>';
  function bootHtml(c, d, turn) {
    const top = Math.max.apply(null, c.boot.map(r => +r.v || 0).concat([1]));
    return '<div class="cb bt"><div class="bh"><span>' + esc(c.tag) + turn[0] + '</span><small>' + esc([c.sub, c.added ? '오늘 골 포함' : c.pre ? '경기 전 순위' : ''].filter(Boolean).join(' · ')) + '</small></div>' + c.boot.slice(0, 6).map(r =>
      '<div class="br' + (r.me ? ' me' : '') + (r.out ? ' out' : '') + (r.up > 0 && !r.out ? ' mv' : '') + '" style="--mv:' + (+r.up || 0) + '"><i>' + esc(r.rk) + '</i><div class="bf">' + MAN + (/^\/img\/p?face\/\d+$/.test(r.f || '') ? '<img src="' + r.f + '" alt="" onerror="this.remove()">' : '') + '</div>' +
      crest(r.logo, r.team, r.c) + '<span>' + esc(r.n) + '</span><u><i class="v2g" style="width:' + Math.round(100 * r.v / top) + '%"></i></u><b>' + odo(r.v, 'boot|' + r.n, r.today ? r.v - r.today : null) + '</b><small>' + (r.up > 0 ? '<em>▲</em> ' : '') + (r.gap > 0 ? r.gap + (c.unit || '골') + ' 차' : '선두') + '</small></div>').join('') + turn[1] + '</div>';
  }
  function statHtml(c, d, turn) {
    const t = d.tm || {}, c1 = hex(c.c1, '#35557d'), c2 = hex(c.c2, '#7d3535'), rows = c.rows || [];
    const find = k => rows.find(r => r && r.k === k) || {};
    const poss = find('점유율'), shots = find('슈팅'), any = count(shots.a) + count(shots.b) > 0;
    // Nothing but zeros (0.00 – 0.00, no shot yet): the possession share is the headline instead.
    const flat = +c.a === 0 && +c.b === 0 && !any && count(poss.a) + count(poss.b) > 0;
    const A = flat ? String(poss.a).replace('%', '') : c.a, B = flat ? String(poss.b).replace('%', '') : c.b, what = flat ? '점유율' : c.main;
    const sot = find('유효 슛'), v2on = V2(), late0 = !any;
    const mini = (p, s, o, col) => any ? '슈팅 ' + esc(s) + (v2on ? shotDots(count(s), count(o), col) : '') : !flat && c.main !== '점유율' && count(p) ? '점유 ' + esc(p) : '';
    const fa = flat ? '' : flash('a', c.a), fb = flat ? '' : flash('b', c.b);
    // The chat column is narrow: a long club name keeps its first word ("레이턴 오리엔트" → "레이턴").
    const names = String(c.top || '').split(' / ').map(n => { n = n.trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; });
    const sc = t.sc, off = sc && what === '기대 득점' ? sc[0] - +A : 0, say = Math.abs(off) >= .4 ? '기대보다 ' + Math.abs(off).toFixed(2) + '골 ' + (off > 0 ? '더 넣음' : '덜 넣음') : '';
    if (turn && v2on) return vsHtml({ say: say, top: what === '기대 득점' && t.top && okFace(t.top.f) ? t.top : null, tag: what, min: d.min, turn: turn, c1: c1, c2: c2, lu: t.lu, lt: t.lt, n1: names[0], n2: names[1], A: A, B: B, xa: fa, xb: fb, rows: rows.filter(r => r && r.p >= 0 && r.k !== what && !(late0 && r.k !== '점유율')).slice(0, 3).map(r => ({ k: r.k === '유효 슛' ? '유효' : r.k === '점유율' ? '점유' : r.k, a: r.a, b: r.b, p: +r.p })) });
    return '<div class="cb duo" style="--c1:' + c1 + ';--c2:' + c2 + '">' +
      '<div class="sd">' + crest(t.lu, names[0], c1) + '<span>' + esc(names[0] || '') + '<small>' + mini(poss.a, shots.a, sot.a, c1) + '</small></span></div>' +
      '<div class="md"><span class="chip">' + esc(mnt(d.min)) + ' · ' + esc(what || '') + '</span><div class="nm"><span' + (fa ? ' class="fl"' : '') + '>' + esc(A) + fa + '</span><i>–</i><span' + (fb ? ' class="fl"' : '') + '>' + esc(B) + fb + '</span></div></div>' +
      '<div class="sd r">' + crest(t.lt, names[1], c2) + '<span>' + esc(names[1] || '') + '<small>' + mini(poss.b, shots.b, sot.b, c2) + '</small></span></div>' +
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
    return [dots, V2() ? '' : '<div class="pg" style="animation-delay:-' + Math.max(0, Math.min(TURN, Date.now() - at) / 1000).toFixed(1) + 's"></div>'];
  }
  // "이기면 12위" pieces of the rank card as three boxes; the lit one is the result as it stands.
  function ladder(c) {
    const parts = [String(c.main || '')].concat(String(c.sub || '').split(' · ')).map(s => /^(.+?)(?:\s*·\s*지금)?\s+(\d+위)$/.exec(s.trim())).filter(Boolean);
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
  function duoHtml(c, d, turn) {
    const t = d.tm || {}, c1 = hex(c.c1, '#35557d'), c2 = hex(c.c2, '#7d3535');
    const names = String(c.top || '').split(' / ').map(n => { n = n.trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; });
    const KO = { W: '승', D: '무', L: '패' }, form = f => /^[WDL]{1,5}$/.test(f || '') ? '<div class="fm">' + f.split('').map(x => '<i class="' + x + '">' + KO[x] + '</i>').join('') + '</div>' : '';
    const under = (f, l) => form(f) || (l ? '<small>' + esc(l) + '</small>' : '');
    if (turn && V2()) { const nm = names[0] ? names : [t.nu, t.nt].map(n => { n = String(n || '').trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; });
      return vsHtml({ tag: c.tag, min: d.min, turn: turn, c1: c1, c2: c2, lu: t.lu, lt: t.lt, n1: nm[0], n2: nm[1], A: c.a, B: c.b, s1: form(c.fa) || esc(c.la || ''), s2: form(c.fb) || esc(c.lb || ''), p: c.p, f1: c.ia, f2: c.ib }); }
    return '<div class="cb duo" style="--c1:' + c1 + ';--c2:' + c2 + '">' +
      '<div class="sd">' + crest(t.lu, names[0], c1) + '<span>' + esc(names[0] || '') + under(c.fa, c.la) + '</span></div>' +
      '<div class="md"><span class="chip">' + esc(mnt(d.min)) + ' · ' + esc(c.tag || '') + '</span><div class="nm"><span>' + esc(c.a) + '</span><i>–</i><span>' + esc(c.b) + '</span></div></div>' +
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
  // board-web-v2 (jacob 12-22 '더더 발전시켜바' + '미니 애니메이션같은것도'): in the stage window (look w1) every card gets one
  // hero picture of its own (flow graph behind the card, a big rank, a big face and rating, condition rings, a goal or a save
  // scene) in a taller frame with a team-colour rim, and the frame itself turns gold or red at a big moment. Small one-shot
  // motions run only while the box has the class 'go' (0.95 s after a new card comes up; see refresh). Looks: mod-chatboard style().
  function V2() { return ST && look() === 'w1'; }
  function shotDots(n, on, col) {
    if (!(n > 0 && n <= 12)) return '';
    let h = ''; for (let j = 0; j < n; j++) h += '<i' + (j < on ? ' style="background:' + col + ';border-color:' + col + '"' : '') + '></i>';
    return '<em class="sdt">' + h + '</em>';
  }
  function ringHtml(n, text, name, col) {
    n = Math.max(0, Math.min(100, n || 0));
    return '<div class="rn"><i style="--v:' + n + ';--rc:' + col + '"><b>' + esc(text) + '</b></i>' + (name ? '<span>' + esc(name) + '</span>' : '') + '</div>';
  }
  const NET = '<svg class="net" width="62" height="46" viewBox="0 0 62 46"><path d="M3 44V4h56v40" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M3 14h56M3 24h56M3 34h56M13 4v40M23 4v40M33 4v40M43 4v40M53 4v40" stroke="rgba(255,255,255,.3)" stroke-width="1"/></svg>';
  const BALL = '<svg width="16" height="16" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#fff" stroke="#111" stroke-width="1.2"/><path d="M10 5l4 3-1.5 5h-5L6 8z" fill="#111"/></svg>';
  const GLOVE = '<svg width="30" height="34" viewBox="0 0 40 46"><rect x="6" y="16" width="26" height="24" rx="8" fill="#7ee2a0"/><rect x="6" y="4" width="6" height="18" rx="3" fill="#7ee2a0"/><rect x="13" y="1" width="6" height="20" rx="3" fill="#7ee2a0"/><rect x="20" y="2" width="6" height="19" rx="3" fill="#7ee2a0"/><rect x="27" y="6" width="6" height="16" rx="3" fill="#7ee2a0"/><rect x="10" y="38" width="18" height="7" rx="2" fill="#3fae6b"/></svg>';
  function short(n) { n = String(n || '').trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; }
  // lab-look-v1: the pieces a card is put together from. Every card ends with something to look at: when nothing else is there, the score
  // with both crests over the match's own time line (goals and red cards where they happened) stands in for a second line of words.
  const home1 = t => t.h !== 0;
  function lineHtml(t, min) {
    const n = parseInt(min, 10) || 0, top = n > 90 ? 120 : 90, L = (Array.isArray(t.ev) ? t.ev : []).filter(e => e && Number.isFinite(+e.t)).slice(-9);
    return '<div class="lbt"><u style="width:' + Math.min(100, 100 * n / top).toFixed(1) + '%"></u><s style="left:50%"></s>' + L.map(e => '<i class="' + (e.o ? 'a' : 'b') + (e.k === 'r' ? ' rd' : '') + '" style="left:' + Math.min(98, 100 * e.t / top).toFixed(1) + '%"></i>').join('') + '</div>';
  }
  function scoreHtml(t, from) {
    const s = Array.isArray(t.sc) && t.sc.length === 2 ? t.sc : null; if (!s) return '';
    // score-out-v1 (jacob 12-22 22:21 KST '울브스 로고가 오른쪽으로 … 0오른쪽으로'): crest 2 : 0 crest, both crests on the outside
    const us = [crest(t.lu, t.nu, t.c1), '<b>' + odo(s[0], 'sc|u', from && from[0]) + '</b>'], th = [crest(t.lt, t.nt, t.c2), '<b>' + odo(s[1], 'sc|t', from && from[1]) + '</b>'], L = home1(t) ? us : th, R = home1(t) ? th : us;
    return '<div class="lbs">' + L[0] + L[1] + '<em>:</em>' + R[1] + R[0] + '</div>';
  }
  const matchHtml = (t, min) => { const s = scoreHtml(t); return s ? '<div class="lbm">' + s + lineHtml(t, min) + '</div>' : ''; };
  // the flow of the match: five-minute columns, ours up and theirs down, on a minute scale, with the goals where they fell; while the match
  // is young, one ball for each shot instead
  function flowHtml(c, t, min) {
    const bn = c.k === 'race' ? 0 : (c.bars || []).length, n = Math.max(1, parseInt(min, 10) || 0), from = bn >= 18 ? Math.max(0, Math.ceil(n / 5) - bn) : 0, top = Math.max(15, Math.ceil(Math.max(n, (from + bn) * 5) / 15) * 15), sh = Array.isArray(t.sh) ? t.sh.filter(s => s && Number.isFinite(+s[0])) : [];
    const b = (c.bars || []).map(v => Math.max(-100, Math.min(100, +v || 0))), step = c.k === 'race' ? top / Math.max(1, b.length) : 5, balls = n <= 25 && sh.length > 0, seen = {};
    let h = '';
    if (balls) h = sh.slice(-14).map(s => { const k = s[0] + '|' + s[1], j = seen[k] = (seen[k] || 0) + 1; return '<i class="lbb ' + (s[1] ? 'a' : 'b') + '" style="left:' + (100 * Math.min(top, s[0]) / top).toFixed(1) + '%;--j:' + (j - 1) + '"></i>'; }).join('');
    else if (!b.some(v => Math.abs(v) >= 8)) return '';
    else h = b.map((v, i) => Math.abs(v) < 2 ? '' : '<s class="' + (v > 0 ? 'a' : 'b') + '" style="left:' + (100 * (from + i) * step / top).toFixed(2) + '%;width:' + (100 * step / top * .82).toFixed(2) + '%;height:' + Math.round(4 + 22 * Math.abs(v) / 100) + 'px"></s>').join('');
    const goals = (t.ev || []).filter(e => e && e.k === 'g').slice(-7).map(e => '<em class="' + (e.o ? 'a' : 'b') + '" style="left:' + (100 * Math.min(top, e.t) / top).toFixed(1) + '%">' + (e.o && okFace(e.f) ? '<i style="background-image:url(' + e.f + ')"></i>' : BALL) + '</em>').join('');
    let ticks = ''; const every = top > 60 ? 30 : 15, at = [];   // flow-end-v1 (QA 12-22): the scale always names its own end, so no column stands past the last figure
    for (let m = 0; top - m > top * .17; m += every) at.push(m);
    for (const m of at.concat(top)) ticks += '<b style="left:' + (100 * m / top).toFixed(1) + '%">' + m + '</b>';
    return '<div class="lbg">' + crest(t.lu, t.nu, t.c1) + crest(t.lt, t.nt, t.c2) + '<div>' + h + goals + ticks + '</div></div>';
  }
  // the league places of the season as one line, first place at the top; the best, the worst and today's place carry their number
  function pathHtml(v) {
    const W = 230, H = 56, hi = Math.min.apply(null, v), lo = Math.max.apply(null, v), x = i => 8 + i * (W - 40) / (v.length - 1), y = p => 8 + (H - 16) * (p - hi) / Math.max(1, lo - hi), k = v.length - 1;
    const pt = v.map((p, i) => x(i).toFixed(1) + ' ' + y(p).toFixed(1)).join(' L');
    return '<svg class="lbq" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><path class="ar" d="M' + pt + ' L' + x(k).toFixed(1) + ' ' + H + ' L8 ' + H + ' Z"/><path class="ln" pathLength="1" d="M' + pt + '"/><circle cx="' + x(k).toFixed(1) + '" cy="' + y(v[k]).toFixed(1) + '" r="5"/><text x="' + (x(k) + 9).toFixed(1) + '" y="' + (y(v[k]) + 5).toFixed(1) + '">' + v[k] + '</text></svg>';
  }
  const okFace = f => /^\/img\/p?face\/\d+$/.test(f || '');
  // note-two-v1: a note whose title is a sentence of its own keeps it on the first small line, the figures go on the second.
  const two = (c, u) => c.k === 'note' && String(c.top || '').length > 9 && u.indexOf(c.top + ' · ') === 0 ? c.top.replace(/^오늘 상대 /, '') + '\n' + u.slice(c.top.length + 3) : u;
  // shirt-v1: under a photo lies the man's shirt with his number (a plain figure when the number is not known), so a missing photo never leaves a blank man
  let nos = {}, shirtC = '';
  const shirt = nm => { const n = +nos[nm]; return n > 0 && n < 100 ? '<svg viewBox="0 0 29 29"><path d="M10 6 4.5 9 2.5 14.5 7 16V25H22V16L26.5 14.5 24.5 9 19 6C17.5 8.5 11.5 8.5 10 6Z" fill="' + shirtC + '"/><text x="14.5" y="20.5" text-anchor="middle" font-size="10" font-weight="900" fill="' + ink(shirtC) + '">' + n + '</text></svg>' : MAN; };
  const photo = (f, cls, nm) => '<div class="fc ' + cls + '">' + shirt(nm) + (okFace(f) ? '<i style="background-image:url(' + f + ')"></i>' : '') + '</div>';   // a plain figure sits under the photo and shows only when there is no photo; never a letter
  const chips = L => L.length ? '<div class="kp">' + L.map(v => '<div><b' + (v.hi ? ' class="hi"' : '') + '>' + odo(v.v) + '</b><span>' + esc(v.k) + '</span></div>').join('') + '</div>' : '';
  // keeper-row-v1 (coordinator 12-22: 'Araki 선방 7개' had only a crest): one ball per shot on target, saved ones lit
  function saveHtml(sv, sot) {
    const n = Math.min(12, Math.max(sv, sot > 0 ? sot : 0)); let h = '';
    for (let i = 0; i < n; i++) h += '<i' + (i < sv ? ' class="on"' : '') + '></i>';
    return '<div class="bn"><b>' + odo(sv) + '</b><small>선방</small></div><div class="svr"><div>' + h + '</div><small>' + (sot > 0 && sot >= sv ? '상대 유효 슈팅 ' + sot + '개 중' : '오늘 막은 슈팅') + '</small></div>';
  }
  // several figures of the two sides, one row each: figure, bar, name, bar, figure (never the shape of a score)
  function cmpHtml(c, d, turn, t) {
    const hs = i => c.sc ? '<b class="lbsco' + (+c.sc[i] >= +c.sc[1 - i] ? ' on' : '') + '">' + odo(c.sc[i], 'half|' + i) + '</b>' : '';
    return '<div class="cb v2 lbc' + (c.away ? ' aw' : '') + '">' + tbHtml(d.min, c.web || c.tag, turn[0]) + crest(t.lu, t.nu, t.c1) + hs(0) + '<div class="lbr">' + c.rows.slice(0, 3).map(r => { const a = Math.max(0, +r.a || 0), b = Math.max(0, +r.b || 0), m = Math.max(a, b, 1);
      return '<div class="' + (a > b ? 'la' : b > a ? 'lb' : '') + '"><b>' + odo(r.a) + '</b><s class="l"><i class="v2g" style="width:' + Math.round(100 * a / m) + '%"></i></s><u>' + esc(r.k) + '</u><s><i class="v2g" style="width:' + Math.round(100 * b / m) + '%"></i></s><b>' + odo(r.b) + '</b></div>'; }).join('') + '</div>' + hs(1) + panel(t.lt, t.nt, t.c2) + turn[1] + '</div>';
  }
  const FORM = { W: '승', D: '무', L: '패' }, formHtml = f => /^[WDL]{1,5}$/.test(f || '') ? '<div class="fm">' + f.split('').map(x => '<i class="' + x + '">' + FORM[x] + '</i>').join('') + '</div>' : '';
  // the next match: both sides' place and last five, the last meeting, and who of ours may miss it
  function nextHtml(c, d, turn, t) {
    const x = t.nx, row = (logo, n, col, pos, f) => '<div>' + crest(logo, n, col) + '<span>' + esc(short(n)) + '</span><b>' + (pos > 0 ? pos + '위' : '') + '</b>' + formHtml(f) + '</div>';
    const who = (Array.isArray(x.men) ? x.men : []).slice(0, 1).map(p => '<div class="p3" style="--rc:#ff9d4d;--rt:#ffbe8a">' + photo(p.f, '', p.n) + '<div><span>' + esc(p.n) + '</span><b>' + esc(p.v) + '</b></div></div>').join('');
    return '<div class="cb v2 lbn" style="--c1:' + hex(x.c, '#5a2a80') + '">' + tbHtml(d.min, '다음 경기 · ' + [x.home ? '홈' : '원정', x.comp, x.last ? '지난 대결 ' + x.last : ''].filter(Boolean).join(' · '), '') +
      '<div class="bn"><b>' + odo(x.days) + '<small>일 뒤</small></b></div><div class="lbf">' + row(t.lu, t.nu, t.c1, x.me, x.fa) + row(x.logo, x.opp, x.c, x.pos, x.fb) + '</div>' + who + panel(x.logo, x.opp, x.c) + turn[1] + '</div>';
  }
  // a headline that would wrap is set a little smaller to stay on one line; only a really long one takes two (one read per new card)
  function fitHead(box) {
    const b = box.querySelector('.v2 .tx>b'); if (!b || !b.clientWidth) return;
    b.style.cssText = 'display:block;white-space:nowrap;-webkit-line-clamp:none';
    const need = b.scrollWidth, room = b.clientWidth, size = parseFloat(getComputedStyle(b).fontSize);
    if (need <= room) return;
    const fit = Math.floor(size * room / need * 2) / 2;
    if (fit >= 16) b.style.fontSize = fit + 'px'; else b.style.cssText = '';
  }
  function v2(c, d, o) {
    nos = d.tm && d.tm.no || {}; shirtC = hex(o.c1, '#7a2a9a');
    const key = c.key || c.k, raw = d.tm || {}, c1 = shirtC, theirs = hex(c.c2, '#7d3535'), t = Object.assign({ c1: c1, c2: theirs }, raw), n = parseInt(d.min, 10) || 0;
    const stats = c.stats || [], tag = String(c.tag || '정보'), turn = [o.turn[0], ''], num = v => parseInt(v, 10) || 0, low = v => v <= 62 ? '#ff5a5f' : v <= 70 ? '#ff9d4d' : '#ffca52';
    if (t.nx && /^다음 경기/.test(tag)) return nextHtml(c, d, turn, t);
    let hero = '', mid = '', side = '', head = String(o.head || '').replace(/^감독 통산 /, '통산 '), under = o.pp || (o.under ? '<small>' + esc(two(c, o.under)) + '</small>' : ''), words = true, face = '', cap = '', foe = c.opp === true || /^상대/.test(tag);
    // a booking, from the card page or from a note about it: who, when, and what one more would mean
    let bk = null, lab = '';
    const gx = c.gx && typeof c.gx === 'object' ? c.gx : null;
    if (c.k === 'card' && c.rows && c.rows.length === 1) { const r = c.rows[0]; bk = (t.bk || []).find(b => b.n === r.k) || { n: r.k, t: num(r.b), f: r.f, y: r.yel }; }
    else if (/경고/.test(tag) && !(c.rows && c.rows.length > 1)) { const said = String(o.head || '') + ' ' + String(o.under || ''); bk = (t.bk || []).find(b => b.n && said.indexOf(b.n) >= 0) || null; }
    if (bk) {
      foe = !!(bk.o || c.opp); hero = photo(bk.f, 'xl', bk.n); head = bk.n; face = '';
      under = '<small>' + esc((bk.t ? bk.t + '′에 ' : '') + '경고 · 한 장 더면 퇴장') + '</small>';
      side = chips([bk.y > 0 ? { v: String(bk.y), k: '시즌 경고' } : null, n && n < 90 ? { v: String(90 - n), k: '남은 분' } : null].filter(Boolean)) + '<div class="sc yw"><i class="fp"></i></div>';
    } else if (Array.isArray(c.sf) && c.sf.length) {
      // how the substitutes are doing: each one's photo with what he has done since he came on
      const one = c.sf.length === 1, p = c.sf[0], come = r => r.on + '′ 투입 · ' + r.el + '분째', best = r => (r.it || []).find(v => v[0] === '평점') || (r.it || [])[0] || ['', ''], ink = r => r.tone === 'good' ? '--rc:#4be08e;--rt:#8df0b8' : r.tone === 'low' ? '--rc:#ff9d4d;--rt:#ffbe8a' : '--rc:#8b5cc4;--rt:#fff';
      if (one) { hero = photo(p.f, 'xl', p.n); head = p.n; under = '<small>' + esc(come(p)) + '</small>'; side = chips((p.it || []).slice(0, 3).map(v => ({ k: v[0], v: v[1], hi: v[0] === '평점' && p.tone === 'good' }))); }
      else { words = false; mid = c.sf.slice(0, 2).map(r => '<div class="p3 sf" style="' + ink(r) + '">' + photo(r.f, '', r.n) + '<div><span>' + esc(r.n + ' · ' + r.on + '′ 투입') + '</span><b>' + esc((r.it || []).slice(0, 2).map(v => v[0] + ' ' + v[1]).join(' · ')) + '</b></div></div>').join(''); }
    } else if (c.k === 'star' || (c.k === 'note' && stats.length && okFace(c.face))) {
      const hi = stats.find(v => v.hi), rest = stats.filter(v => !v.hi && String(v.v).trim() !== '0'), many = (Array.isArray(c.faces) ? c.faces : []).filter(okFace).slice(0, 3), goal = c.k === 'note';
      face = okFace(c.face) ? c.face : '';
      if (goal && t.sc) { hero = scoreHtml(t, [Math.max(0, t.sc[0] - 1), t.sc[1]]).replace('class="lbs"', 'class="lbs xl"'); side = chips(rest.filter(v => v.k === '시즌 골').slice(0, 1)); }
      else { if (many.length) hero = '<div class="fs">' + many.map(f => photo(f, 'md')).join('') + '</div>';
        else {
          const text = String(o.head) + ' ' + String(o.under), of = /(\d+)\s*(?:골|개|번)?\s*중\s*(\d+)/.exec(text), left = stats.find(v => /까지$/.test(v.k || '')), pc = hi && /^(\d{1,3})%$/.exec(String(hi.v)) || /(\d{1,3})%/.exec(text);
          const part = of && +of[1] > 0 ? 100 * of[2] / of[1] : pc ? +pc[1] : hi && left ? 100 * num(hi.v) / Math.max(1, num(hi.v) + num(left.v)) : NaN;
          if (Number.isFinite(part) && part <= 100 && !face) hero = ringHtml(Math.round(part), hi ? String(hi.v) : pc[1] + '%', '', '#ff4a86').replace('class="rn"', 'class="rn ck"');
          else if (hi) hero = '<div class="bn"><b>' + odo(hi.v) + '</b><small>' + esc(hi.k) + '</small></div>';
        }
        const wdl = ['승', '무', '패'].map(k => stats.find(v => v.k === k)), sum = wdl.every(Boolean) ? wdl.reduce((x, v) => x + num(v.v), 0) : 0;
        if (sum || c.ring || c.scene || c.zones && Array.isArray(c.zones.on)) hero = '';
        if (sum) side = '<div class="lbw"><div>' + wdl.map((v, i) => num(v.v) ? '<i class="v2g ' + 'WDL'[i] + '" style="width:' + (100 * num(v.v) / sum).toFixed(1) + '%"></i>' : '').join('') + '</div><p>' + wdl.map(v => '<b>' + odo(v.v) + '</b>' + v.k).join(' ') + '</p></div>';
        else side = chips(rest.slice(0, 2)); }
    } else if (c.k === 'rank') {
      const m = /(\d+)위/.exec(String(c.main || '')), rows = c.rows || [], me = rows.findIndex(r => r && r.on), at = me < 0 ? rows : rows.slice(Math.max(0, Math.min(me - 1, rows.length - 3)), Math.max(0, Math.min(me - 1, rows.length - 3)) + 3);
      if (m) { hero = '<div class="bn rk"><b>' + odo(m[1], 'rank') + '</b><small>위</small></div>'; }
      if (at.length) { words = false; mid = '<div class="lt">' + at.map(r => '<div' + (r.on ? ' class="on"' : '') + '><i>' + esc(num(r.a) || '') + '</i>' + crest(r.logo, r.k, r.c) + '<span>' + esc(r.k) + '</span>' + (r.live ? '<em>' + esc(r.live) + '</em>' : '') + '<b>' + esc(num(r.b) || r.b || '') + '</b></div>').join('') + '</div>'; }
      side = o.side; if (mid && side.indexOf('class="rw"') >= 0) { side = ''; mid = mid.replace('class="lt"', 'class="lt so"'); }   // rank-once-v1 (QA 12-22): the table is drawn once, the right side keeps only a different value
    } else if (c.bars && (c.k === 'flow' || c.k === 'half' || c.k === 'race')) {
      const m = /([\d.]+)\s*–\s*([\d.]+)\s*$/.exec(head), parts = String(o.under || '').split('·').map(s => s.trim()).filter(Boolean), span = parts.find(s => /최근/.test(s)) || '';
      if (m) { under = '<small>' + esc((span ? span + ' ' : '') + head.replace(m[0], '').trim() + ' ' + m[1] + '\u00a0대\u00a0' + m[2]) + '</small>'; head = parts.find(s => s !== span) || (+m[1] > +m[2] ? '우리 쪽 흐름' : +m[1] < +m[2] ? '상대 쪽 흐름' : '팽팽한 흐름'); }
      mid = flowHtml(c, t, n);
    } else if (c.k === 'other' && (o.list || []).length) {
      words = false; hero = '<div class="lbh"><b>다른 경기장</b><small>' + esc(o.under.replace(/^다른 경기장( · )?/, '')) + '</small></div>';
      mid = '<div class="lt">' + o.list.slice(0, 3).map(r => '<div' + (r.on ? ' class="on"' : '') + '><i class="dt" style="background:' + hex(r.c1, '#8b5cc4') + '"></i><span>' + esc(r.a) + '</span><b>' + esc(r.k) + '</b><span style="text-align:right">' + esc(r.b) + '</span><i class="dt" style="background:' + hex(r.c2, '#8b5cc4') + '"></i></div>').join('') + '</div>';
    } else if (key === 'tired' && c.rows && c.rows.length) {
      words = false;
      mid = '<div class="ps3">' + c.rows.slice(0, 3).map(r => { const p = /^\d{1,3}%$/.test(String(r.b || '').trim()), v = num(r.b), bench = /^벤치/.test(r.k || ''), col = bench ? '#4fe09a' : p ? low(v) : '#facc15';
        return '<div class="p3" style="--rc:' + col + ';--rt:' + col + '">' + photo(r.f, '', String(r.k || '').replace(/^벤치\s*/, '')) + '<div><span>' + esc(r.k) + '</span><b>' + (p ? odo(v) + '%' : '<em class="ycs"></em> ' + esc(String(r.b || '').replace(/^경고\s*/, '') || '경고')) + '</b>' + (p ? '<u><i class="v2g" style="width:' + v + '%"></i></u>' : '') + '</div></div>'; }).join('') + '</div>';
    } else if (c.cond && c.cond.length) {
      words = false; hero = '<div class="lbh"><b>' + esc(head) + '</b><small>' + esc(o.under) + '</small></div>';
      mid = '<div class="ps3">' + c.cond.slice(0, 2).map(r => '<div class="p3" style="--rc:#4fe09a;--rt:#4fe09a">' + photo(r.f, '', r.k) + '<div><span>' + esc(r.k) + '</span><b>' + odo(num(r.b)) + '%</b><u><i class="v2g" style="width:' + num(r.b) + '%"></i></u></div></div>').join('') + '</div>';
    } else if (key === 'keep' && c.n) {
      head = c.n; face = c.f; under = '<small>오늘 골문을 지키고 있어요</small>'; side = saveHtml(+c.sv, +c.sot);
    } else if (c.k === 'note' && gx && (gx.sv || gx.a)) {
      // note-pic-v1: a season or match note brings the values of its own small picture (mod-infm.js notePic)
      if (gx.sv) { head = gx.n || head; face = gx.f; under = '<small>' + esc(c.top && !/경기 숫자/.test(c.top) ? c.top.replace(/^.*· /, '') : '오늘 우리 키퍼') + '</small>'; side = saveHtml(+gx.sv, +gx.sot); }
      else return duoHtml({ k: 'duo', tag: gx.k || tag, a: String(gx.a), b: String(gx.b), la: gx.l || '', p: +gx.p, c1: c.c1, c2: c.c2 }, d, turn);
    } else if (key === 'def' && Array.isArray(c.men) && c.men.length) {
      const p = c.men[0]; hero = photo(p.f, 'xl', p.n); head = p.n; under = '<small>오늘 수비 1위</small>';
      side = chips([[p.tk, '태클'], [p.ic, '가로채기'], [p.cl, '걷어내기']].filter(v => v[0] > 0).sort((x, y) => y[0] - x[0]).slice(0, 2).map((v, i) => ({ v: String(v[0]), k: v[1], hi: !i }))) +
        (c.men[1] ? '<div class="lbd">' + c.men.slice(1, 3).map(q => '<div>' + photo(q.f, 'xs', q.n) + '<b>' + ((+q.tk || 0) + (+q.ic || 0) + (+q.cl || 0)) + '</b></div>').join('') + '</div>' : '');
    } else if (key === 'def') {
      const L = (c.rows || []).slice(0, 3).map(r => { const w = String(r.k || '').split(' '); return { v: r.b, k: w.pop(), n: w.join(' ') }; });
      hero = '<div class="sc sv">' + NET + '<span class="gl">' + GLOVE + '</span><span class="sh">' + BALL + '</span></div>';
      side = L.length ? '<div class="kp">' + L.map(v => '<div><b>' + odo(v.v) + '</b><span>' + esc(v.n) + '<br>' + esc(v.k) + '</span></div>').join('') + '</div>' : '';
    } else if (key === 'half1') {
      // half-home-v1: c.sc and the figures are home first (c.mh = we are the home side); an older lease has the score in the words only
      const hf = Array.isArray(c.sc) && c.sc.length === 2, m = hf ? ['', String(+c.sc[0] || 0), String(+c.sc[1] || 0)] : /(\d+)\s*–\s*(\d+)/.exec(String(c.main || '')), away = hf && c.mh === false;
      const L = stats.map(v => { const p = /^([\d.]+)\s*[–-]\s*([\d.]+)$/.exec(String(v.v || '')), q = /^(\d{1,3})%$/.exec(String(v.v || '')); return p ? { k: v.k, a: p[1], b: p[2] } : q ? { k: v.k, a: away ? String(100 - q[1]) : q[1], b: away ? q[1] : String(100 - q[1]) } : null; }).filter(Boolean);
      const T2 = away ? Object.assign({}, t, { lu: t.lt, nu: t.nt, c1: t.c2, lt: t.lu, nt: t.nu, c2: t.c1 }) : t;
      if (m && L.length) return cmpHtml({ tag: '전반 요약' + (hf && c.main ? ' · ' + c.main : ''), rows: L, sc: [m[1], m[2]], away: away }, d, turn, T2);
    } else if (key === 'late') {
      const m = /남은\s*(\d+)분/.exec(String(c.main || '')), left = m ? +m[1] : 0;
      hero = ringHtml(m ? Math.round(100 * (90 - left) / 90) : 100, m ? left + '분' : '+', '', '#ff4a86').replace('class="rn"', 'class="rn ck"');
      side = matchHtml(t, d.min);
    }
    // Generic hero fields, so a new card needs no new drawing code (all optional, all checked; a bad value draws nothing):
    //   big {v, u}  one large figure at the left      ring {p 0-100, t}  one ring at the left      scene 'goal'|'save'|'card'|'red'|'post'
    //   tw [{k, a, b}]  up to three two-sided bars     zones {v:[numbers], on}  small columns (goal-time blocks)     pips {n, on}  progress boxes
    const fin = v => Number.isFinite(+v);
    if (gx && c.k === 'note' && !hero && !mid && !side && !(c.stats && c.stats.length)) {
      if (okFace(gx.f)) face = gx.f;
      // the note's own title goes to the top line in place of '시즌' or '경기 숫자', so the second line has room for its own words
      const ttl = String(c.top || '').replace(tag + ' · ', '').trim();
      if (ttl && ttl.length <= 18 && !bk) { lab = ttl; under = c.sub && !twin(head, c.sub) ? '<small>' + esc(c.sub) + '</small>' : ''; }
      if (gx.wdl) side = formHtml(gx.wdl).replace('"fm"', '"fm big"');
      else if (Array.isArray(gx.pie)) side = gx.pie.slice(0, 2).map((p, i) => ringHtml(+p.p, /\d/.test(p.t) ? p.t : Math.round(p.p) + '%', /\d/.test(p.t) ? '' : p.t, i ? '#8b5cc4' : '#ff4a86').replace('class="rn"', 'class="rn ck"')).join('');
      else if (fin(gx.bar)) side = '<div class="gb"><b>' + odo(Math.round(gx.bar)) + '</b><s><i class="v2g" style="width:' + Math.max(2, Math.min(100, +gx.bar)) + '%"></i>' + (fin(gx.mark) ? '<u style="left:' + Math.max(0, Math.min(100, +gx.mark)) + '%"></u>' : '') + '</s></div>';
      else if (Array.isArray(gx.top)) side = '<div class="lt gt">' + gx.top.slice(0, 3).map(r => '<div' + (r.me ? ' class="on"' : '') + '><i>' + esc(r.n) + '</i><span>' + esc(r.k) + '</span><b>' + esc(r.v) + '</b></div>').join('') + '</div>';
      else if (/^[\d., -]{8,400}$/.test(gx.line || '')) side = '<svg class="gl2" width="180" height="54" viewBox="-5 -1 130 38" preserveAspectRatio="none"><polyline points="' + gx.line + '" fill="none" stroke="#ff4a86" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
      else if (gx.ic) hero = '<div class="gi">' + esc(gx.ic) + '</div>';
      if (side) o.side = '';
    }
    if (!hero && c.big && c.big.v != null && String(c.big.v).length <= 6) hero = '<div class="bn rk"><b>' + odo(c.big.v) + '</b>' + (c.big.u ? '<small>' + esc(String(c.big.u).slice(0, 6)) + '</small>' : '') + '</div>';
    if (!hero && c.ring && fin(c.ring.p)) hero = ringHtml(+c.ring.p, String(c.ring.t == null ? Math.round(c.ring.p) : c.ring.t).slice(0, 5), '', hex(c.ring.c, '#ff6fa3')).replace('class="rn"', 'class="rn ck"');
    if (!hero && c.scene) hero = c.scene === 'goal' ? '<div class="sc">' + NET + '<span class="fy">' + BALL + '</span></div>' : c.scene === 'save' ? '<div class="sc sv">' + NET + '<span class="gl">' + GLOVE + '</span><span class="sh">' + BALL + '</span></div>' :
      c.scene === 'post' ? '<div class="sc po">' + NET + '<span class="pb">' + BALL + '</span></div>' : c.scene === 'card' || c.scene === 'red' ? '<div class="sc yw' + (c.scene === 'red' ? ' rd' : '') + '"><i class="fp"></i></div>' : '';
    // figures about shots and chances get their bars; every other line of words gets the score and the time line below
    if (!mid && Array.isArray(c.tw) && (c.k !== 'note' || /슈팅|기대|찬스|공격|골문|밀/.test(head + o.under))) { const L = c.tw.filter(r => r && fin(r.a) && fin(r.b)).slice(0, 3); if (L.length) side = '<div class="lbr sm">' + L.map(r => { const m = Math.max(+r.a, +r.b, .01);
      return '<div class="' + (+r.a > +r.b ? 'la' : +r.b > +r.a ? 'lb' : '') + '"><b>' + esc(r.a) + '</b><s class="l"><i class="v2g" style="width:' + Math.round(100 * r.a / m) + '%"></i></s><u>' + esc(r.k) + '</u><s><i class="v2g" style="width:' + Math.round(100 * r.b / m) + '%"></i></s><b>' + esc(r.b) + '</b></div>'; }).join('') + '</div>'; }
    //   path [league places, oldest first]     scale {n, a, b, ka, kb} two places on one line of n     pair [{k, v}] two figures as bars
    if (Array.isArray(c.path) && c.path.length >= 4 && c.path.every(v => +v > 0)) side = pathHtml(c.path.slice(-46).map(Number));
    if (c.scale && c.scale.n > 1 && fin(c.scale.a) && fin(c.scale.b)) { const at = v => (100 * (Math.max(1, Math.min(c.scale.n, +v)) - 1) / (c.scale.n - 1)).toFixed(1);
      side = '<div class="lbhs"><s></s><u class="v2g" style="left:' + Math.min(at(c.scale.a), at(c.scale.b)) + '%;width:' + Math.abs(at(c.scale.a) - at(c.scale.b)).toFixed(1) + '%"></u><i style="left:' + at(c.scale.a) + '%"><b>' + esc(c.scale.a) + '위</b><small>' + esc(c.scale.ka) + '</small></i><i class="on" style="left:' + at(c.scale.b) + '%"><b>' + esc(c.scale.b) + '위</b><small>' + esc(c.scale.kb) + '</small></i></div>'; }
    if (Array.isArray(c.pair) && c.pair.length === 2 && c.pair.every(v => v && fin(v.v) && +v.v >= 0)) { const mx = Math.max(+c.pair[0].v, +c.pair[1].v, 1); if (!c.ring) hero = '';
      side = '<div class="lbp">' + c.pair.map((v, i) => '<div' + (i ? ' class="on"' : '') + '><span>' + esc(v.k) + '</span><s><i class="v2g" style="width:' + Math.round(100 * v.v / mx) + '%"></i></s><b>' + odo(v.v) + '</b></div>').join('') + '</div>'; }
    if (c.zones && Array.isArray(c.zones.v) && c.zones.v.length >= 3 && c.zones.v.length <= 9 && c.zones.v.every(fin)) {
      const lo = Array.isArray(c.zones.b) && c.zones.b.length === c.zones.v.length && c.zones.b.every(fin) ? c.zones.b : null, mx = Math.max.apply(null, c.zones.v.concat(lo || []).map(Number).concat([1]));
      if (lo) side = '<div class="lbz">' + c.zones.v.map((v, i) => '<div' + (i === c.zones.on || Array.isArray(c.zones.on) && c.zones.on.indexOf(i) >= 0 ? ' class="on"' : '') + '><s><i class="v2h" style="height:' + Math.round(2 + 26 * Math.max(0, +v) / mx) + 'px"></i></s><u><i style="height:' + Math.round(2 + 26 * Math.max(0, +lo[i]) / mx) + 'px"></i></u></div>').join('') + '<p><b>득점</b><b>실점</b></p></div>';
      else
      side = '<div class="zn">' + c.zones.v.map((v, i) => '<i' + (i === c.zones.on ? ' class="on"' : '') + '><u class="v2h" style="height:' + Math.round(4 + 44 * Math.max(0, +v) / mx) + 'px"></u></i>').join('') + '</div>';
    }
    if (c.pips && c.pips.n >= 2 && c.pips.n <= 12 && c.pips.on >= 0 && c.pips.on <= c.pips.n) { let h = ''; for (let j = 0; j < c.pips.n; j++) h += '<i' + (j < c.pips.on ? ' class="on"' : '') + '></i>'; under = '<small>' + esc(o.under) + '</small><div class="pp">' + h + '</div>'; }
    if (!mid && !side && c.rows && c.rows.length && !c.rows.every(r => squash(head).indexOf(squash(r.b)) >= 0)) side = o.side;
    if (!mid && !side && (!hero || c.k !== 'star')) side = matchHtml(t, d.min);
    if (!hero && !mid && !side && !face) side = '<div class="lbs">' + crest(t.lu, t.nu, t.c1) + '<em>vs</em>' + crest(t.lt, t.nt, t.c2) + '</div>';
    const frame = c.urgent || /퇴장/.test(tag) ? ' red' : c.major && (c.k === 'note' || c.k === 'other') && !foe && !/실점/.test(tag) && !bk ? ' gold' : '';
    return '<div class="cb v2 k-' + esc(String(key).replace(/[^a-z0-9]/gi, '')) + frame + (mid && words ? ' gr' : '') + '" style="--c1:' + c1 + ';--c2:' + theirs + '">' + tbHtml(d.min, (foe && bk ? '상대 ' : '') + (lab || tag), turn[0]) +
      hero + (words ? '<div class="tx' + (String(head).length > (mid ? 8 : side && hero ? 7 : side ? 11 : 16) ? ' w2' : (hero || c.k === 'note') && String(head).length < 11 ? ' t2' : '') + '"><b>' + esc(head) + '</b>' + under + '</div>' : '') + mid + side + (foe ? panel(t.lt, t.nt, t.c2, face) : panel(t.lu, t.nu, t.c1, face)) + '</div>';
  }
  function cardHtml(c, d) {
    const turn = turnHtml(d, c);
    if (V2() && Array.isArray(c.boot) && c.boot.length) return bootHtml(c, d, turn);
    if (V2() && c.k !== 'stat' && c.rows && c.rows.length && c.rows.every(r => r && r.a !== '' && r.b !== '' && Number.isFinite(+r.a) && Number.isFinite(+r.b)) && c.k !== 'rank') return cmpHtml(c, d, turn, Object.assign({ c1: hex(c.c1, '#7a2a9a'), c2: hex(c.c2, '#7d3535') }, d.tm));
    if (V2() && c.k === 'duo' && c.a && c.b) return duoHtml(c, d, turn);
    if (V2() && c.k === 'stat' && c.a && c.b && String(c.top || '').indexOf(' / ') > 0) return statHtml(c, d, turn);
    if (c.k === 'duo' && c.a && c.b) return duoHtml(c, d).replace(/<\/div>$/, turn[1] + '</div>');
    if (c.k === 'stat' && c.a && c.b && String(c.top || '').indexOf(' / ') > 0) return statHtml(c, d).replace(/<\/div>$/, turn[1] ? '' : '</div>') + (turn[1] ? '</div>' : '');
    // A list card already shows its figures in the rows; its headline is the card's name.
    const tired = c.key === 'tired' && c.rows && c.rows.length;
    if (tired && V2() && c.rows.length === 1) { const r = c.rows[0], pc = /^\d{1,3}%$/.test(String(r.b || '').trim());
      c = Object.assign({}, c, { main: r.k, top: '', sub: pc ? '체력 ' + r.b + (parseInt(r.b, 10) <= 65 ? ' · 많이 지쳤어요' : '') : /경고/.test(r.b || '') ? '경고 1장 · 한 장 더 받으면 퇴장' : String(r.b || '') }); }
    else if (tired && c.top) c = Object.assign({}, c, { main: c.top + ' ' + c.rows.length + '명', top: '', sub: V2() && c.rows.every(r => /^\d{1,3}%$/.test(String(r.b || '').trim())) ? '체력 낮은 순' : '' });
    if (V2() && c.k === 'card' && c.rows && c.rows.length === 1 && String(c.rows[0].k || '').indexOf(String(c.main || '\u0000')) >= 0) c = Object.assign({}, c, { sub: [c.rows[0].b ? c.rows[0].b + ' 경고' : '', c.sub].filter(Boolean).join(' · '), rows: [] });   // one booked player: his name once
    const list = c.k === 'other' ? c.rows : null;
    if (V2() && c.k === 'other' && c.rows) { const flat = x => String(x || '').replace(/\s+/g, ''), rows = c.rows.filter(r => flat([r.a, r.k, r.b].join('')) !== flat(c.main)); c = Object.assign({}, c, { rows: rows }); }   // 선수 상태 (board-order-v1) comes with its own headline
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
    if (V2()) return v2(c, d, { head: head, under: c.k === 'rank' && side.indexOf('class="ld"') >= 0 ? top : under, pp: pp, side: side, turn: turn, c1: c1, big: big, list: list });
    return '<div class="cb' + (big ? ' big' : '') + (c.urgent ? ' ur' : '') + '" style="--c1:' + (c.urgent ? '#c0392b' : c1) + '">' + face +
      '<div class="tx"><span class="chip' + (c.urgent ? ' ur' : '') + '">' + esc(mnt(d.min)) + ' · ' + esc(c.tag || '정보') + '</span>' + turn[0] +
      '<b>' + esc(head) + '</b>' + (pp || '<small>' + esc(c.k === 'rank' && side.indexOf('class="ld"') >= 0 ? top : under) + '</small>') + '</div>' + side + turn[1] + '</div>';
  }
  function capHtml(c) {
    const av = Y.coachAv && Y.coachAv('');
    return '<div class="cc' + (c.urgent ? ' urgent' : '') + '">' + (av && av.includes('co-ph') ? av : '<span class="co-av">비</span>') +
      '<div><div class="k">' + (c.urgent ? '긴급' : '비서') + (c.minute ? ' · ' + esc(mnt(c.minute)) : '') + '</div><div class="t">' + esc(c.text) + '</div></div></div>';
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
  function cellsHtml(cells) {   // cap-plain-v1: the half-time figures as small cells (first page only)
    if (!Array.isArray(cells)) return '';
    const ok = v => typeof v === 'string' && v.length <= 8 && !/[<>&]/.test(v);
    const h = cells.slice(0, 3).filter(x => x && ok(x.k) && ok(x.a) && (x.b == null || ok(x.b))).map(x => '<span><i>' + esc(x.k) + '</i><b>' + esc(x.a) + '</b>' + (x.b != null ? '<u>:</u><b>' + esc(x.b) + '</b>' : '') + '</span>').join('');
    return h ? '<div class="hc">' + h + '</div>' : '';
  }
  function pages(text) {
    const parts = String(text || '').split(/(?<=[.!?。])\s+/).filter(Boolean).map(x => x + ' ');   // not inside a figure (평점 8.1)
    if (String(text).length <= 46 || parts.length < 2 || parts.filter(x => /[\p{L}\p{N}]/u.test(x)).length < 2) return [String(text)];
    const out = []; let cur = '';
    parts.forEach(s => { if (cur && (cur + s).length > 46) { out.push(cur.trim()); cur = s; } else cur += s; });
    if (cur.trim()) out.push(cur.trim());
    // page-tail-v1 (PC 12-22 56': a page that was only '✨'): a piece with no letter or digit joins the page before it
    for (let i = out.length - 1; i > 0; i--) if (!/[\p{L}\p{N}]/u.test(out[i])) { out[i - 1] += ' ' + out[i]; out.splice(i, 1); }
    if (out.length > 3) out.splice(2, out.length - 2, out.slice(2).join(' '));
    return out;
  }
  function capAlone(c, card) {
    const now = Date.now(), from = Number.isFinite(c.from) && c.from <= now ? c.from : now, end = Number.isFinite(c.end) && c.end > from ? c.end : from + 15000;
    const pg = pages(c.text), each = (end - from) / pg.length, at = Math.max(0, Math.min(pg.length - 1, Math.floor((now - from) / each)));
    recall(c);
    const av = Y.coachAv && Y.coachAv('');   // cap-face-v1 (jacob PC 12-22, 2': the letter '비' stayed after the picture had loaded): the picture arriving redraws the strip
    const key = [c.text, at, c.urgent ? 1 : 0, look(), c.todo || '', av && av.includes('co-ph') ? 1 : 0].join('|');
    if (key === capKey) return capOut;   // the same markup while nothing changed, so the entrance and the time line are not restarted
    const cat = !c.urgent && CATS[c.cat], pl = c.pl, pct = /(\d{1,3})%/.exec(pg[at]);
    const dots = pg.length > 1 ? '<span class="pd">' + pg.map((x, n) => '<i' + (n === at ? ' class="on"' : '') + '></i>').join('') + '</span>' : '';
    let side = '';
    if (pl && pl.n && pg[at].indexOf(pl.n) >= 0) side = '<div class="pf">' + (pl.id ? '<i style="background-image:url(/img/face/' + esc(pl.id) + ')"></i>' : '') +
      '<s>' + MAN + '</s>' + (c.cat === 'fit' && pl.cond ? '<u>' + pl.cond + '%</u>' : '') + '</div>';
    else if (pct && +pct[1] <= 100 && !c.todo) side = '<div class="rg" style="--v:' + (+pct[1]) + '"><i>' + (+pct[1]) + '%</i></div>';
    capKey = key;
    const todo = !c.urgent && typeof c.todo === 'string' && c.todo.length <= 22 ? c.todo : '';
    const old = said.filter(x => x.mid === c.mid && x.t !== c.text).slice(0, 3).map(x => '<div>' + (x.m ? '<b>' + esc(x.m) + '</b> ' : '') + esc(x.t) + '</div>').join('');
    capOut = '<div class="cw"><div class="cs' + (c.urgent ? ' urgent' : '') + '" style="--c1:' + hex(card && card.c1, '#1d4ed8') + '">' +
      (av && av.includes('co-ph') ? av : '<span class="co-av">비</span>') + '<div class="bd"><div class="k"><span>' + (c.urgent ? '긴급' : '비서') +
      (c.minute ? ' · ' + esc(mnt(c.minute)) : '') + '</span>' + (cat ? '<em class="' + cat[1] + '">' + cat[0] + '</em>' : '') + dots + '</div><div class="t">' + mark(pg[at], c.names) + (at === 0 ? cellsHtml(c.cells) : '') + (c.cat === 'res' ? ' <span class="ok">✓</span>' : '') + '</div></div>' +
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
      // lab-card-v1: the stage draws the B card; a coin-shop case or entrance worn on the scorer card keeps the card it was made for
      const wear = (document.getElementById('stRoot') || {}).dataset || {}, own = goal && lk === 'w1' && typeof fj.st === 'string' && fj.st && !wear.fjc && !wear.goal ? fj.st : '';
      put(document.getElementById('ovScorer'), own ? '<div class="cx">' + own + '</div>' : guest ? '<div class="cx">' + guest.replace(/#ovBoard/g, '#ovScorer') + '</div>' : '', 'stp ' + lk);
      const top = (card ? cardHtml(card, live) : '') + (say && joined && card ? capHtml(say) : '');
      if (!top) { if (box) { box.remove(); box = null; shown = ''; } }
      else {
        if (!box || box.parentNode !== host.parentNode) { if (box) box.remove(); box = document.createElement('div'); box.id = 'ovBoard'; shown = ''; host.parentNode.insertBefore(box, host); }
        // board-web-v2: a new card plays its small motions once: 'go' stays 0.95 s and the markup is held that long, so a value
        // that ticks meanwhile does not start them again. 'yagobi.stage.anim' = 'off' (settings) keeps every card still.
        const cid = card ? (card.key || card.k) + '|' + (card.tag || '') : '';
        if (cid !== goId) { goId = cid; goTill = cid && get('yagobi.stage.anim') !== 'off' ? now + 950 : 0; shown = ''; }
        const going = now < goTill, tc = lk + (card ? ' brd' : '') + (say && joined && card ? ' cap' : '') + (going ? ' go' : '');
        if (box.className !== tc) box.className = tc;
        // board-bar-lite (QA 12-22: the board window cost ~9% of a core, the time line animated width and its running animation-delay made
        // the whole card be written again 2–3 times a second): the line scales instead, and the markup is compared without the delay.
        // The turn's start time is part of the comparison, so the line starts again when the same card begins a new turn.
        const same = top.replace(/animation-delay:-[\d.]+s/, 'T' + at);
        if (same !== shown && (!going || !shown)) { box.innerHTML = top; shown = same; } fitHead(box);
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
