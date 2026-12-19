/* GPT-93 W-1 · Standalone match caption window. Bound once on demand by app.js. */
(function () {
  'use strict';
  window.YG.mods.captionview = function (hooks) {
  const {
    $, CO_CAT, bsvOn, capActsHtml, capHead, capOffX, capPinHost, capShort, capSize, capWorthy, ccSeed, cleanName,
    coBigM, coBreak, coCatChip, coCatLbl, coCatOf, coLevel, coMuteBtn, coNext, coNums, coNxHtml, coReplyLive, coToneOf, coWhen,
    coachAv, coachCfg, coachFlavor, coachFrame, coachMatchTick, coachName, coachSizeApply, coachVoice, emoTrim,
    esc, fjAll, fmPause3d, fmTac, gsBusy, gwOnNow, hostMessage, ifPc, jos, loadJson, logoSrc, mcId, mcIsFT, mcMinute,
    mnMineHome, ovAllows, ovCapBeat, ovCfg, ovGearHtml, ovMvBtns, sendCaption, sbxCol, state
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
  function capFirst(t) { t = String(t || ''); var pl = t.replace(/<[^>]*>/g, ''), m1 = /^(.{8,}?[.!?…~])(\s|$)/.exec(pl); return m1 && m1[1].length < pl.length ? esc(m1[1]) : t; }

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
    // v5.18.5 (jacob: "보기 너무 별로고 사진은 더 크게", picked B): a big round photo and a speech bubble, the name
    // line (name · 비서 · minute) over it. Numbers stand out without italics.
    var cmn = !E ? '' : E.k === 'half' ? '하프타임' : E.when && E.k !== 'idle' && E.k !== 'move' ? E.when : '';
    // v5.18.5 (jacob: "비서 말하는 거 3개 위로 올라가면서 쌓이는 모드"): the two lines before the newest stay above it,
    // small and dim without the photo, each until its own time is up (or all match with '항상 유지').
    // v5.18.7 (FM's team talk covered by a 6–8 line stack): while the clock stands with FM's talk screen up (no overview,
    // no highlight, no play), the caption shrinks to the newest line's first sentence, without the older lines.
    // A pause in open play has the same flags as a team talk. Require a break too.
    var talk = !!(m && live && coBreak(m) && m.overview === 'False' && m.highlight === 'False' && m.playing === 'False' && now - (state.capCkAt || now) > 3000) && !state.ovMove;
    root.classList.toggle('talk', talk);
    // legends QA 12-03 (jacob's rule: no 비서 on FM's team-talk screens): it sat over the reactions column, so it now steps away.
    if (talk) show = false;
    if (live && !state.ovMove && fmTac && fmTac(now)) show = false;   // fp-hide-v1 (PC kc43: the 비서 stayed over FM's quick tactics / 경기 설정 card)
    if (!state.ovMove && (disabled || capPinHost() || (E && E.goal && !capWorthy(E)))) show = false;
    // A hidden caption must not tell the other displays that it owns this line.
    if (show && E && E.text && E.k !== 'idle' && !capEmpty && now - E.at < (E.hold || 0)) ovCapBeat(E.text, E.goal);
    var olds = '';
    // v5.18.8: one caption at a time (stacked bubbles covered the 3D view), so the older lines are no longer drawn.
    var bsv = bsvOn(), cLbl = show && bsv && E && E.k !== 'idle' && E.k !== 'empty' && E.k !== 'move' ? (E.catLbl || coCatLbl(E)) : '';
    var nmMeta = bsv
      ? (cLbl ? coCatChip(cLbl, coToneOf(E)) : '') + (cmn ? '<i>' + esc(coWhen(cmn)) + '</i>' : '') + (!capEmpty ? capActsHtml() : '')
      : (cmn || (E && E.cat) ? '<i>' + (E.cat ? CO_CAT[E.cat] + (cmn ? ' · ' : '') : '') + esc(cmn ? coWhen(cmn) : '') + '</i>' : '') + (state.ovMove || capEmpty ? '' : '<span class="co-tools" style="pointer-events:auto">' + ovGearHtml('cap', 'co-gear') + coMuteBtn() + '</span>');
    var nxLine = show && bsv && E && !capEmpty && !talk && E.k !== 'idle' && E.k !== 'move' ? coNxHtml(E) : '';
    var body = show ? coNums(talk ? capFirst(E.text) : capHead(capShort(E))) : '';
    // Keep nicknames and questions outside the number highlighter (e.g. O'Neil27).
    if (show && E.reply) body = (hooks.capReply ? hooks.capReply(E) : '💬 팬 질문 · ') + body;
    var html = show ? (olds ? '<div class="cap-olds">' + olds + '</div>' : '') + '<div class="cap-row"><span class="cap-ph">' + coachAv() + '</span><div class="cap-bd"><div class="cap-nm"><b>' + esc(coachName()) + '</b>' + nmMeta + '</div><p>' + body + (bsv ? '' : coNext(E)) + (false && E.h2h && E.h2h.length ? '<span class="cap-h2h"><span>최근 맞대결</span>' + E.h2h.map(function (g) { return '<b class="r-' + esc(String(g.r || '').toLowerCase()) + '">' + (g.r === 'W' ? '승' : g.r === 'L' ? '패' : '무') + ' ' + esc(g.sc) + '</b>'; }).join('') + '</span>' : '') + '</p>' + nxLine + (state.ovMove ? ovMvBtns() : '') + '</div></div>' : '';
    root.classList.toggle('bsv', bsv);
    // capchat-v1: four styles; 'pin' is drawn in the fan chat panel instead (when that panel is on)
    ['a', 'c', 'line', 'pin'].forEach(function (k) { root.classList.toggle('st-' + k, ovCfg().capStyle === k); });
    // v5.18.5 (jacob: "저 종류도 여러 가지 살 수 있게"): the caption skin bought in the 꾸미기 상점 (the shop writes the worn one here).
    var skin = ''; try { skin = String(localStorage.getItem('yagobi.capskin') || ''); } catch (e) { } if (!/^[a-z0-9]{2,12}$/.test(skin) || skin === 'base') skin = '';
    if (root.__sk !== skin) { if (root.__sk) root.classList.remove('sk-' + root.__sk); if (skin) root.classList.add('sk-' + skin); root.classList.toggle('skn', !!skin); root.__sk = skin; }
    // v5.18.8 (jacob: "흰색 주변 테두리에 얇은 띠를, 팀색으로"): the bubbles and the name chips get a thin solid line in our
    // club's colour (from our badge, like the scoreboard), so they stand off the grass. Solid only: the window is colour-keyed.
    try { if (m) { var mhC = mnMineHome(state.data || {}, m), tcC = sbxCol(logoSrc(mhC ? m.homeLogo : m.awayLogo, mhC ? m.home : m.away)); if (tcC && root.__tc !== tcC) { root.__tc = tcC; root.style.setProperty('--capc', tcC); } } } catch (e) { }
    capSize(root);
    var frN = coachFrame(); if (root.__fr !== frN) { root.__fr = frN; try { coachSizeApply(); } catch (e) { } }
    if (root.__h !== html) { root.__h = html; root.innerHTML = html; root.classList.remove('out'); }
    root.classList.toggle('fade', !!(show && !keep && E.hold && now - E.at > E.hold - 1200));
    var fg = 'ov:fg:' + (ovCfg().top === 'any' ? 'any' : 'game'); if (state.ovFgSent !== fg) { state.ovFgSent = fg; hostMessage(fg); }
    var msg = show ? 'ov:show:' + Math.ceil(root.offsetWidth) + 'x' + Math.ceil(root.offsetHeight) : 'ov:hide';
    if (!show) {
      if (window.__ovHot && state.capHot && state.capHot !== 'ov:hot:') { state.capHot = 'ov:hot:'; hostMessage('ov:hot:'); }
      sendCaption(msg);
    }   // cap-order-v1: a show waits until the outline below is sent, so the window never appears for a moment with the old outline (a dark box)
    // v5.18.5b (jacob: "뒤에 검정 박스 안 없애?"): tell Yagobi.exe the outline of what is drawn (photo, name, bubbles), so the
    // window is cut to that shape and nothing of a box is left over the game. While moving, the whole window stays grabbable.
    if (show) {
      var shp = ''; try {
        var rb = root.getBoundingClientRect(), add = function (k, el, grow, rad) { if (!el) return; var r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; var g = grow || 0, x0 = g < 0 ? Math.ceil(r.left - g) : Math.round(r.left - g), y0 = g < 0 ? Math.ceil(r.top - g) : Math.round(r.top - g), x1 = g < 0 ? Math.floor(r.right + g) : Math.round(r.right + g), y1 = g < 0 ? Math.floor(r.bottom + g) : Math.round(r.bottom + g); if (x1 - x0 < 2 || y1 - y0 < 2) return; shp += (shp ? ';' : '') + k + ',' + x0 + ',' + y0 + ',' + (x1 - x0) + ',' + (y1 - y0) + (k === 'r' ? ',' + Math.max(0, Math.round((rad || 0) + g)) : ''); };
        // v5.18.7 (jacob: "끝에 검은 거"): the window is cut 1 px inside every bubble and tag, so the soft edge pixels (drawn
        // against the window's key colour) never show as a dark rim; the photo is cut at the outside of its own ring.
        var ringOf = function (el) { var mx = 0; try { String(getComputedStyle(el).boxShadow || '').replace(/rgba?\([^)]*\)/g, '').split(',').forEach(function (part) { var n = part.match(/-?[\d.]+px/g) || []; if (n.length >= 4 && !parseFloat(n[2])) mx = Math.max(mx, parseFloat(n[3]) || 0); }); } catch (e) { } return mx; };
        if (!state.ovMove) {
          var avEl = root.querySelector('.cap-ph .co-av'), zp = root.__zp || 1; if (avEl) add('c', avEl, root.__fr === 'laurel' || root.__fr === 'trophy' ? Math.max(16 * zp, ringOf(avEl) * zp) : Math.max(0, ringOf(avEl) * zp - 0.5));
          if (bsv) { if (root.classList.contains('st-a') && !root.classList.contains('skn')) add('r', root.querySelector('.cap-bd'), -1, 4); } else add('r', root.querySelector('.co-tools'), 0, 2);
          add('r', root.querySelector('.cap-nm b'), -1, 3); add('r', root.querySelector('.cap-nm i'), -1, 3);
          [].forEach.call(root.querySelectorAll('.cap-nm .co-cat, .cap-acts button, .cap-bd > .co-nx'), function (x) { add('r', x, -1, 3); });
          [].forEach.call(root.querySelectorAll('.cap-bd > p, p.cap-o'), function (p) { var cs = getComputedStyle(p), zz = p.classList.contains('cap-o') ? (root.__zf || 1) : (root.__zf || 1), rad = (parseFloat(cs.borderTopRightRadius) || 0) * zz; add('r', p, -1, rad); });
          var cw = root.querySelector('.cap-row'); if (cw && (root.classList.contains('sk-cast') || root.classList.contains('st-c') || root.classList.contains('st-line'))) { shp = ''; add('r', cw, root.classList.contains('st-c') ? -1 : 0, root.classList.contains('st-c') ? 12 : 0); var co = root.querySelector('.cap-olds'); add('r', co, 0, 0); }
        }
      } catch (e) { shp = ''; }
      if (shp !== state.capShape) { state.capShape = shp; hostMessage('ov:shape:' + shp); }
      if (window.__ovHot) {   // biseo-merge: one hot message for ⚙·🔕 (.co-tools) and 조용히·⚙ (.cap-acts), one state key
        var hc = [];
        if (!state.ovMove) [].forEach.call(root.querySelectorAll('.co-tools button, .cap-acts button'), function (bt) {
          var br = bt.getBoundingClientRect();
          if (br.width > 0 && br.height > 0 && hc.length < 4) hc.push([Math.max(0, Math.round(br.left) - 2), Math.max(0, Math.round(br.top) - 2), Math.min(160, Math.round(br.width) + 4), Math.min(60, Math.round(br.height) + 4)].join(':'));
        });
        var hmsg = 'ov:hot:' + hc.join(';');
        if (hmsg !== state.capHot) { state.capHot = hmsg; hostMessage(hmsg); }
      }
      sendCaption(msg);
    }
  }

  return { capTick };
  };
})();
