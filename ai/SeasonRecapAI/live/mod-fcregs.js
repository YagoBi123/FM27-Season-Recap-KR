/* mod-fcregs.js — 단골 팬 12명 (regs-v1 · jacob 12-22 "A 먼저, 다음에 C" + "다 가능한거 넣어줘").
   Twelve fans of this save's fan club come to every match. Each has a favourite player and says before kick-off that he will
   score today; the room remembers whether that came true and brings it up at the next match. Two regulars greet each other.
   Only names and facts Yagobi already has (today's squad, our scorers, how many matches the fan has watched). No kind labels,
   no blame, one chat row per line. Loaded with the other match books; the fan club record (mod-fanchat.js FC.fans) keeps
   reg (regular), fav, pal, cl (today's claim), cr (last claim's result), ch (claims that came true). 채팅 설정 › 단골 팬. */
(function () {
  var Y = window.YG; if (!Y || Y.fcRegs) return;
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function chance(p) { return Math.random() < p; }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
  function hasB(w) { var c = String(w || '').charCodeAt(String(w || '').length - 1); if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 > 0; return /[0136780lmnrLMNR]$/.test(String(w || '')); }
  var JO = { '이': ['이', '가'], '은': ['은', '는'], '을': ['을', '를'] };
  function fill(t, V) { return t.replace(/\{(\w+)(?:\|([가-힣]+))?\}/g, function (_, k, j) { var w = V[k] == null || V[k] === '' ? '{?}' : String(V[k]); if (!j) return w; var J = JO[j] || [j, j]; return w + (hasB(w) ? J[0] : J[1]); }); }
  var M = null, OUR = /^(jjin|old|tac|live|capo|prophet|youth|abroad|stat|joke|fmer|caster|xfer)$/;
  function reset(C) { if (!M || M.id !== C.id) M = { id: C.id, said: {}, n: {}, k: {}, done: 0 }; return M; }
  function say(C, w, list, V) { var ok = list.map(function (t) { return fill(t, V); }).filter(function (s) { return s.length <= 24 && !M.said[s] && s.indexOf('{') < 0; }); if (!ok.length) return null; var s = rnd(ok); M.said[s] = 1; M.n[w.nick] = (M.n[w.nick] || 0) + 1; return s; }
  // the twelve: chosen once from the fans in the room (our side only), kept in the fan club record
  function pick(C, fans, fanOf) {
    if (!C || !fans) return; var have = Object.keys(fans).filter(function (n) { return fans[n].reg; }), room = (C.roster || []).filter(function (w) { return w && !w.staff && OUR.test(w.per) && fans[w.nick] && String(w.nick).length >= 2; });
    room.forEach(function (w) { if (fans[w.nick].reg) { w.reg = 1; w.w = 3; } });
    for (var i = 0; i < room.length && have.length < 12; i++) { var w = room[i], f = fans[w.nick]; if (f.reg) continue; f.reg = 1; w.reg = 1; w.w = 3; have.push(w.nick); }
    have.forEach(function (n, ix) { var f = fans[n]; if (!f.pal || !fans[f.pal] || !fans[f.pal].reg) f.pal = have[(ix + 1) % have.length] !== n ? have[(ix + 1) % have.length] : ''; });
  }
  function men(C) { return ((C.snap && C.snap.men) || []).filter(function (p) { return p && p.name; }); }
  function scorers(C) { try { var d = (Y.state && Y.state.data) || {}, S = Y.state.mcS || (Y.mcStore && Y.mcStore(d)), ev = (S && S.live && S.live.id === C.id && S.live.ev) || [], mh = !!(C.snap && C.snap.mh); return ev.filter(function (e) { return e && e.k === 'goal' && !!e.home === mh && e.who && !e.og; }).map(function (e) { return last(e.who); }); } catch (e) { return []; } }
  // full time: did the favourite score as promised?
  function settle(C, fans) {
    reset(C); if (M.done || !fans) return; M.done = 1; var sc = scorers(C), known = C.snap && C.snap.scoreOK && sc.length === (C.snap.us || 0);
    Object.keys(fans).forEach(function (n) { var f = fans[n]; if (!f.reg || !f.cl || f.cl.id !== C.id) return; if (!known) { delete f.cl; return; }   // the scorers are not all named: nothing is claimed either way
      var hit = sc.indexOf(f.cl.p) >= 0; f.cr = { id: C.id, p: f.cl.p, hit: hit ? 1 : 0 }; if (hit) f.ch = (f.ch || 0) + 1; delete f.cl; });
  }
  // a regular's own line for this moment: { t: text, re: [nick of the regular, answer of another fan] } or null
  function line(sit, C, x, w, f, rep) {
    if (!C || !C.snap || !f || !f.reg || C.spW || rep) return null; reset(C); if ((M.n[w.nick] || 0) >= 4) return null;
    var s = C.snap, mn = s.min || 0, V = { fav: f.fav || '', nick: w.nick, n: f.n || 0, h: f.ch || 0, pal: f.pal || '' }, on = men(C), favOn = !!V.fav && on.some(function (p) { return last(p.name) === V.fav && !p._gone; }), t = null;
    if (sit === 'kick') {
      if (M.k[w.nick]) return null; M.k[w.nick] = 1;
      if (f.cr && f.cr.id !== C.id && !f.crSaid) { f.crSaid = 1; V.p = f.cr.p; t = say(C, w, f.cr.hit ? ['지난 경기 {p} 골 내가 맞혔다', '지난번 예언 적중한 사람 나야', '{p} 넣는다 했지 지난번에'] : ['지난번엔 틀렸다 오늘은 진짜', '지난 경기 예언은 잊어 줘', '지난번 {p} 골은 오늘로 미뤘다'], V); if (t) return { t: t }; }
      if (favOn && chance(0.75)) { t = say(C, w, ['오늘 {fav} 한 골 넣는다', '{fav} 오늘 넣는다 저장해 둬', '오늘은 {fav} 날이다 두고 봐', '{fav} 골에 내 저녁 건다'], V); if (t) { f.cl = { id: C.id, p: V.fav }; delete f.crSaid; return { t: t }; } }
      if (V.fav && !favOn && on.length >= 11 && !M.k._abs) { M.k._abs = 1; t = say(C, w, ['{fav} 선발 아니네 아쉽다', '{fav} 오늘은 벤치에서 시작인가'], V); if (t) return { t: t }; }
      if (V.n >= 5) { t = say(C, w, ['{n}경기째 개근 중', '오늘로 {n}경기째 같이 본다', '{n}경기째 이 자리다'], V); if (t) return { t: t }; }
      return null;
    }
    if (sit === 'goal') {
      var g = x && x.g ? last(x.g) : ''; if (!g || !V.fav) return null; V.g = g;
      if (g === V.fav) { var cl = f.cl && f.cl.id === C.id && f.cl.p === g;
        t = say(C, w, cl ? ['{fav} 넣는다고 했지 내가', '내가 뭐랬어 {fav} 넣는다고', '예언 적중 {fav} 고맙다'] : ['내 최애 {fav} 넣었다', '{fav} 골이다 이 맛에 응원한다', '{fav} 골은 못 참지'], V);
        return t ? { t: t, re: cl ? [w.nick, rnd(['님 또 맞혔네 ㅋㅋ', '님 예언 적중 인정', '님 다음 경기도 부탁해요'])] : null } : null; }
      if (chance(0.2) && favOn) { t = say(C, w, ['{g} 골 좋다 {fav}도 하나 가자', '다음 골은 {fav} 차례다'], V); return t ? { t: t } : null; }
      return null;
    }
    if (sit === 'sub') { if (x && x.p && x.p === V.fav) { t = say(C, w, ['{fav} 나온다 드디어', '{fav} 들어간다 보여 줘라'], V); return t ? { t: t } : null; } return null; }
    if (sit === 'half') { var fp = on.filter(function (p) { return last(p.name) === V.fav; })[0]; if (fp && fp.rating >= 7.1 && chance(0.6)) { t = say(C, w, ['{fav} 전반 좋았다 역시 내 최애', '전반은 {fav} 보는 맛이었다'], V); return t ? { t: t } : null; } return null; }
    if (/^ft[WDL]$/.test(sit)) {
      if (f.cr && f.cr.id === C.id && !f.ftSaid) { f.ftSaid = C.id; V.p = f.cr.p; t = say(C, w, f.cr.hit ? ['오늘 예언 적중 통산 {h}번째', '{p} 골 내가 맞혔다 기억해 줘', '예언 적중한 날은 잠이 잘 온다'] : ['{p} 골은 다음 경기로 미룬다', '예언은 틀렸다 다음엔 맞힌다', '{p} 다음 경기엔 꼭 넣는다'], V); return t ? { t: t } : null; }
      if (sit === 'ftW' && V.n >= 5 && chance(0.4)) { t = say(C, w, ['{n}경기째 개근 보람 있다', '{n}경기 본 중에 손꼽는 날'], V); return t ? { t: t } : null; }
      return null;
    }
    if (/^(idle|first|hi)/.test(sit)) {
      if (!chance(0.4)) return null;
      if (V.pal && !M.k['p' + w.nick] && mn < 30 && (C.roster || []).some(function (r) { return r.nick === V.pal; })) { M.k['p' + w.nick] = 1; t = say(C, w, ['{pal}님 오늘도 오셨네', '{pal}님이랑 오늘도 같이 본다', '{pal}님 자리 맡아 놨어요'], V); return t ? { t: t, re: [w.nick, rnd(['님도 개근이시네', '님 반가워요 오늘도 가 봅시다', '님 빠지면 섭섭하죠'])], by: V.pal } : null; }
      if (favOn) { t = say(C, w, ['{fav}만 보고 있다 나는', '{fav} 유니폼 입고 보는 중', '{fav} 오늘 공 잡을 때마다 설렌다', '나는 {fav} 보러 온다'], V); return t ? { t: t } : null; }
      return null;
    }
    return null;
  }
  Y.fcRegs = { pick: pick, line: line, settle: settle, _M: function () { return M; } };
})();
