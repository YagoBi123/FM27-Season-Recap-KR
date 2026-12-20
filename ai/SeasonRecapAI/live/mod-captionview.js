/* GPT-93 W-1 · Standalone match caption window. Bound once on demand by app.js. */
(function () {
  'use strict';
  window.YG.mods.captionview = function (hooks) {
  const {
    $, capOffX, capPinHost, capShort, capSize, capWorthy, ccSeed, cleanName, coBigM, coBreak,
    coCatLbl, coCatOf, coLevel, coReplyLive, capMinute,
    coachAv, coachCfg, coachFlavor, coachFrame, coachMatchTick, coachName, coachSizeApply, coachVoice, emoTrim,
    esc, fjAll, fmPause3d, fmTac, gsBusy, gwOnNow, hostMessage, ifPc, jos, loadJson, logoSrc, mcId, mcIsFT, mcMinute,
    mnMineHome, ovAllows, ovCapBeat, ovCfg, ovMvBtns, sendCaption, sbxCol, state, capSkin, lower
  } = hooks;

  // v5.18.7: the quiet line before the 비서's first word of the match, picked once a
  // match from what is true today (opponent, big match, home or away, recent form, the hour), in the chosen tone.
  function capIdle(d, m) {
    if (state.capIdleId === mcId(m) && state.capIdleT) return state.capIdleT;
    var mh = mnMineHome(d, m), opp = esc(cleanName(mh ? m.away : m.home) || ''), B = coBigM(d), P = [], rec = ((d && d.recent) || []).slice(-3), hr = new Date().getHours();
    if (B && B.label) P.push('오늘은 ' + esc(jos(B.label, '이에요', '예요')) + '. 끝까지 옆에 있을게요.');
    if (opp) P.push(opp + '전이에요. 감독님 옆에서 같이 볼게요.', '오늘 상대는 ' + opp + '. 준비한 대로만 해요.');
    P.push(mh ? '홈 경기예요. 관중 소리부터 우리 편이에요.' : '원정이에요. 조용히, 우리 것만 해요.');
    if (rec.length === 3 && rec.every(function (g) { return g.res === 'W'; })) P.push('요즘 흐름 좋죠. 오늘도 이어 가요.');
    else if (rec.filter(function (g) { return g.res === 'L'; }).length >= 2) P.push('최근 결과가 아쉬웠죠. 오늘 분위기 바꿔요.');
    if (hr >= 0 && hr < 5) P.push('늦은 밤이네요. 그래도 끝까지 같이 봐요.');
    P.push('감독님 옆에서 같이 보고 있어요.');
    var t = P[ccSeed(mcId(m)) % P.length];
    try { t = emoTrim(coachFlavor(coachVoice(t))); } catch (e) { }
    state.capIdleId = mcId(m); state.capIdleT = t; return t;
  }
  // The existing native 32px hit area now sits on the picture itself.
  const style = document.createElement('style');
  style.textContent = `
html.overlay.capwin {
 & body #ovRoot#ovRoot.cap.cl-active {
   display:block!important;box-sizing:border-box;min-width:0!important;max-width:none!important;
   padding:0!important;border:0!important;background:none!important;box-shadow:none!important;
   margin-block:0!important;opacity:1!important;translate:var(--y7-x,0px) var(--y7-y,0px)!important;
   width:var(--air-w,464px)!important
 }
 & #ovRoot.cap::before{content:none!important}
 &.ov-bw body #ovRoot#ovRoot.cap.cl-active {width:clamp(280px,var(--ovbw),var(--ov-limit,900px))!important}
 &.y7-window:is(.y7-fold,.y7-closed) body #ovRoot#ovRoot.cap.cl-active {display:none!important}
 &.y7-window:not(.y7-fold) body #y7Window:not([hidden]){
   left:0!important;right:0;margin-inline:auto;
   background:none!important;border:0;box-shadow:none;cursor:grab;padding:4px 5px 0 0;gap:0;
   & .y7-grab{border:none}
   & .y7-grab>*{display:none}
   & button[data-y7w]{background:#141c2c;border-radius:0;width:27px;height:26px}
   & button[data-y7w=sound]{border-radius:5px 0 0 5px}
   & button[data-y7w=close]{border-radius:0 5px 5px 0}
   &:not(:hover,:focus-within) button{opacity:0;pointer-events:none}
 }
 & #y7Window button[data-coquiet].on svg{background:linear-gradient(-45deg,transparent 44%,currentColor 46% 53%,transparent 55%)}
 &.y7-fold #y7Window button[data-coquiet]{display:none}
}
`;
  document.head.appendChild(style);
  document.documentElement.style.setProperty('--air-w', (screen.width >= 2400 ? 512 : screen.width < 1550 ? 416 : 464) + 'px');

  function capTick(d) {
    var root = $('ovRoot'); if (!root) { root = document.createElement('div'); root.id = 'ovRoot'; root.className = 'cap'; document.body.appendChild(root); }
    var m = d && d.liveMatch && d.liveMatch.match, live = !!(m && m.live && !m.done), ev = null, now = Date.now();
    if (m && state.capMid !== mcId(m)) { state.capMid = mcId(m); state.capOld = []; state.capEv = state.capSeq = state.capEmptyAt = null; state.capSaid = {}; }
    try { localStorage.setItem('yagobi.capalive', String(now)); } catch (e) { } // tells the main panel a caption window exists (older Yagobi.exe has none)
    // v5.18.5: the caption no longer thinks up lines of its own (each window talking gave different words for one
    // goal). It shows what the 비서 just said in the app or the panel, from the shared feed.
    // cap-solo-v1 (FM코리아 5.25.10 hotfix, also in 6): with the chat window off, no window but the held-back app made the
    // 비서's lines, so the caption stayed empty; the caption window then runs the 비서 itself (shared feed keeps it in step).
    var reduced = !ovAllows('cap'), disabled = capOffX(), local = null;
    var fc = loadJson('yagobi.fanchat', {}) || {};
    // The chat panel switch and its two fan switches are independent.
    if (live && !disabled && (reduced || !ovCfg().on || fc.on === false || fc.ov === false)) {
      try { local = coachMatchTick(d); } catch (e) { }
    }
    var fd = loadJson('yagobi.cofeed', null);
    if (live && !reduced && !disabled && !gsBusy(d) && !(fjAll() && gwOnNow())) {
      if (fd && fd.ev && fd.id === state.capMid && fd.seq !== state.capSeq && now - (fd.at || 0) < 20000) {
        state.capSeq = fd.seq;
        ev = fd.ev;
      } else if (local) ev = local; // the shared cache can be full or unavailable
    }
    // A game-minute jump or a major incident also closes a reply in always-on mode.
    if (state.capEv && state.capEv.reply && (!live || !coReplyLive(m, state.capEv.reply))) state.capEv = null;
    if (ev && ev.reply && (!live || !coReplyLive(m, ev.reply))) ev = null;
    // cap-once-v1 (버밍엄 더비전 2/2: the 32' card came back at half time from another window's feed): a line shown once this match is not shown again
    if (ev && state.capSaid && state.capSaid[ev.text]) ev = null; if (ev && ev.text) (state.capSaid = state.capSaid || {})[ev.text] = 1;
    if (ev && capWorthy(ev) && (!state.capEv || state.capEv.text !== ev.text)) { if (state.capEv && !state.capEv.reply) { (state.capOld = state.capOld || []).push(state.capEv); while (state.capOld.length > 2) state.capOld.shift(); } state.capEv = { goal: ev.goal, reply: ev.reply, chips: ev.chips, text: ev.text, id: ev.id, pr: ev.pr, k: ev.k, when: ev.when, at: now, cat: coCatOf(ev), tone: ev.tone, nx: ev.nx, catLbl: coCatLbl(ev), h2h: Array.isArray(ev.h2h) ? ev.h2h.slice(0, 3) : null }; }
    // v5.18.5 (jacob: "경기중 비서 계속 켜놓는 옵션없나?"): the caption follows '자막 시간' (7 / 15 / 30 s) like the panel
    // did; it used to stay a fixed 8 s. '항상 유지' keeps the 비서 on screen the whole match: the last thing said (dimmed
    // once it is old), or a quiet line before the first one.
    var cHold = ovCfg().hold, keep = !reduced && (cHold === 0 || !!state.capEv) && live && now - (state.ovSeen || 0) < 8000 && !state.ovMove;   // cap-stay-v1 (jacob 12-18 card '마지막 대사 흐리게 유지'): once the 비서 has spoken this match, the last line stays (dimmed when old) until the next one
    if (state.capEv) state.capEv.hold = cHold === 0 ? 15000 : Math.max(cHold * 1000, state.capEv.k === 'half' ? 14000 : 0);
    if (state.capEv && state.capEv.k === 'half' && live && (mcMinute(m) || 0) > 45 && m.playing === 'True' && now - state.capEv.at > 5000) state.capEv = null; // second half under way: the briefing goes
    var E = state.capEv;
    if (keep && cHold !== 0 && (!E || E.k === 'mute')) keep = false;   // cap-stay-v1b (Fable c72): not after the half-time clear, and the 4 s mute notice does not linger
    if (reduced) E = live && ovAllows('urgent') && !capOffX() && !ifPc('cap') && !gwOnNow()
      ? window.YG.mods.ovmode.urgent(fd, mcId(m), m, now) : null;
    var show = live && E && now - E.at < E.hold && now - (state.ovSeen || 0) < 8000;
    if (keep) { if (!E) E = { text: capIdle(d, m), k: 'idle', when: '', at: 0, hold: 0 }; show = true; }
    var capEmpty = false; if (!reduced && !keep && live && !state.ovMove && now - (state.ovSeen || 0) < 8000 && !(E && now - E.at < E.hold)) { E = { text: '', k: 'empty', when: '', at: 0, hold: 0 }; show = ovCfg().capStyle !== 'c'; capEmpty = true; }   // coach-kickoff-v1: the box holds its place from kick-off · cap-empty-v1: the corner card (over FM's own panels) only shows with a line in it
    // pso-cap-v1 (블랙번 8/7 요크 ㊲ 승부차기: an empty black box sat over the kicks): the empty place-holder is for open play only
    if (capEmpty && m && ((m.hInc || []).concat(m.aInc || []).some(function (q) { return q && (String(q.type) === '7' || String(q.type) === '8'); }) || /pen|shoot/i.test(String(m.period || '')) || mcIsFT(m) || (mcMinute(m) || 0) > 120)) show = false;
    // cap-wait-v1 (블랙번 찰턴전: an empty dark box for about a second before the team talk line and at 59'): the empty place-holder shows only
    // once nothing has been said for 2.5 s, so a line about to come never flashes an empty box first
    if (capEmpty) { if (!state.capEmptyAt) state.capEmptyAt = now; if (now - state.capEmptyAt < 2500) show = false; } else state.capEmptyAt = 0;
    root.classList.toggle('empty', capEmpty);
    if (show && !state.ovMove && E && (coLevel(coachCfg(), E.id || E.k, E.pr) === 'off' ||
        (/^(ack|res):/.test(E.id) && (coBreak(m) || mcMinute(m) >= 90)))) show = false;
    root.classList.toggle('full', ovCfg().capLen === 'full');   // cap-len-v1c: '자세히' lifts the 2-3 line clamp
    root.classList.toggle('idle', !!(keep && (E.k === 'idle' || now - E.at > E.hold)));
    // v5.18.5c: after the final whistle (FM's full-time and team-talk screens) the 비서 steps away like the panel does:
    // a clock standing past the 90th minute for 20 s, and no shoot-out going on.
    var ckT = m ? String(m.time || '') : ''; if (state.capCk !== ckT) { state.capCk = ckT; state.capCkAt = now; }
    if (live && (mcMinute(m) || 0) >= 90 && now - (state.capCkAt || now) > 20000 && !(m.hInc || []).concat(m.aInc || []).some(function (q) { return q && (String(q.type) === '7' || String(q.type) === '8'); })) show = false;
    // v5.18.5c (jacob: the half-time bubble sat over FM's player list): the caption follows '보이는 때' like the panel:
    // the 3D match only (default), or the whole match when '경기 중 계속' is picked.
    if (m) { var on3c = live && (m.highlight == null || (m.highlight === 'True' && m.overview !== 'True') || fmPause3d(now)); if (on3c) state.cap3dAt = now; if (!(on3c || ovCfg().when === 'match' || (live && m.overview !== 'True' && now - (state.cap3dAt || 0) < 4000))) show = false; }
    if (state.ovMove) { show = true; E = { text: window.__ovAll ? '비서 자막 · 여기를 잡고 끌어서 옮기세요' : '여기를 잡고 끌어서 옮기세요 · 완료는 Esc', k: 'move', when: '' }; }
    var talk = !!(m && live && coBreak(m) && m.overview === 'False' && m.highlight === 'False' && m.playing === 'False' && now - (state.capCkAt || now) > 3000) && !state.ovMove;
    root.classList.toggle('talk', talk);
    // legends QA 12-03 (jacob's rule: no 비서 on FM's team-talk screens): it sat over the reactions column, so it now steps away.
    if (talk) show = false;
    if (live && !state.ovMove && fmTac && fmTac(now)) show = false;   // fp-hide-v1 (PC kc43: the 비서 stayed over FM's quick tactics / 경기 설정 card)
    if (!state.ovMove && (disabled || capPinHost() || (E && E.goal && !capWorthy(E)))) show = false;
    // A hidden caption must not tell the other displays that it owns this line.
    if (show && E && E.text && E.k !== 'idle' && !capEmpty && now - E.at < (E.hold || 0)) ovCapBeat(E.text, E.goal);
    const cfg = ovCfg(), skin = capSkin();
    show = !!(show && !capEmpty && E && String(E.text || '').trim());
    root.classList.add('cl-active');
    if (root.__sk !== skin) {
      if (root.__sk) root.classList.remove('sk-' + root.__sk);
      if (skin) root.classList.add('sk-' + skin);
      root.classList.toggle('skn', !!skin);
      root.__sk = skin;
    }
    capSize(root);
    const frame = coachFrame();
    if (root.__fr !== frame) { root.__fr = frame; coachSizeApply(); }
    if (show && m && !root.style.getPropertyValue('--capc')) {
      try {
        const home = mnMineHome(d,m), color = sbxCol(logoSrc(home ? m.homeLogo : m.awayLogo,home ? m.home : m.away));
        if (color) root.style.setProperty('--capc', color);
      } catch {}
    }
    let html = '';
    if (show) {
      html = lower ? lower(E, cfg, false, false, skin) :
        '<div class="cap-row">' + coachAv() + '<div class="cap-bd"><b>' +
        esc(coachName() + ' ' + capMinute(E.when)) + '</b><p>' + capShort(E) + '</p></div></div>';
      if (state.ovMove) html += ovMvBtns();
    }
    if (root.__h !== html) { root.__h = html; root.innerHTML = html; root.classList.remove('out'); }

    var fg = 'ov:fg:' + (ovCfg().top === 'any' ? 'any' : 'game'); if (state.ovFgSent !== fg) { state.ovFgSent = fg; hostMessage(fg); }
    if (!show) return sendCaption('ov:hide');
    // The webview and its clip share the same rounded CSS pixel bounds.
    const r = root.getBoundingClientRect(), w = Math.ceil(r.width), h = Math.ceil(r.height);
    const shape = state.ovMove ? '' : ['r', Math.round(r.left), Math.round(r.top), w, h, 0].join(',');
    if (shape !== state.capShape) hostMessage('ov:shape:' + (state.capShape = shape));
    if (window.__ovHot && state.capHot !== 'ov:hot:') hostMessage(state.capHot = 'ov:hot:');
    sendCaption('ov:show:' + w + 'x' + h);
  }

  return { capTick };
  };
})();
