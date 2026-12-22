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
    // board-web-v2: the stage's own frame (80 px, round, team-colour rim) and the hero pictures. '#stBoard' keeps it off the scorer box.
    if (ST) node.textContent += [
      // lab-look-v1 (jacob 12-22 18:52 KST picked 'B 데이터 랩' for 정보판 · 득점 카드 · 득점왕 레이스): dark purple plate, the moment and the
      // card's name at the top left, one large figure, plain bars in the middle, a slanted purple-to-pink panel with the crest or the photo at the right.
      '#stBoard #ovBoard.w1{--gold:#ff6fa3;--lb1:#ff4a86;--lb2:#8b5cc4;--dim:#d5c3e4}',
      '#stBoard #ovBoard.w1 .cb{height:104px;border-radius:8px;box-shadow:none;background:linear-gradient(90deg,#160824,#241038)}#stBoard #ovBoard.w1.cap .cb{border-radius:8px 8px 0 0}',
      '#stBoard #ovBoard.w1 .cb:before,#stBoard #ovBoard.w1 .cb:after{display:none}#stBoard #ovBoard.w1 .cb.big{animation:none}',
      '#stBoard #ovBoard.w1 .cb.gold{background:linear-gradient(90deg,#f03c7b,#a02a9c 58%,#5f1aa0)}#stBoard #ovBoard.w1 .cb.gold .pn{background:linear-gradient(115deg,#4b1580,#7c22a8)}#stBoard #ovBoard.w1 .cb.red{background:linear-gradient(90deg,#c81e3c,#7d1038 58%,#3a0a24)}#stBoard #ovBoard.w1 .cb.red .pn{background:linear-gradient(115deg,#7d1038,#c81e3c 60%,#ff5a5f)}',
      '#stBoard #ovBoard.w1 :is(.gold,.red){--gold:#ffe3ee;--dim:#ffe3ee;--lb1:#fff}',
      '#stBoard #ovBoard .v2{gap:16px;padding:27px 164px 9px 16px}#stBoard #ovBoard .v2 .tx{flex:1 1 0;padding:0}#stBoard #ovBoard .v2 .tx b{font-size:21px;font-weight:800;line-height:27px;letter-spacing:-.4px}#stBoard #ovBoard .v2 .tx small{font-size:13px;font-weight:600;line-height:18px;color:var(--dim)}',
      '#stBoard #ovBoard .tb{position:absolute!important;left:16px;top:8px;z-index:4!important;display:flex;align-items:center;white-space:nowrap;font-size:13px;font-weight:700;line-height:17px;color:#e3cdf4}#stBoard #ovBoard .tb b{margin-right:7px;font-weight:800;color:var(--gold)}#stBoard #ovBoard .gold .tb b,#stBoard #ovBoard .red .tb b{padding:0 7px;border-radius:3px;background:#1a0628;color:#ff86b1}#stBoard #ovBoard :is(.gold,.red) .tb{color:#fff}',
      '#stBoard #ovBoard.w1 .pn{position:absolute;right:0;top:0;bottom:0;width:150px;overflow:hidden;clip-path:polygon(36px 0,100% 0,100% 100%,0 100%);background:linear-gradient(115deg,#6a1fa8,#c23291 55%,#ff4a86)}#stBoard #ovBoard .pn .cr{position:absolute;right:26px;top:20px;width:64px;height:64px;font-size:20px}#stBoard #ovBoard .pn .cr.wm{right:-34px;top:-28px;width:160px;height:160px;opacity:.2}#stBoard #ovBoard .pn .cr.wm:not(.img){display:none}',
      '#stBoard #ovBoard .pn .ph{position:absolute;right:0;bottom:0;width:128px;height:104px;object-fit:cover;object-position:50% 10%;-webkit-mask:linear-gradient(270deg,#000 70%,transparent);mask:linear-gradient(270deg,#000 70%,transparent)}#stBoard #ovBoard .pn .ph~.cr{display:none}',
      '#stBoard #ovBoard .v2 .rw,#stBoard #ovBoard .v2 .kp,#stBoard #ovBoard .v2 .ld,#stBoard #ovBoard .v2 .cd,#stBoard #ovBoard .v2 .sk{padding-right:0}#stBoard #ovBoard .v2 .rw{max-width:52%;font-size:13px;line-height:19px}',
      '#stBoard #ovBoard .v2 .kp b{font-size:22px;font-weight:900;line-height:26px;letter-spacing:-.4px}#stBoard #ovBoard .v2 .kp span{font-size:12px;font-weight:600;color:var(--dim)}',
      '#stBoard #ovBoard .bn{flex:none}#stBoard #ovBoard .bn small{display:block;font-size:12px;font-weight:600;line-height:15px;color:var(--dim)}#stBoard #ovBoard .bn b{display:block;font-size:44px;font-weight:900;line-height:46px;letter-spacing:-2px;color:#fff;white-space:nowrap}#stBoard #ovBoard .bn.up2 b{font-size:36px;line-height:38px;color:var(--gold)}#stBoard #ovBoard .bn.up2{text-align:center}',
      '#stBoard #ovBoard .bn.rk{display:flex;align-items:baseline;gap:3px}#stBoard #ovBoard .bn.rk small{font-size:19px;font-weight:800;color:#fff}#stBoard #ovBoard .bn.sc2 b{font-size:54px;line-height:56px;letter-spacing:-2px}#stBoard #ovBoard .bn.sc2 b s{margin:0 6px;text-decoration:none;font-size:34px;opacity:.65;vertical-align:5px}',
      // one digit on its own strip: it climbs to its place when the card comes in, and from the old digit when the figure goes up
      '#stBoard #ovBoard .lod{display:inline-block;height:1em;overflow:hidden;line-height:1em;text-decoration:none;vertical-align:-.12em}#stBoard #ovBoard .lod i{display:block;font-style:normal;transform:translateY(calc(var(--d)*-1em))}@keyframes labUp{from{transform:translateY(calc(var(--f)*-1em))}}#stBoard #ovBoard.go .lod i,#stBoard #ovBoard .lod.ch i{animation:labUp .8s .1s cubic-bezier(.2,.8,.2,1) both}',
      // A : B
      '#stBoard #ovBoard .vs{gap:18px}#stBoard #ovBoard .vn{flex:none;display:flex;align-items:flex-start;gap:9px}#stBoard #ovBoard .vn>div{min-width:52px;max-width:104px}#stBoard #ovBoard .vn b{position:relative;display:block;font-size:38px;font-weight:900;line-height:42px;letter-spacing:-2px;white-space:nowrap;color:#fff}#stBoard #ovBoard .vn.sm b{font-size:28px;letter-spacing:-1.2px}#stBoard #ovBoard .vn>i{font-style:normal;font-size:24px;font-weight:700;line-height:38px;color:#a98cc2}#stBoard #ovBoard .vn small{display:block;font-size:13px;font-weight:600;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--dim)}#stBoard #ovBoard .vs.la .vn>div:last-child b,#stBoard #ovBoard .vs.lb .vn>div:first-child b{color:#b79bd0}',
      '#stBoard #ovBoard .vr{flex:1 1 0;min-width:0;display:grid;gap:7px}#stBoard #ovBoard .vr>div{display:flex;align-items:center;gap:8px;min-width:0;font-size:13px;font-weight:700;line-height:17px;white-space:nowrap}#stBoard #ovBoard .vr u{flex:none;width:36px;text-decoration:none;font-weight:600;color:var(--dim)}#stBoard #ovBoard .vr em{flex:none;min-width:17px;font-style:normal;text-align:right}#stBoard #ovBoard .vr em:last-child{text-align:left}#stBoard #ovBoard .vr s{flex:1 1 0;display:block;height:12px;background:var(--lb2);text-decoration:none}#stBoard #ovBoard .vr s i{display:block;height:100%;border-right:2px solid #1c0b2d;background:linear-gradient(90deg,#a02a9c,var(--lb1))}#stBoard #ovBoard .vr>div>span{min-width:0;overflow:hidden;text-overflow:ellipsis}#stBoard #ovBoard .vr .cr{width:20px;height:20px;font-size:8px}#stBoard #ovBoard .vr .fm{margin:0}#stBoard #ovBoard .vr .fm i{width:19px;height:19px;font-size:12px;line-height:19px;color:#fff}#stBoard #ovBoard .vr .fm .W{background:#1f9d61}#stBoard #ovBoard .vr .fm .D{background:#6b7480}#stBoard #ovBoard .vr .fm .L{background:#d23b46}#stBoard #ovBoard .mf{display:inline-block;width:18px;height:18px;border-radius:50%;background-size:cover;background-position:center top;vertical-align:-4px;margin-right:5px}',
      // the flow graph, the three players, the little table
      '#stBoard #ovBoard .ag{flex:1 1 0;min-width:0;height:68px}#stBoard #ovBoard .gr .tx{flex:0 0 38%}',
      '#stBoard #ovBoard .ps3{flex:1 1 0;min-width:0;display:flex;gap:12px}#stBoard #ovBoard .p3{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8px}#stBoard #ovBoard .p3>.fc{flex:none;width:46px;height:46px;margin:0;border:2.5px solid var(--rc);background:#3a1f55;font-size:17px}#stBoard #ovBoard .p3>div:last-child{flex:1 1 0;min-width:0}#stBoard #ovBoard .p3 span{display:block;font-size:14px;font-weight:700;line-height:18px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#stBoard #ovBoard .p3 b{display:block;font-size:19px;font-weight:900;line-height:22px;color:var(--rt)}#stBoard #ovBoard .p3 u{display:block;height:7px;margin-top:3px;background:#3a1f55;text-decoration:none}#stBoard #ovBoard .p3 u i{display:block;height:100%;background:var(--rc)}',
      '#stBoard #ovBoard .lt{flex:1 1 0;min-width:0;font-size:13px;font-weight:700}#stBoard #ovBoard .lt div{display:flex;gap:8px;height:22px;padding:0 8px;line-height:22px;white-space:nowrap}#stBoard #ovBoard .lt i{flex:none;min-width:12px;font-style:normal;color:var(--dim)}#stBoard #ovBoard .lt span{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}#stBoard #ovBoard .lt .on{background:rgba(255,74,134,.3)}',
      '#stBoard #ovBoard .v2 .ld{gap:5px}#stBoard #ovBoard .v2 .ld div{min-width:46px;padding:5px 6px;border-radius:3px;background:#43225f;font-size:17px;font-weight:900}#stBoard #ovBoard .v2 .ld small{margin-top:2px;font-size:12px;font-weight:600;color:var(--dim)}#stBoard #ovBoard .v2 .ld .on{background:#ff4a86;color:#1a0628}#stBoard #ovBoard .v2 .ld .on small{color:#1a0628}',
      '#stBoard #ovBoard .v2 .fc{position:relative}#stBoard #ovBoard .v2 .fc i{position:absolute;inset:0;width:auto;height:auto}#stBoard #ovBoard .fs{display:flex;flex:none}#stBoard #ovBoard .fc.md{width:50px;height:50px;margin:0 0 0 -12px;font-size:15px;border:2.5px solid var(--gold)}#stBoard #ovBoard .fs .fc.md:first-child{margin-left:0}',
      // 리그 득점왕 레이스: a taller plate, one row a player
      '#stBoard #ovBoard.w1 .cb.bt{display:block;height:auto;background:#180926}#stBoard #ovBoard .bt .bh{display:flex;align-items:center;gap:8px;height:36px;padding:0 14px;font-size:16px;font-weight:800;background:linear-gradient(100deg,#6a1fa8,#c23291 60%,#ff4a86)}#stBoard #ovBoard .bt .bh span{flex:1}#stBoard #ovBoard .bt .bh small{font-size:12.5px;font-weight:600}',
      '#stBoard #ovBoard .br{position:relative;display:flex;align-items:center;gap:9px;height:33px;padding:0 14px;font-size:14.5px;font-weight:700}#stBoard #ovBoard .br:nth-child(even){background:rgba(255,255,255,.035)}#stBoard #ovBoard .br.me{background:#4a1740;z-index:1}#stBoard #ovBoard .br.out{border-top:1px solid #6a3a90}#stBoard #ovBoard .br>i{flex:none;width:20px;font-style:normal;font-weight:900;text-align:center}#stBoard #ovBoard .br .cr{width:22px;height:22px;font-size:8px}#stBoard #ovBoard .br .bf{position:relative;flex:none;width:29px;height:29px;border-radius:50%;overflow:hidden;background:#43225f}#stBoard #ovBoard .br .bf svg{position:absolute;inset:0}#stBoard #ovBoard .br .bf img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 8%;background:#43225f}#stBoard #ovBoard .br>span{flex:none;width:112px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#stBoard #ovBoard .br u{flex:1 1 0;display:block;height:15px;text-decoration:none}#stBoard #ovBoard .br u i{display:block;height:100%;background:linear-gradient(90deg,#4a2470,#7d3aa8)}#stBoard #ovBoard .br.me u i{background:linear-gradient(90deg,#c23291,#ff4a86)}#stBoard #ovBoard .br>b{flex:none;width:32px;font-size:21px;font-weight:900;line-height:24px;letter-spacing:-.6px;text-align:right}#stBoard #ovBoard .br.me>b{color:#ff86b1}#stBoard #ovBoard .br>small{flex:none;width:62px;font-size:12.5px;font-weight:600;text-align:right;white-space:nowrap;color:var(--dim)}#stBoard #ovBoard .br>small em{font-style:normal;color:#4fe09a}',
      '@keyframes labMv{from{transform:translateY(calc(var(--mv)*33px))}}#stBoard #ovBoard.go .br.mv{animation:labMv .6s .3s cubic-bezier(.3,.8,.3,1) both}',
      // the 비서 line joined under the board
      '#stBoard #ovBoard.w1 .cc{border-radius:0 0 8px 8px;border-top:0;box-shadow:none;background:#1c0b2d}#stBoard #ovBoard.w1.brd .cc{margin-top:0}',
      '@container (max-width:520px){#stBoard #ovBoard.w1 .pn{width:96px;clip-path:polygon(24px 0,100% 0,100% 100%,0 100%)}#stBoard #ovBoard .pn .cr{right:14px;top:28px;width:48px;height:48px}#stBoard #ovBoard .pn .ph{width:88px}#stBoard #ovBoard .v2{padding-right:104px}#stBoard #ovBoard .vn b{font-size:30px}#stBoard #ovBoard .vn small{max-width:64px}#stBoard #ovBoard .br>span{width:84px}#stBoard #ovBoard .p3>.fc,#stBoard #ovBoard .v2 .lt{display:none}}',
      '#stBoard #ovBoard .rns{display:flex;gap:14px;flex:none}#stBoard #ovBoard .rn{display:flex;align-items:center;gap:7px;flex:none;font-size:12.5px;font-weight:700}#stBoard #ovBoard .rn span{max-width:74px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
      '#stBoard #ovBoard .rn>i{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--rc) calc(var(--v)*1%),rgba(255,255,255,.12) 0)}#stBoard #ovBoard .rn>i b{width:33px;height:33px;border-radius:50%;background:#0d1018;display:grid;place-items:center;font-size:13px;font-weight:800;font-style:normal}',
      '#stBoard #ovBoard .ycs{flex:none;width:12px;height:17px;border-radius:2.5px;background:#facc15}#stBoard #ovBoard .rn span{max-width:110px}',
      '#stBoard #ovBoard .rn.ck>i{width:56px;height:56px}#stBoard #ovBoard .rn.ck>i b{width:45px;height:45px;font-size:14px}',
      '#stBoard #ovBoard .sc{position:relative;flex:none;width:66px;height:48px}#stBoard #ovBoard .sc .fy{position:absolute;left:24px;top:18px}#stBoard #ovBoard .sc .gl{position:absolute;left:14px;top:6px}#stBoard #ovBoard .sc .sh{position:absolute;left:36px;top:10px}',
      '#stBoard #ovBoard .sc.yw{width:40px;display:grid;place-items:center}#stBoard #ovBoard .sc.yw i{width:26px;height:36px;border-radius:4px;background:linear-gradient(160deg,#ffe066,#facc15);box-shadow:0 4px 12px rgba(250,204,21,.45);transform:rotate(-8deg)}',
      '#stBoard #ovBoard .tw{flex:none;width:250px;display:grid;gap:11px 0;padding-top:8px}#stBoard #ovBoard .tw div{position:relative;display:grid;grid-template-columns:38px 1fr 38px;align-items:center;gap:6px;font-size:12px}#stBoard #ovBoard .tw b:last-of-type{text-align:right}#stBoard #ovBoard .tw u{display:block;height:6px;border-radius:6px;overflow:hidden}#stBoard #ovBoard .tw u i{display:block;height:100%;border-right:2px solid #0c0d13}#stBoard #ovBoard .tw span{position:absolute;left:50%;top:-10px;transform:translateX(-50%);font-size:9.5px;color:#aab2c3;white-space:nowrap}',
      '#stBoard #ovBoard .sc.po .pb{position:absolute;left:-2px;top:-6px}#stBoard #ovBoard .sc.yw.rd i{background:linear-gradient(160deg,#ff6b63,#dc2626);box-shadow:0 4px 12px rgba(239,68,68,.5)}',
      '#stBoard #ovBoard .zn{flex:none;display:flex;align-items:flex-end;gap:4px;height:40px}#stBoard #ovBoard .zn i{display:flex;align-items:flex-end;width:14px;height:100%}#stBoard #ovBoard .zn u{display:block;width:100%;border-radius:3px 3px 0 0;background:rgba(255,255,255,.3)}#stBoard #ovBoard .zn i.on u{background:var(--gold)}',
      '#stBoard #ovBoard .v2 .pp{margin-top:4px}#stBoard #ovBoard .v2 .pp i{height:6px}',
      '@keyframes v2High{from{height:0}}@keyframes v2Post{from{transform:translate(70px,30px);opacity:0}70%{transform:translate(0,0)}to{transform:translate(-26px,-14px)}}#stBoard #ovBoard.go .v2h{animation:v2High .6s .1s cubic-bezier(.2,.8,.2,1) both}#stBoard #ovBoard.go .pb{animation:v2Post .6s .1s ease-out both}',
      // a narrow board (the user may size it down to 420): two rings, shorter bars, two small figures
      '#stBoard{container-type:inline-size}@container (max-width:520px){#stBoard #ovBoard .rns .rn:nth-child(n+3),#stBoard #ovBoard .v2 .kp div:nth-child(n+3){display:none}#stBoard #ovBoard .tw{width:150px}#stBoard #ovBoard .v2{gap:10px;padding-left:14px;padding-right:14px}#stBoard #ovBoard .bn.sc2 b{font-size:36px}#stBoard #ovBoard .zn i{width:9px}}',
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

  function crest(logo, name, colour) {
    const c = hex(colour, '#3a4658'), src = /^(\/|data:image\/)[^"'()\s]*$/.test(logo || '') ? logo : '';
    return '<i class="cr' + (src ? ' img' : '') + '" style="--dot:' + c + ';background-color:' + c + ';color:' + ink(c) +
      (src ? ';background-image:url(&quot;' + esc(src) + '&quot;)' : '') + '">' + (src ? '' : esc(String(name || '?').replace(/\s/g, '').slice(0, 2).toUpperCase())) + '</i>';   // polish-v3: no letters over a crest picture
  }
  function count(v) { const n = parseInt(v, 10); return n > 0 ? n : 0; }

  // polish-v3 (jacob PC 12-22 "방향성은 좋은데 더 다듬어야"): every 'A – B' card of the stage in one frame: crest and name at both ends, two
  // large figures, bars that grow from the middle to each side, the side ahead in gold. Same team colours on both sides → theirs turns grey-blue.
  function rgb(h) { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); return m ? [0, 2, 4].map(i => parseInt(m[1].substr(i, 2), 16)) : null; }
  function near(a, b) { const x = rgb(a), y = rgb(b); return !x || !y || Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) < 150; }
  function vsHtml(o) {
    const num = v => { const n = parseFloat(String(v == null ? '' : v).replace('−', '-').replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : NaN; };
    const place = /위$/.test(String(o.A)), a = num(o.A), b = num(o.B), lead = !(a !== b) || isNaN(a) || isNaN(b) ? 0 : (a > b) !== place ? 1 : 2;   // a league place is better when it is smaller
    const face = f => /^\/img\/face\/\d+$/.test(f || '') ? '<i class="mf" style="background-image:url(' + f + ')"></i>' : '';
    const col = (v, k, x, n) => '<div><b>' + odo(v, k) + (x || '') + '</b><small>' + esc(n || '') + '</small></div>', key = o.tag + '|';
    let rows = (o.rows || []).map(r => '<div><u>' + esc(r.k) + '</u><em>' + esc(r.a) + '</em><s><i class="v2g" style="width:' + r.p + '%"></i></s><em>' + esc(r.b) + '</em></div>').join('');
    if (!rows && (o.s1 || o.s2)) rows = [[o.lu, o.n1, o.c1, o.f1, o.s1], [o.lt, o.n2, o.c2, o.f2, o.s2]].map(r => r[4] ? '<div>' + crest(r[0], r[1], r[2]) + (/^<div/.test(r[4]) ? r[4] : '<span>' + face(r[3]) + r[4] + '</span>') + '</div>' : '').join('');
    if (!rows && a >= 0 && b >= 0 && a + b > 0 && !place) rows = '<div><s><i class="v2g" style="width:' + Math.round(100 * a / (a + b)) + '%"></i></s></div>';
    return '<div class="cb v2 vs' + (lead ? lead === 1 ? ' la' : ' lb' : '') + '" style="--c1:' + o.c1 + ';--c2:' + o.c2 + '">' + tbHtml(o.min, o.tag, o.turn[0]) +
      '<div class="vn' + (String(o.A).length > 4 || String(o.B).length > 4 ? ' sm' : '') + '">' + col(o.A, key + 'a', o.xa, o.n1) + '<i>:</i>' + col(o.B, key + 'b', o.xb, o.n2) + '</div>' +
      '<div class="vr">' + rows + '</div>' + panel(o.lt, o.n2, o.c2) + o.turn[1] + '</div>';
  }
  function tbHtml(min, tag, dots) { return '<span class="tb"><b>' + esc(mnt(min)) + '</b>' + esc(tag || '정보') + (dots || '') + '</span>'; }
  // The slanted panel at the right: the crest, or a player's photo (no photo file → the crest shows).
  function panel(logo, name, col, face) {
    const c = crest(logo, name, col);
    return '<div class="pn">' + c.replace('class="cr', 'class="wm cr') + (/^\/img\/p?face\/\d+$/.test(face || '') ? '<img class="ph" src="' + face + '" alt="" onerror="this.remove()">' : '') + c + '</div>';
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
      return '<u class="lod' + (live && s !== d ? ' ch' : '') + '" style="--d:' + d + ';--f:' + s + '"><i>' + h + '</i></u>'; }).join('');
  }
  // 리그 득점왕 레이스 (mod-infm.js boardBoot): rows {rk, n, v, gap, logo, c, id, f, me, out, up}
  const MAN = '<svg viewBox="0 0 29 29"><circle cx="14.5" cy="11.5" r="5.2" fill="#a98cc2"/><path d="M4 29c0-7 4.700-10.500 10.500-10.500S25 22 25 29z" fill="#a98cc2"/></svg>';
  function bootHtml(c, d, turn) {
    const top = Math.max.apply(null, c.boot.map(r => +r.v || 0).concat([1]));
    return '<div class="cb bt"><div class="bh"><span>' + esc(c.tag) + turn[0] + '</span><small>' + esc(c.sub || '') + '</small></div>' + c.boot.slice(0, 6).map(r =>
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
    if (turn && v2on) return vsHtml({ tag: what, min: d.min, turn: turn, c1: c1, c2: c2, lu: t.lu, lt: t.lt, n1: names[0], n2: names[1], A: A, B: B, xa: fa, xb: fb, rows: rows.filter(r => r && r.p >= 0 && r.k !== what && !(late0 && r.k !== '점유율')).slice(0, 3).map(r => ({ k: r.k === '유효 슛' ? '유효' : r.k === '점유율' ? '점유' : r.k, a: r.a, b: r.b, p: +r.p })) });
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
  function duoHtml(c, d, turn) {
    const t = d.tm || {}, c1 = hex(c.c1, '#35557d'), c2 = hex(c.c2, '#7d3535');
    const names = String(c.top || '').split(' / ').map(n => { n = n.trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; });
    const KO = { W: '승', D: '무', L: '패' }, form = f => /^[WDL]{1,5}$/.test(f || '') ? '<div class="fm">' + f.split('').map(x => '<i class="' + x + '">' + KO[x] + '</i>').join('') + '</div>' : '';
    const under = (f, l) => form(f) || (l ? '<small>' + esc(l) + '</small>' : '');
    if (turn && V2()) { const nm = names[0] ? names : [t.nu, t.nt].map(n => { n = String(n || '').trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; });
      return vsHtml({ tag: c.tag, min: d.min, turn: turn, c1: c1, c2: c2, lu: t.lu, lt: t.lt, n1: nm[0], n2: nm[1], A: c.a, B: c.b, s1: form(c.fa) || esc(c.la || ''), s2: form(c.fb) || esc(c.lb || ''), f1: c.ia, f2: c.ib }); }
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
  function areaBg(bars, c1, c2) {
    const b = (bars || []).filter(v => Number.isFinite(+v)).slice(-18).map(v => Math.max(-100, Math.min(100, +v)));
    if (b.length < 4) return '';
    const W = 600, H = 80, x = i => (i * W / (b.length - 1)).toFixed(1), y = v => (H / 2 - v / 100 * (H / 2 - 4)).toFixed(1);
    const path = f => 'M0 ' + H / 2 + b.map((v, i) => ' L' + x(i) + ' ' + y(f(v))).join('') + ' L' + W + ' ' + H / 2 + ' Z';
    return '<svg class="ag" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path d="' + path(v => Math.max(0, v)) + '" fill="' + c1 + '"/><path d="' + path(v => Math.min(0, v)) + '" fill="' + c2 + '"/>' +
      '<line x1="0" y1="' + H / 2 + '" x2="' + W + '" y2="' + H / 2 + '" stroke="rgba(255,255,255,.28)"/><circle cx="' + (W - 5) + '" cy="' + y(b[b.length - 1]) + '" r="4" fill="#f6b73c"/></svg>';
  }
  function twinBars(stats, c1, c2) {
    const rows = (stats || []).map(s => { const m = /^([\d.]+)\s*[–-]\s*([\d.]+)$/.exec(String(s.v || '')), one = /^(\d{1,3})%$/.exec(String(s.v || ''));
      const a = m ? +m[1] : one ? +one[1] : NaN, b = m ? +m[2] : one ? 100 - one[1] : NaN;
      return Number.isFinite(a) && Number.isFinite(b) && a + b > 0 ? { k: s.k, a: m ? m[1] : a + '%', b: m ? m[2] : b + '%', p: Math.round(100 * a / (a + b)) } : null; }).filter(Boolean).slice(0, 2);
    if (!rows.length) return '';
    return '<div class="tw">' + rows.map(r => '<div><b>' + esc(r.a) + '</b><u style="background:' + c2 + '"><i class="v2g" style="width:' + r.p + '%;background:' + c1 + '"></i></u><b>' + esc(r.b) + '</b><span>' + esc(r.k) + '</span></div>').join('') + '</div>';
  }
  function short(n) { n = String(n || '').trim(); const w = n.split(' ')[0]; return n.length > 6 && w.length >= 2 ? w : n; }
  function v2(c, d, o) {
    const key = c.key || c.k, c1 = c.urgent ? '#c0392b' : o.c1, c2 = c.urgent ? '#c0392b' : hex(c.c2, c1), stats = c.stats || [];
    let hero = '', right = o.side, bg = '', under = o.pp || '<small>' + esc(o.under) + '</small>', head = o.head;
    const t = d.tm || {}, fok = f => /^\/img\/face\/\d+$/.test(f || ''), fimg = (f, cls, nm) => '<div class="fc ' + cls + '">' + esc(String(nm || '').trim().slice(0, 1)) + '<i style="background-image:url(' + f + ')"></i></div>';   // the initial sits under the photo and shows only when the photo file is missing
    const pct = v => parseInt(v, 10) || 0, low = n => n <= 62 ? '#ff5a5f' : n <= 70 ? '#ff9d4d' : '#f6b73c';
    if (c.k === 'star' || (c.k === 'note' && stats.length && /^\/img\/face\/\d+$/.test(c.face || ''))) {   // note-goal-v1: a goal note with the scorer's photo and figures
      // no photo, no circle: a first letter in the photo's place read as a name ('자' of '자신감 있는 선수'); several players = up to three photos
      const hi = stats.find(v => v.hi), rest = stats.filter(v => !v.hi && String(v.v).trim() !== '0').slice(0, 3), many = (Array.isArray(c.faces) ? c.faces : []).filter(fok).slice(0, 3);
      hero = fok(c.face) ? fimg(c.face, 'xl', c.k === 'note' ? c.sub : c.main) : many.length ? '<div class="fs">' + many.map(f => fimg(f, 'md')).join('') + '</div>' : '';
      right = (rest.length ? '<div class="kp">' + rest.map(v => '<div><b>' + esc(v.v) + '</b><span>' + esc(v.k) + '</span></div>').join('') + '</div>' : '') +
        (hi ? '<div class="bn"><small>' + esc(hi.k) + '</small><b class="rl"><i>' + esc(hi.v) + '</i></b></div>' : '');
    } else if (c.k === 'rank') {
      const m = /(\d+)위/.exec(String(c.main || ''));
      if (m) hero = '<div class="bn rk"><b class="rl"><i>' + m[1] + '</i></b><small>위</small></div>';
    } else if (c.bars && (c.k === 'flow' || c.k === 'half' || c.k === 'race')) {
      // the graph leads only when it has something to show; a flat one (early, 0 – 0) gives way to the two figures or to plain words
      const bb = c.bars.filter(v => Number.isFinite(+v)).slice(-18), peak = Math.max.apply(null, bb.map(v => Math.abs(+v)).concat([0])), live = bb.filter(v => Math.abs(+v) >= 8).length;
      const m = /([\d.]+)\s*–\s*([\d.]+)\s*$/.exec(head), sum = m ? +m[1] + +m[2] : 0;
      if (peak >= 25 && live >= 4) { bg = areaBg(c.bars, c1, near(c1, hex(c.c2, '#7d3535')) ? '#9aa6bd' : hex(c.c2, '#7d3535')); right = ''; }
      else if (m && sum > 0) return vsHtml({ tag: c.tag, min: d.min, turn: o.turn, c1: c1, c2: hex(c.c2, '#7d3535'), lu: t.lu, lt: t.lt, n1: short(t.nu), n2: short(t.nt), A: m[1], B: m[2], s1: esc(head.replace(m[0], '').trim()), s2: esc(String(o.under || '').split('·')[0].trim()) });
      else if (m) { const span = /최근\s*\d+분/.exec(o.under || ''); under = '<small>' + esc(head.replace(m[0], '').trim() + ' ' + m[1] + ' – ' + m[2]) + '</small>'; head = (span ? span[0] + ' ' : '') + '조용한 흐름'; right = ''; }
    } else if (key === 'tired' && c.rows && c.rows.length === 1) {
      const r = c.rows[0], n = pct(r.b), isP = /^\d{1,3}%$/.test(String(r.b || '').trim());
      hero = fok(r.f) ? fimg(r.f, 'xl', r.k) : isP ? ringHtml(n, String(n), '', low(n)).replace('class="rn"', 'class="rn ck"') : /경고/.test(r.b || '') ? '<div class="sc yw"><i class="fp"></i></div>' : '';
      const xs = (Array.isArray(r.x) ? r.x : []).filter(v => v && v.v != null && v.k).slice(0, 3);
      right = (xs.length ? '<div class="kp">' + xs.map(v => '<div><b>' + esc(v.v) + '</b><span>' + esc(v.k) + '</span></div>').join('') + '</div>' : '') + (fok(r.f) && isP ? ringHtml(n, String(n), '체력', low(n)) : fok(r.f) && /경고/.test(r.b || '') ? '<div class="sc yw"><i class="fp"></i></div>' : '');
    } else if (key === 'tired' && c.rows && c.rows.length) {
      // 선수 상태 (board-order-v1) mixes rows: a condition (61%) gets a ring, a booking a small yellow card, anything else plain text
      right = '<div class="rns">' + c.rows.slice(0, 3).map(r => /^\d{1,3}%$/.test(String(r.b || '').trim()) ? ringHtml(pct(r.b), String(pct(r.b)), r.k, /^벤치/.test(r.k || '') ? '#3ddc84' : low(pct(r.b))) :
        '<div class="rn">' + (/경고/.test(r.b || '') ? '<em class="ycs"></em>' : '') + '<span>' + esc(r.k) + (r.b ? ' ' + esc(r.b) : '') + '</span></div>').join('') + '</div>';
    } else if (c.cond && c.cond.length) {
      right = '<div class="rns">' + c.cond.slice(0, 3).map(r => ringHtml(pct(r.b), String(pct(r.b)), r.k, pct(r.b) >= 85 ? '#3ddc84' : '#f6b73c')).join('') + '</div>';
    } else if (key === 'def') {
      hero = '<div class="sc sv">' + NET + '<span class="gl">' + GLOVE + '</span><span class="sh">' + BALL + '</span></div>';
    } else if ((c.k === 'other' && c.major) || (c.k === 'note' && c.major && /득점|골/.test(c.tag || ''))) {
      hero = '<div class="sc">' + NET + '<span class="fy">' + BALL + '</span></div>';
    } else if (c.k === 'card') {
      hero = '<div class="sc yw"><i class="fp"></i></div>';
    } else if (key === 'half1') {
      const m = /(\d+)\s*–\s*(\d+)/.exec(String(c.main || '')), tw = twinBars(stats, c1, near(c1, hex(c.c2, '#8a94a6')) ? '#9aa6bd' : hex(c.c2, '#8a94a6'));
      if (m) hero = '<div class="bn sc2"><b>' + m[1] + '</b><small>–</small><b>' + m[2] + '</b></div>';
      if (tw) right = tw;
      // the score is the big figure already: the headline says how the half went, from the same figures
      if (m) { const x = stats.map(v => /^([\d.]+)\s*[–-]\s*([\d.]+)$/.exec(String(v.v || ''))).filter(Boolean)[0], g = x ? +x[1] - +x[2] : 0;
        head = !x ? '전반 종료' : Math.abs(g) < (/\./.test(x[0]) ? .15 : 2) ? '팽팽했던 전반' : g > 0 ? '우리가 더 위협적이었던 전반' : '상대가 더 위협적이었던 전반'; under = '<small>' + esc((t.nu && t.nt ? short(t.nu) + ' ' + m[1] + ' – ' + m[2] + ' ' + short(t.nt) : '전반 기록')) + '</small>'; }
    } else if (key === 'late') {
      const m = /남은\s*(\d+)분/.exec(String(c.main || '')), left = m ? +m[1] : 0;
      hero = ringHtml(m ? Math.round(100 * (90 - left) / 90) : 100, m ? left + '분' : '+', '', '#ff5a5f').replace('class="rn"', 'class="rn ck"');
    }
    // Generic hero fields, so a new card needs no new drawing code (all optional, all checked; a bad value draws nothing):
    //   big {v, u}  one large figure at the left      ring {p 0-100, t}  one ring at the left      scene 'goal'|'save'|'card'|'red'|'post'
    //   tw [{k, a, b}]  up to three two-sided bars     zones {v:[numbers], on}  small columns (goal-time blocks)     pips {n, on}  progress boxes
    const fin = v => Number.isFinite(+v);
    if (!hero && c.big && c.big.v != null && String(c.big.v).length <= 6) hero = '<div class="bn rk"><b class="rl"><i>' + esc(c.big.v) + '</i></b>' + (c.big.u ? '<small>' + esc(String(c.big.u).slice(0, 6)) + '</small>' : '') + '</div>';
    if (!hero && c.ring && fin(c.ring.p)) hero = ringHtml(+c.ring.p, String(c.ring.t == null ? Math.round(c.ring.p) : c.ring.t).slice(0, 5), '', hex(c.ring.c, '#f6b73c')).replace('class="rn"', 'class="rn ck"');
    if (!hero && c.scene) hero = c.scene === 'goal' ? '<div class="sc">' + NET + '<span class="fy">' + BALL + '</span></div>' : c.scene === 'save' ? '<div class="sc sv">' + NET + '<span class="gl">' + GLOVE + '</span><span class="sh">' + BALL + '</span></div>' :
      c.scene === 'post' ? '<div class="sc po">' + NET + '<span class="pb">' + BALL + '</span></div>' : c.scene === 'card' || c.scene === 'red' ? '<div class="sc yw' + (c.scene === 'red' ? ' rd' : '') + '"><i class="fp"></i></div>' : '';
    if (Array.isArray(c.tw)) { const tw = twinBars(c.tw.filter(r => r && fin(r.a) && fin(r.b)).map(r => ({ k: r.k, v: r.a + '–' + r.b })), c1, hex(c.c2, '#8a94a6') === c1 ? '#8a94a6' : hex(c.c2, '#8a94a6')); if (tw) right = tw; }
    if (c.zones && Array.isArray(c.zones.v) && c.zones.v.length >= 3 && c.zones.v.length <= 9 && c.zones.v.every(fin)) {
      const mx = Math.max.apply(null, c.zones.v.map(Number).concat([1]));
      right = '<div class="zn">' + c.zones.v.map((v, i) => '<i' + (i === c.zones.on ? ' class="on"' : '') + '><u class="v2h" style="height:' + Math.round(4 + 34 * Math.max(0, +v) / mx) + 'px"></u></i>').join('') + '</div>';
    }
    if (c.pips && c.pips.n >= 2 && c.pips.n <= 12 && c.pips.on >= 0 && c.pips.on <= c.pips.n) { let h = ''; for (let j = 0; j < c.pips.n; j++) h += '<i' + (j < c.pips.on ? ' class="on"' : '') + '></i>'; under = '<small>' + esc(o.under) + '</small><div class="pp">' + h + '</div>'; }
    if (c.k === 'rank') {   // the second line repeated the headline's place: say the points and the gaps instead
      const rows = c.rows || [], i = rows.findIndex(r => r && r.on), me = rows[i], n = v => parseInt(v, 10), rk = /(\d+)위/.exec(head);
      if (me && Number.isFinite(n(me.b)) && rk && String(o.under || '').indexOf(rk[0]) >= 0) { const up = rows[i - 1], dn = rows[i + 1], gap = (r, w) => r && Number.isFinite(n(r.b)) ? w + ' ' + String(r.k || '').split(' ')[0] + '와 ' + Math.abs(n(r.b) - n(me.b)) + '점' : '';
        under = '<small>' + esc(['승점 ' + n(me.b), gap(up, '위'), gap(dn, '아래')].filter(Boolean).join(' · ')) + '</small>'; }
    }
    // nothing to draw at all: the two crests fill the right side, so no card is a line of words in an empty box
    if (!hero && !right && !bg) right = '<div class="vv">' + crest(t.lu, t.nu, c1) + '<i>vs</i>' + crest(t.lt, t.nt, near(c1, c2) ? '#9aa6bd' : c2) + '</div>';
    const frame = c.urgent ? ' red' : c.major ? ' gold' : '';
    return '<div class="cb v2 k-' + esc(String(key).replace(/[^a-z0-9]/gi, '')) + frame + (bg ? ' gr' : '') + '" style="--c1:' + c1 + ';--c2:' + c2 + '">' + bg +
      '<span class="tb' + (c.urgent ? ' ur' : '') + '">' + esc(mnt(d.min)) + ' · ' + esc(c.tag || '정보') + o.turn[0] + '</span>' + hero +
      '<div class="tx"><b>' + esc(head) + '</b>' + under + '</div>' + right + o.turn[1] + '</div>';
  }
  function cardHtml(c, d) {
    const turn = turnHtml(d, c);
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
    if (V2()) return v2(c, d, { head: head, under: c.k === 'rank' && side.indexOf('class="ld"') >= 0 ? top : under, pp: pp, side: side, turn: turn, c1: c1, big: big });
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
      put(document.getElementById('ovScorer'), guest ? '<div class="cx">' + guest.replace(/#ovBoard/g, '#ovScorer') + '</div>' : '', 'stp ' + lk);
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
        if (top !== shown && (!going || !shown)) box.innerHTML = shown = top;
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
