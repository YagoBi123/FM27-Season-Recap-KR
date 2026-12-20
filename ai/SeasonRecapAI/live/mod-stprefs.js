/* GPT-93 W-1 · Settings rows and their event handlers. Bound once on demand by app.js. */
(function () {
  'use strict';
  window.YG.mods.stprefs = function (hooks) {
  const {
    $, FONTS, LINK_MODES, POP_KINDS, SW_KIND, TOAST_KINDS, WINSW_HIDE, aaOn, achPopButton,
    applyLook, autoUpdHost, autoUpdOn, autoUpdSet, concedeOn, confirmUnlink, el, esc, fjAll, fjCardOn, fjLook,
    fmPref, fmPrefSet, fmjhPref, fontClean, fontHas, fontNow, gameAutoOn, gmFirstOn, goalSeqOn, gsOn,
    gsQuiet, gwOn, gwOpE, hkNow, hostMessage, hotUpdHost, hotUpdOn, hotUpdSet, labInfmSet, labOn, labSet,
    lightAllowed, lightSync, linkCard, linkNm, linkOfferOn, linkPost, linkSetMode, loadJson, loadMod, modPiece,
    muted, openBackup, openCoachSettings, openDiag, openFacePack, openHelp, openKeysHelp, openUninstall,
    openWhatsNew, ovCfg, ovLay, ovLayOwn, ovLaySet, ovLayUndo, ovLook, ovModeApply, ovMoveAll, ovPlaceMsg,
    ovResetPlaces, ovSet, ovckIs, overlayHostTick, packFx, pinOn, pinSet, playTone, pmBoxSync, pmPackLate, pmQuiet,
    pmStyle, pnDef, popOn, popPreTxt, popPreset, popPresetOf, ppMerge, ppOn, raceOn, render, sgOn, showView,
    sndMode, sndSet, soundButton, state, tacCfg, tacSet, themeNow, toast, toastSec, v6On, winSwOn,
    winSwSet, winWayNow, ysDetected, ysHostOk, ysMode, ysModeApply, zoomAuto, zoomNow
    , ovckSet, sndChoice, sndLabel, sndSetKind, toastOptions
  } = hooks;

  var YG_DISCLAIMER = '<div class="ns-legal"><p><b>야고비는 무료 · 비공식 팬 메이드 도구예요.</b> Sports Interactive · SEGA, 어떤 리그 · 클럽 · 방송사와도 관련이 없고 승인받지 않았어요. 야고비에는 공식 로고나 상표가 들어 있지 않아요. 화면의 로고는 사용자가 직접 설치한 로고 팩에서 오며 권리는 각 권리자에게 있어요. 스코어보드 디자인은 중계 스타일에서 영감을 받은 자체 디자인이에요. 비상업적 용도로 무료 배포돼요. 후원 · 기부 · 스폰서 · 유료 기능 없이 팬으로서 만들고 있어요. 팬 채팅의 \'후원\'은 경기 분위기를 위한 가상 연출이고 실제 돈이 오가지 않아요.</p>'
    + '<p lang="en">Yagobi is a free, unofficial fan-made tool, not affiliated with or endorsed by Sports Interactive, SEGA, or any league, club or broadcaster. It ships no official logos or trademarks; logos shown come from logo packs users install themselves and belong to their owners. Scoreboard designs are original works inspired by broadcast styles. Distributed free for non-commercial use. Yagobi accepts no donations, sponsorships or payments of any kind; it is made purely by a fan. The "donations" in the fan chat are fictional flavor and involve no real money.</p></div>';
  function ysLabHtml(opt, seg) {
    if (!hooks.ysForm) return hooks.ysLabHtml(opt, seg); // older mini bundle
    const [YS_HOST, YS_PRE, YS_NOTE, ysStatusText] = hooks.ysForm();
    var cur = YS_HOST ? (YS_HOST.want || YS_HOST.cur) : '';
    return '<div class="st-grid st-g1 ns-ysw">' + opt('🧮 Yagobi Stat · FM 경기 평점 공식' + '<i class="yg-lab">🧪 실험</i>', '골은 여전히 가장 크게, 골 · 도움이 없어도 차단 · 패스 · 선방을 FM 안에서 드물게 잘하면 제대로 · 포지션끼리 공정하게 · FM이 꺼져 있을 때 바뀌고 다음 경기부터 적용 · 기본은 FM 원본',
      seg('data-nsys', YS_PRE.map(function (p) { return [p[0], p[1]]; }), cur), 'st-wide') + '</div>'
      + '<p class="st-note ns-ysst">' + esc(ysStatusText(YS_HOST)) + '</p>'
      + '<p class="st-note ns-ysd">' + YS_PRE.map(function (p) { return '<b>' + p[1] + '</b> ' + esc(p[2]); }).join('<br>') + '<br><i>' + esc(YS_NOTE) + '</i></p>'
      + '<details class="st-note ns-ysx"><summary><b>❓ 왜 만들었고, 점수는 어떻게 나와요?</b></summary>'
      + '<p><b>왜</b> · FM 기본 평점은 골 넣은 공격수에게 유리해요. 골 · 도움 없이 차단 · 패스 · 선방으로 경기를 지배한 선수는 6점대에 머무는 일이 많았어요. 그래서 골은 여전히 가장 크게 두고, 다른 포지션의 좋은 경기도 제대로 보이게 만들었어요. 실제 FM 경기 112경기 · 2,283명(우리 팀 + 상대 팀) 기록으로 맞췄고, 평균은 FM과 거의 같아요 (후함만 +0.1).</p>'
      + '<p><b>어떻게</b> · FM과 같은 방식으로, FM 엔진이 경기 중에 직접 계산해요.<br>'
      + '① 6.70에서 시작 → ② 기록마다 더하고 빼기 → ③ 출전 시간 보정 → ④ 결승골 · 좋은 골 같은 FM 보너스는 그대로<br>'
      + '• 골 약 +1.1 · 도움 약 +0.65: 가장 큰 점수<br>'
      + '• 차단 · 태클 · 패스 · 공중볼 · 선방 · 키패스는 "FM 안에서 얼마나 드문가"로: 같은 라인 선수 중간값보다 많을수록 오르고, 상위 10% 수준이면 한 항목에 +0.2~0.3<br>'
      + '• 포지션 보정: 조용한 경기의 기준선을 맞춰 GK · 수비 · 미드 · 공격 평균이 비슷해요<br>'
      + '• 감점: 실점으로 이어진 실수 약 -0.9 · 자책골 · 퇴장 · PK 실축 · 실점 · 경고 · 수비수는 실점 · 공중볼 경합 패배 · 태클 실패도 더 깎여요 (1.5.2)</p>'
      + '<p>경기 리포트의 🧮 평점 해설에서 선수마다 점수가 어떻게 나왔는지 쪼개서 볼 수 있어요.</p></details>'
      + '<p class="st-note">⚠ 온라인 멀티 커리어에서는 FM 원본으로 두세요 · 다른 평점 · 엔진 모드(예: Realistic Football)와 같이 못 써요 · FM이 업데이트되면 Steam이 원본으로 되돌리고, 야고비가 아는 FM 버전(27.1 · 27.2)이면 FM을 끈 뒤 고른 공식을 다시 넣어요 · 세이브 파일은 건드리지 않아요</p>';
  }

  var ARCH_HELP = '<div class="arch-help">'
    + '<div class="ah-case"><b>① 세이브 하나로 계속 해 왔어요</b><p>예: "Kim - Bradford" 세이브가 벌써 5시즌째인데 야고비는 이번에 처음 깔았어요.</p>'
    + '<p>→ FM이 쉬는 동안 야고비가 지난 시즌의 선수 기록 · 이적 · 리그 순위 · 감독 경력을 조금씩 읽어 와요. 레전드 · 이적 · 연대기에 <b>📼 야고비 연결 이전</b> 표시로 나와요. 기록만 보여 주고 업적 · Y코인은 생기지 않아요. 아래 <b>야고비 연결 이전 기록 불러오기</b>로 켜고 꺼요.</p></div>'
    + '<div class="ah-case"><b>② 시즌마다 다른 이름으로 저장했어요</b><p>예: 예전 세이브 "애슬레틱 (26-27)", "애슬레틱 (27-28)"을 불러와 시즌 결산을 하나씩 만들었는데, 지금 세이브 "애슬레틱 (28-29)"과 따로 놀아요. 야고비는 세이브 이름으로 커리어를 나누기 때문이에요.</p>'
    + '<p>→ 시작 날짜와 클럽이 같은 기록이 있으면 대시보드 위에 <b>🔗 같은 커리어의 다른 세이브</b> 카드가 떠요. 연결하면 한 커리어로 묶여 결산 메뉴 · 연대기 · 트로피 룸에 같이 나와요. 어디까지 이어 볼지(트로피 · 업적)는 아래에서 골라요. 같은 날 같은 클럽으로 새로 시작한 다른 커리어일 수도 있어서, 야고비가 마음대로 묶지 않고 꼭 물어봐요.</p></div>'
    + '<div class="ah-case"><b>③ 예전 세이브를 다시 불러왔어요</b><p>예: 지금 2031/32 시즌인데 2028/29 세이브를 열었어요.</p>'
    + '<p>→ 위쪽에 <b>📼 과거 세이브</b> 안내가 뜨고, 그 시즌 결산은 기록으로만 남아요. 이미 있던 기록은 덮어쓰지 않고, 업적 · Y코인은 쌓이지 않아요.</p></div>'
    + '<p class="ah-foot">어느 경우든 예전 기록 때문에 Y코인이 생기거나 지금 세이브의 기록이 지워지는 일은 없어요.</p></div>';
  function archSettings(tog, opt, seg, link) {
    var d = state.data || {}, L = d.careerLink || {}, linked = !!(L.linked || L.mode);
    return ARCH_HELP
      + '<div class="st-grid">' + tog('data-stpast="1"', !d.pastOff, '📼', '야고비 깔기 전 기록 불러오기', '켜면 깔기 전 시즌의 선수 · 이적 · 순위를 FM이 쉴 때 조금씩 읽어 와요 · 끄면 📼 기록도 숨겨요')
      + tog('data-stlkoffer="1"', linkOfferOn(), '🔗', '같은 커리어의 다른 세이브 알려 주기', '같은 커리어를 다른 이름으로 저장했으면 홈에 "이어 볼까요?" 카드를 띄워요') + '</div>'
      + '<div class="st-grid st-opts">' + (linked
        ? opt('🔗 예전 세이브 이어 보기', (L.linked ? '「' + esc(linkNm(L.linked)) + '」와 같은 커리어 · ' : '') + '예전 세이브 ' + (L.imported || 0) + '시즌을 같이 보고 있어요 · 어디까지 볼지 골라요', seg('data-stlk', LINK_MODES.map(function (m) { return [m[0], m[1]]; }), L.mode || 'trophies'), 'st-wide')
          + (L.linked ? link('data-stlkun="1"', '✂️', '연결 해제', '이 세이브는 다음 갱신부터 자기 이름의 기록만 봐요 · 이미 합쳐진 기록은 그대로 남아요') : '')
        : opt('🔗 예전 세이브 이어 보기', '아직 연결한 세이브가 없어요 · 같은 커리어의 다른 세이브가 있으면 홈 위에 카드가 떠요', '', 'st-wide st-dim')) + '</div>';
  }

  function perfBrief(box, j) {
    var sk = box.querySelector('.ns-perfspk'), more = box.querySelector('.ns-perfmore'), sp = j && j.spk;
    var ok = Array.isArray(sp) && sp.length === 3 && sp.every(function (x) { return Number.isInteger(x) && x >= 0; });
    if (sk) sk.textContent = ok ? '지난 1분간 0.1초 이상 멈춤 ' + sp[0] + '회' : '지난 1분 멈춤 기록을 받지 못했어요';
    if (!more) return;
    more.hidden = !ok && !(j && j.cost);
    more.ontoggle = function () {
      if (!more.open) return;
      var NM = { pitch2d: '2D 피치', lead: '다음 장면', reader: '기타 읽기', flags: '장면 상태', tick: '시간·점수', full: '평점·기록', inbox: '받은 편지함', other: '기타' };
      var cost = j && j.cost ? String(j.cost).split('; ').slice(0, 4).map(function (x) {
        var m = /^(\w+) ([\d.]+) ms\/s x\d+, worst ([\d.]+) ms/.exec(x);
        return m ? (NM[m[1]] || m[1]) + ' ' + m[2] + 'ms/초 (최대 ' + m[3] + 'ms)' : x;
      }).join(' · ') : '';
      var detail = ok ? 'FM 화면 전환 ' + sp[1] + '회 · 야고비 ' + sp[2] + '회 · 그 밖 ' + Math.max(0, sp[0] - sp[1] - sp[2]) + '회' : '';
      more.querySelector('.ns-perfcost').textContent = [detail, cost].filter(Boolean).join(' · ');
    };
    if (more.open) more.ontoggle();
  }
  // set-tabs-v1 (jacob 12-12 20:22 KST "새로로 길게보다 가로형식 · 위에서 방을 누르는형식"): under 야고비 6 the settings window
  // shows one room (tab) at a time along the top, and each room is up to three cards side by side instead of one long column.
  // The rows are the same nodes the builder made (same data-* keys and handlers); this only moves them into cards.
  // Anything a card list does not name stays in the room in a last card, so nothing can go missing.
  function ovWhenText(when) { return when === '3d' ? '하이라이트 때만' : '경기 중 계속'; }
  function stTabLay(ov) {
    var Q = function (s) { return ov.querySelector(s); };
    var row = function (s) { if (s.charAt(0) === '^') { var d = Q(s.slice(1)); return d ? d.closest('details.st-fold') : null; } var e = Q(s); return e ? (e.closest('.st-tog, .st-opt, .st-link, .st-capc, details.st-fold, .ns-ingame, .st-subsec') || e) : null; };   // '^sel' = the fold around it
    var flat = function (s) { var f = Q(s); if (f && f.tagName === 'DETAILS') { f.open = true; f.classList.add('st-flat'); } return f ? s : null; };
    var card = function (title, items, cls) { return { t: title, i: items, c: cls || '' }; };
    var lay = function (id, cards) {
      var sec = Q('#st-' + id); if (!sec) return;
      var box = document.createElement('div'); box.className = 'st-cards';
      cards.forEach(function (cd) {
        var c = document.createElement('div'); c.className = 'st-card' + (cd.c ? ' ' + cd.c : ''); c.innerHTML = '<h4>' + cd.t + '</h4><div class="st-cg st-grid' + (cd.c === 'st-cscr' ? ' st-quick' : '') + '"></div>';
        var g = c.lastChild; cd.i.forEach(function (it) { var n = it && row(it); if (n && !c.contains(n) && !n.contains(box)) g.appendChild(n); });
        if (g.children.length) box.appendChild(c);
      });
      var left = [].filter.call(sec.children, function (x) { return !x.classList.contains('st-sh') && !x.classList.contains('st-cards') && (x.querySelector('[data-sttxt], .st-omw, button, input') || x.classList.contains('st-tip')); });
      [].slice.call(sec.children).forEach(function (x) { if (!x.classList.contains('st-sh') && left.indexOf(x) < 0) x.remove(); });   // emptied grids and folds (mod-rooms looks for the first .st-grid)
      if (left.length) { var lc = document.createElement('div'); lc.className = 'st-card st-cwide'; lc.innerHTML = '<div class="st-cg"></div>'; left.forEach(function (x) { lc.firstChild.appendChild(x); }); box.appendChild(lc); }
      [].forEach.call(box.querySelectorAll('.st-opt, .st-tog, .st-link'), function (o) { var sm = o.querySelector('small'); if (sm && !o.title) o.title = sm.textContent; });   // rows show one line; the whole sentence on hover
      sec.appendChild(box);
    };
    // 자주 바꾸는 것
    lay('look', [card('🖥️ 화면', ['[data-nstheme]', '[data-nszoom]', '[data-nsclub]', '[data-nsart]'], 'st-cscr'),
      card('🎨 테마', ['.st-uisk'], 'st-csk'),
      card('🔊 소리 · 업데이트', ['[data-stsnd3]', '^[data-stsnd="alert"]', '[data-nsauto]', '[data-nshot]', '^[data-nsfont]'])]);
    var skc = Q('.st-csk'); if (skc) { var kb = document.createElement('button'); kb.type = 'button'; kb.className = 'st-skbtn'; kb.textContent = '크게 미리보기 ▾'; kb.setAttribute('aria-expanded','false'); kb.onclick = function () { var on = skc.classList.toggle('st-skbig'); kb.setAttribute('aria-expanded',String(on)); kb.textContent = on ? '크게 미리보기 접기 ▴' : '크게 미리보기 ▾'; }; skc.appendChild(kb); }
    // 경기 중 FM 위: the 야고비 경기 화면 switches and 끊김 줄이기 move to the next room first
    var mv = ['[data-nskey="autogame"]', '[data-nskey="gmfirst"]', '[data-nskey="htpop"]', '[data-nskey="ftpop"]', '[data-nskey="gclip"]', '[data-nskey="gcpass"]'].map(row).filter(Boolean), perf = Q('#st-perf');
    var hold = document.createElement('div'); mv.forEach(function (n) { hold.appendChild(n); }); if (perf) { perf.open = true; perf.classList.add('st-flat'); hold.appendChild(perf); }
    var ovr = Q('.st-ovr'); if (ovr) { var omw = Q('.st-omw'); if (omw) { var fd = document.createElement('details'); fd.className = 'st-fold st-omf'; fd.innerHTML = '<summary><span class="st-fi">▸</span><b>FM 화면 자리 지도</b><small>어디에 뜨는지 · 옮기기 · 끄기</small></summary><div class="st-fbody"></div>'; fd.lastChild.appendChild(omw); ovr.appendChild(fd); } }
    var gx = Q('.st-gsx-info'); if (gx) { var gxh = Q('.st-ovr'); if (gxh) gxh.parentNode.insertBefore(gx, gxh); }   // ov-lay-v1: 정보창 크기 goes with the window cards, not the on/off list
    var ovr2 = Q('.st-ovr'); if (ovr2) {   // ov-lay-v1: the on/off list in three small groups (늘 떠 있는 것 · 골 · 큰 순간 · 버튼), like the 👁 list
      var grp = function (t, keys) { var h = document.createElement(t ? 'div' : 'button'); h.className = 'st-ovgh';
        if (t) h.textContent = t;
        else { h.type = 'button'; h.setAttribute('data-stwhen', '1'); h.title = '보이는 때 선택으로 이동'; h.textContent = ovWhenText(ovCfg().when); }
         ovr2.appendChild(h); keys.forEach(function (k) { var n = ovr2.querySelector('[data-stovt="' + k + '"]'); n = n && n.closest('.st-tog'); if (n) { var sm = n.querySelector('small'); if (sm && SH[k]) sm.textContent = SH[k]; ovr2.appendChild(n); } }); };   /* Fable R-1: one short line each; the full sentence stays in the hover title and search */
      var SH = { ck: 'FM 점수 옆 👁 버튼으로 켜고 끄기', on: '경기 중 팬 응원과 반응', cap: '비서 한마디 자막', gslive: '4초마다 넘어가는 정보 카드', pp: '우리 선수 평점 · 체력 표', goal: '가운데 GOAL (선수 카드는 실험 기능)', gstrip: '골 · 퇴장 때 정보창 한 줄', gsq: '골 · 퇴장 · 교체 뒤에만 띄우기' };
      grp(null, ['on', 'strip', 'cap', 'gslive', 'pp']); grp('골 · 큰 순간', ['goal', 'concede', 'gstrip', 'gsq']); grp('정보창 카드', ['preko', 'subform', 'racelive']); grp('버튼', ['ck']);
      var plk = ovr2.querySelector('[data-pplk]'); plk = plk && plk.closest('.st-gsx'); if (plk) { plk.classList.add('st-gsx-pplk'); ovr2.parentNode.insertBefore(plk, ovr2); } var pmg = ovr2.querySelector('.st-gsx-ppmg'); if (pmg) ovr2.parentNode.insertBefore(pmg, ovr2);   // pp-merge-v1   // the panel's look picker goes to the window card, not above the on/off list
      var seq = ovr2.querySelector('[data-stovt="goalseq"]'), fx = ovr2.querySelector('[data-stovt="goal"]');
      if (seq && fx) fx.closest('.st-tog').after(seq.closest('.st-tog'));
      var oz = ovr2.querySelector('.st-ovz'), omf = ovr2.querySelector('.st-omf'); if (oz) ovr2.appendChild(oz); if (omf) ovr2.appendChild(omf); }
    lay('match', [card('🧩 화면 배치', ['[data-addon-layout]', '[data-addon-alerts]', '.st-olay'], 'st-cwide st-colay'),   /* ov-lay-v1 (jacob 12-13 17:35 KST '오버레이 설정창도 좀더 깔끔하게'): 배치 → 켜고 끄기 → 창마다 */
      card('👀 켜고 끄기', ['.st-ovr'], 'st-cck'),
      card('⚽ 골 · 득점 카드', ['[data-stpm="fjmode"]', '[data-stpm="fjlook"]', '[data-stpm="fjdur"]', '[data-stov="gop"]', '.st-fjo']),
      card('📈 정보창 · 📋 선수 판 · 💬 비서', ['.st-gsx-info', '.st-gsx-ppmg', '.st-gsx-pplk', '.st-capc', '[data-stov="hold"]', '[data-nscoach]']),
      card('🎛️ 모양 · 진하기 · 보이는 때', ['[data-stov="look"]', '[data-stov="op"]', '[data-stov="when"]', '[data-stov="top"]', '[data-stpm="fmjh"]', '#st-infmset'], 'st-cwide')]);   /* Fable R-2: the fifth card spans the row, so no column runs long */
    var fm = Q('#st-fm'); if (fm) fm.appendChild(hold);
    lay('fm', [card('⚽ 야고비 경기 화면', ['[data-nskey="autogame"]', '[data-nskey="gmfirst"]', '[data-nskey="htpop"]', '[data-nskey="ftpop"]', '[data-nskey="gclip"]', '[data-nskey="gcpass"]']),
      card('🔗 FM과 같이', ['[data-nsfm="fmstart"]', '[data-nsfm="fmquit"]', '[data-stpin]', '.ns-ingame', '#st-cont']),
      card('🪶 경기 중 끊김 줄이기', ['#st-perf'])]);
    lay('noti', [card('⚡ 한 번에 정하기', ['.st-popq', '[data-stpm="pmstyle"]', '[data-stpm="pmpack"]', '[data-nstsec]', '[data-sttempo]']),
      card('🪟 큰 팝업', [flat('#st-pops')]), card('💬 작은 알림 <small>오른쪽 아래</small>', ['[data-quiet-match]',flat('#st-toasts')])]);
    lay('feat', [card('🧩 기능', ['[data-nskey="sgrow"]', '[data-nstac="on"]', '[data-aisetup]', '[data-shall]', '[data-nsysm]', flat('#st-capa')]),
      card('🧠 전술 연구실 세부', [flat('#st-tactic')], 'st-ctac'), card('📼 지난 기록 · 세이브', [flat('#st-arch')], 'st-carch')]);
    var ah = Q('.st-carch .arch-help'); if (ah) { var hd = document.createElement('details'); hd.className = 'st-fold st-ahf'; hd.innerHTML = '<summary><span class="st-fi">▸</span><b>이럴 때 써요</b><small>3가지 경우 · 예전 기록 때문에 Y코인이 생기거나 지워지는 일은 없어요</small></summary><div class="st-fbody"></div>'; ah.parentNode.appendChild(hd); hd.lastChild.appendChild(ah); }
    var lf = Q('#st-labf'); if (lf) { lf.open = true; lf.classList.add('st-flat'); var ls = Q('#st-lab .st-sh > small'); if (ls) ls.textContent = '아직 다듬는 중이라 모두 기본 꺼짐 · 켜면 가끔 멈추거나 늦을 수 있어요'; }
  }
  function openNotiSettings(goSec, findQ) {
    var old = document.querySelector('.ns-ov'); if (old) { if (old.__svClose) old.__svClose(); else old.remove(); }
    var requested = goSec;
    var oc = ovCfg(), hk = hkNow();
    var EX = {"오버레이 버튼 (FM 위)": "창마다 마우스를 올리면 ⚙ → 눌러서 체크 · 전부 끄기 (다 끄면 FM 점수 옆 👁)", "팬 채팅": "'와 골!!' 같은 팬 반응", "골 연출": "화면 가운데에 '⚽ 23′ 9번 · 시즌 7호골'이 크게 떠요", "골 순간 띠": "위쪽에 '23′ ⚽ 1-0 · 시즌 7호골' 한 줄", "위쪽 정보창": "'순위 3위 ▲1' → '다른 경기 2-1' 차례로 바뀌어요", "선수 기록 판": "'평점 7.4 · 체력 82%' 선수 표", "📺 야고비 방송 패널": "골 넣으면 '9번 · 시즌 7호골' 카드, 경기 끝나면 'MOM · 평점 8.6' 카드", "📺 다른 방송 플러그인과 같이 쓰기": "최근 5경기 · 맞대결은 접고 승부 예측은 남겨요", "FM 위 창 보이는 때": "하이라이트 때만 = 장면이 끝나면 숨었다가 다음 장면에 다시 떠요", "다른 창을 띄웠을 때": "크롬 · 디스코드로 넘어가면 숨고, FM으로 돌아오면 다시 떠요", "🔔 팝업 양": "알맞게 = 경기 결과 · 업적은 팝업, 신문 · 매치데이 프로그램은 한 줄로", "경기 뒤 소식": "'3-1 승 · 순위 5→3 · 업적 1개'가 카드 한 장에", "경기 뒤 팝업 속도": "빠른 = '순위 5→3 · 7호골 · 업적 1개' 한 줄로 끝", "야고비가 경기 중 읽는 양": "가벼움 = 평점 · 순위가 몇 초 늦게 바뀌어요", "비서 자막": "'체력이 떨어졌어요, 교체 어때요?' 같은 한마디", "경기 화면 맨 위에 점수 고정": "긴 기록을 내려 보다가도 '67′ 2-1'이 늘 보여요", "시즌 성장 ▲▼ 보이기": "패스 14 ▲2 · 속도 15 ▼1", "🔍 CA/PA 보기": "선수단 표에 'CA 142 / PA 165' 칸이 생겨요", "자리 적합도 계산": "60 : 40 = 공 잡았을 때 역할을 60%, 수비할 때 역할을 40% 봐요", "야고비 깔기 전 기록 불러오기": "3시즌째에 깔아도 1 · 2시즌 기록이 채워져요"};   // set-ex-v1 (jacob 21:19 KST "예시도 더 명확하게"): one concrete "예)" line
    var exOf = function (t) { return EX[t] ? '<i class="st-ex">예) ' + esc(EX[t]) + '</i>' : ''; };
    var KW = { '오버레이 버튼 (FM 위)': 'FM 위 켜고 끄기 버튼 오버레이 체크리스트 전부 끄기 한 번에 다 끄기 다시 켜기 숨기기', '🔆 득점 카드 진하기': '골 연출 진하기 투명도 불투명 반투명', '팬 채팅': '오버레이 채팅창 팬채팅 채팅 끄기', '위쪽 정보창': '오버레이 3d', '경기 뒤 팝업 속도': '템포 흐름', '경기 화면 맨 위에 점수 고정': '전광판 스코어보드', 'FM 위 창 보이는 때': '3d 장면 오버레이', '경기 중 실시간 읽기': 'live 프레임 fps 렉 끊김 버벅 프레임 드랍', '야고비가 경기 중 읽는 양': '성능 fps 프레임 렉 끊김 버벅 느려 프레임 드랍 최적화 사양', '시즌 성장 ▲▼ 보이기': '스쿼드', '🔍 CA/PA 보기': '스쿼드 숨은 능력치 현재능력 잠재능력 ca pa', '같은 커리어의 다른 세이브 알려 주기': '대시보드', '처음 안내 다시 보기': '대시보드 홈 초기화 리셋 처음대로', '팩 개봉 연출': '전광판 애니메이션', '비서 자막': '비서 한마디 말', '화면 테마': '다크모드 라이트 밝게 어둡게 색 테마 다크 모드 라이트 모드', '글자 크기': '글씨 폰트 크기 확대 축소 줌 zoom 글씨 크기 폰트 크기', '글꼴': '폰트 font 글씨체', '🔊 소리': '음소거 볼륨 소리 끄기 효과음 mute', '알림음': '효과음 띵동', '배경 그림': '배경화면 이미지', '🎨 테마': '테마 화면 스킨 꾸미기 skin 먹빛 분석실 색', '구단 색 포인트': '팀 컬러 색상', '색약용 색': '색맹 접근성', '선수 기록 판': '선수 판 평점 체력 컨디션 오버레이 모양 먹빛 중계 그래픽 디자인', '큰 순간만 보기': '조용히 모드 quiet 카드 줄이기 조용히 모드', '📺 야고비 방송 패널': '득점 카드 mom goal 방송', 'FM 위 창 진하기': '투명도 불투명 유리 배경 반투명', '골 연출 진하기': '투명도 불투명 반투명', '다른 창을 띄웠을 때': '항상 위 맨 위 숨기기', '🔔 팝업 양': '팝업 끄기 알림 줄이기', '작은 알림 사라지는 시간': '토스트 알림 시간', 'FM 켜면 야고비도 켜기': '자동 실행 시작 같이 켜기 자동 시작 시작프로그램', 'FM 종료 시 함께 종료': '자동 종료 같이 끄기', '야고비 창을 맨 위에 고정': '항상 위 핀 pin topmost', 'FM 안 시즌 결산 창': 'ctrl+f6 결산 게임 안', '경기 시작하면 경기 화면 열기': '자동 전환 킥오프 라이브', '실시간 평점 · 선수 기록': '렉 끊김 가볍게', 'Y코인 · 산 물건 모든 세이브에서 쓰기': '코인 상점 공유', '전술 연구실': '전술 tactic', 'AI 고르기': 'gpt chatgpt claude gemini 인공지능 ai 연결', '오류 신고': '버그 신고 에러 bug', '야고비 삭제': '제거 언인스톨 uninstall 지우기', '기록 백업 · 다른 PC로': '백업 복원 이사 옮기기', '단축키 바꾸기': '키 hotkey 핫키', '패치 노트': '업데이트 변경 내역 버전', '도움말 · 자주 묻는 질문': 'faq 도움 사용법', '얼굴 팩 폴더': '페이스팩 face 얼굴', '문제 진단': '안됨 오류 점검', '골 2D 다시 보기': '리플레이 다시보기 replay', '아카데미 · 유스 후보': '아카데미 후보 유스 성장 경로 아카데미 후보 · 유스 성장 경로', '비서 설정': '비서 사진 말투', '📺 다른 방송 플러그인과 같이 쓰기': 'obs 스트리머 방송인' };   // set-words-v1: search words the plainer text dropped
    var tog = function (attr, on, ic, t, s, extra) { return '<label class="ns-row st-tog' + (extra || '') + '" title="' + esc(s + (EX[t] ? ' · 예) ' + EX[t] : '')) + '" data-sttxt="' + esc((t + ' ' + s + ' ' + (KW[t] || '')).toLowerCase()) + '"><span class="ns-ic">' + ic + '</span><span><b>' + t + '</b><small>' + s + '</small>' + exOf(t) + '</span><input type="checkbox" ' + attr + (on ? ' checked' : '') + '><i class="ns-sw"></i></label>'; };
    var row = function (x) { return tog('data-nskey="' + x[0] + '"', popOn(x[0]), x[1], x[2], x[3]); };
    var opt = function (t, s, seg, cls) { return '<div class="st-opt' + (cls ? ' ' + cls : '') + '" data-sttxt="' + esc((t + ' ' + (s || '') + ' ' + (KW[t] || '') + ' ' + String(seg || '').replace(/<[^>]*>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ')).toLowerCase()) + '"><span class="st-ol"><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + exOf(t) + '</span>' + seg + '</div>'; };
    var seg = function (attr, opts, cur) { return '<div class="seg">' + opts.map(function (o) { return '<button type="button" ' + attr + '="' + o[0] + '" class="' + (String(cur) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
    var link = function (attr, ic, t, s) { return '<button type="button" class="st-link" ' + attr + ' data-sttxt="' + esc((t + ' ' + s + ' ' + (KW[t] || '')).toLowerCase()) + '"><span class="ns-ic">' + ic + '</span><span><b>' + t + '</b><small>' + s + '</small></span><em>›</em></button>'; };
    var sec = function (k, ic, t, sub, body, acts) { if (V6S && SECN[k]) { ic = ''; t = SECN[k][0]; } return '<section class="st-sec" id="st-' + k + '" data-stsec="' + k + '"' + (k === 'cont' || k === 'perf' ? ' hidden' : '') + '><div class="st-sh"><h3>' + (ic ? ic + ' ' : '') + t + '</h3><small>' + sub + '</small><span class="st-cnt"></span>' + (acts || '') + '</div>' + body + '</section>'; };
    // set-tidy-v2 (jacob 12-05 21:09 KST "설정에 너무 많아 · 키고끄고 너무 많아서 한번에 알아보기 쉽게"): 12 칸 → 6 칸 + 🧪 접힘.
    // 자주 바꾸는 것은 ⭐ 기본에 한 화면, 가끔 쓰는 것은 ▸ 접힌 칸(<details class="st-fold">) 안으로. 기능은 하나도 빼지 않았다.
    // 켜고 끄는 것 = 스위치, 3개 이상 고르는 것 = 버튼 묶음. 예전 칸 이름(perf · cont · player · arch · tools · tactic)은 ST_ALIAS 로 새 자리를 연다.
    var SECS = [['look', '⭐', '기본'], ['match', '⚽', '경기 중'], ['noti', '🔔', '알림 · 소리'], ['fm', '🔗', 'FM과 함께'], ['feat', '🧩', '기능 · 기록'], ['about', '🛟', '도움 · 관리'], ['lab', '🧪', '실험 기능']];
    // set-v6-v1 (jacob 12-08 14:11 KST '설정도 좀더 다듬어야할듯 머가먼지모르겠어'): under 야고비 6 the menu says what you want to do,
    // and the 비서 한마디 place is picked from four small pictures (no letters). Same switches and keys as before.
    var V6S = v6On(), SECN = { look: ['자주 바꾸는 것', '화면 · 테마 · 소리'], match: ['경기 중 FM 화면 위', '방송 패널 · 골 · 채팅 · 비서'], noti: ['경기 뒤 알림', '팝업 양 · 작은 알림'], fm: ['경기 화면 · FM 연결', '켜고 끄기 · 끊김 줄이기'], feat: ['기능', '전술 연구실 · 지난 기록'], about: ['도움', '도움말 · 백업 · 진단'], lab: ['실험', '기본 꺼짐'] };   // set-tabs-v1: the tab row is narrow, so short names
    if (V6S) SECS = SECS.map(function (x) { return [x[0], x[1], SECN[x[0]] ? SECN[x[0]][0] : x[2], SECN[x[0]] ? SECN[x[0]][1] : '']; });
    var capCards = function () {
      var C = [['pin', '채팅창 맨 위에 고정', '마지막 한마디가 팬 채팅 위에 남아요'], ['line', '채팅 속 한 줄', '팬 채팅 사이에 한 줄로 섞여요'], ['a', '말풍선', 'FM 해설 줄 바로 위 · 사진과 함께'], ['c', '오른쪽 위 카드', '화면 구석에 작은 카드로']];
      return '<div class="st-capc" data-sttxt="비서 한마디 자리 자막 스타일 말풍선 카드 채팅"><div class="st-capt"><b>비서 한마디 자리</b><small>경기 중 비서 말이 나오는 자리 · 그림을 눌러 골라요</small></div><div class="st-capg">'
        + C.map(function (c) { return '<button type="button" data-stov="capStyle" data-v="' + c[0] + '" class="' + (oc.capStyle === c[0] ? 'on' : '') + '"><i class="cv cv-' + c[0] + '"><u class="ch"><u></u><u></u><u></u><u></u></u><u class="pn"></u><u class="bb"></u><u class="cc"></u><u class="fm"></u></i><b>' + c[1] + '</b><small>' + c[2] + '</small></button>'; }).join('') + '</div></div>';
    };
    var fold = function (id, t, sub, body, hid) { return '<details class="st-fold"' + (id ? ' id="st-' + id + '"' : '') + (hid ? ' hidden' : '') + '><summary><span class="st-fi">▸</span><b>' + t + '</b><small>' + sub + '</small></summary><div class="st-fbody">' + body + '</div></details>'; };
    var shopOk = !!(window.YG && window.YG.shop && window.YG.shop.open);
    var shopAll = false; try { shopAll = localStorage.getItem('yagobi.shopmode') === 'all'; } catch (e) { }
    var toastRows = toastOptions(row, opt);
    var popPre = popPreset();
    var popOpt;   // set-v6-v1: under 야고비 6 the 팝업 양 row leads '경기 뒤 알림 · 소리' (where the other after-match choices are)
    popOpt = opt('🔔 팝업 양', popPreTxt(popPre), seg('data-stpop', [['all', '다 보기'], ['mid', '✨ 알맞게']].concat([['quiet', '🤫 조용히']]).concat(popPre === 'custom' ? [['custom', '✏️ 내가 고름']] : []), popPre), 'st-popq' + (autoUpdHost() ? '' : ' st-wide'));
    var html = ''
      + sec('look', '⭐', '기본', '처음에 가장 많이 바꾸는 것',
        '<div class="st-grid st-quick">' + opt('밝기', '', '<div class="ns-themes">' + [['dark', '🌙', '다크', '기본 · 남색 톤'], ['black', '⚫', '블랙', '완전한 검정'], ['light', '☀️', '화이트', '밝은 화면']].map(function (x) { return '<button type="button" data-nstheme="' + x[0] + '" class="' + (themeNow() === x[0] ? 'on' : '') + '"><i class="ns-sw-' + x[0] + '"></i><b>' + x[1] + ' ' + x[2] + '</b><small>' + x[3] + '</small></button>'; }).join('') + '</div>')
        + opt('🎨 테마', '색 · 모서리 · 간격 · 글꼴을 한 번에 · 모든 화면과 팝업에 같이 입혀져요', '<div class="uisk-pick" id="uiskPick" aria-live="polite"></div>', 'st-wide st-uisk')
        + (v6On() ? tog('data-nsclub="1"', (function () { try { return localStorage.getItem('yagobi.clubtint') !== 'off'; } catch (e) { return true; } })(), '🏟️', '구단 색 포인트', '켜면 로고 뒤와 지금 있는 방 표시에 우리 구단 색이 살짝 들어가요') : '')   // club-tint-v1
        + (v6On() ? tog('data-nsart="1"', (function () { try { return localStorage.getItem('yagobi.art') !== 'off'; } catch (e) { return true; } })(), '🖼️', '배경 그림', '켜면 화면 뒤에 경기장 · 라커룸 그림이 은은하게 깔려요 · 끄면 그림 없이 더 가벼워요') : '')   // mg-art-v1
        // ui-skin-v1 (jacob 12-08 'FM처럼 스킨'): cards from mod-uiskin.js
        + opt('글자 크기', window.__yagobiZoom ? '자동 = 창이 크면 글자도 같이 커져요' : '', seg('data-nszoom', (window.__yagobiZoom ? [['auto', '자동']] : []).concat([90, 100, 110, 120, 130].map(function (z) { return [z, z + '%']; })), zoomAuto() ? 'auto' : zoomNow()))
        + opt('🔊 소리', sndLabel(), seg('data-stsnd3', [['on', '복원'], ['off', '🔇 전체 음소거']], sndMode()), 'st-sound')
        + (V6S ? '' : popOpt)
        + (autoUpdHost() ? tog('data-nsauto="1"', autoUpdOn(), '⬆️', '자동 업데이트', hotUpdOn() ? '새 버전을 알아서 설치 · 경기 중엔 절대 안 바꿔요 · 잘못되면 예전 버전으로' : 'FM이 꺼져 있을 때만 새 버전 설치 · 경기 중엔 절대 안 바꿔요 · 잘못되면 예전 버전으로') : '')
        + (hotUpdHost() ? tog('data-nshot="1"', hotUpdOn(), '⚡', 'FM 켠 채로 바로 적용', 'FM을 안 꺼도 새 버전으로 바뀌어요 · 경기 중엔 끝난 뒤에 · 문제가 생기면 저절로 예전 버전으로 · 끄면 FM 다시 켤 때').replace('<label ', '<label' + (autoUpdOn() ? '' : ' hidden') + ' ') : '') + '</div>'   // hot-v1: only with 자동 업데이트 on
        + fold('', '글꼴 · 색약용 색 · 움직임 줄이기', '가끔 바꾸는 화면 설정', '<div class="st-grid st-g1 st-lookx">' + opt('글꼴', '이 PC에 깔려 있는 글꼴만 고를 수 있어요', '<div class="ns-fonts">' + FONTS.map(function (f) { var ok = !f[2] || fontHas(f[2]); return '<button type="button" data-nsfont="' + f[0] + '" class="' + (fontNow() === f[0] ? 'on' : '') + (ok ? '' : ' na') + '"' + (ok ? '' : ' disabled title="이 PC에 없는 글꼴이에요"') + ' style="font-family:' + (f[2] ? "'" + f[2] + "'," : '') + 'inherit"><b>' + f[1] + '</b><small>' + (ok ? '가나다 Aa 123' : 'PC에 없음') + '</small></button>'; }).join('') + '</div>'
          + '<div class="ns-fcustom"><input type="text" maxlength="40" aria-label="다른 글꼴 이름" placeholder="글꼴 이름 입력" value="' + esc(fontNow().indexOf('custom:') === 0 ? fontNow().slice(7) : '') + '"><button type="button" class="ghost" data-nsfontset="1">적용</button><span class="ns-fmsg" role="status"></span></div>', 'st-wide') + '</div>'))
      + sec('match', '⚽', '경기 중', 'FM 경기 화면 위에 야고비가 띄우는 것',
        (window.__addonEdit && !/[?&](mini|overlay)=1/.test(location.search) ? link('data-addon-layout="1"', '▦', '오버레이 배치 편집', '창 위치 · 크기 · 잠금 · 해상도와 화면 배율별로 저장') : '')
        + (window.__addonRules && !/[?&](mini|overlay)=1/.test(location.search) ? link('data-addon-alerts="1"', '◉', '조건 알림', '선수 체력 · 이번 경기 누적 경고 · 상대 xG 급증 · 비서 자막 또는 작은 알림') : '')
        + (V6S ? capCards() : '') + '<div class="st-grid">' + tog('data-nskey="autogame"', gameAutoOn(), '📺', '경기 시작하면 경기 화면 열기', '켜면 킥오프 때 야고비가 매치센터 경기 화면으로 저절로 넘어가요 · 보던 화면이 있으면 기다려요')
        + tog('data-nskey="gmfirst"', gmFirstOn(), '🟧', '경기 화면 맨 위에 점수 고정', '켜면 아래로 내려도 점수 · 시간 · 교체 알림이 맨 위에 붙어 있어요')
        + tog('data-nskey="htpop"', popOn('htpop'), '📊', '하프타임 리포트 띄우기', '켜면 하프타임에 경기 기록 · 흐름 · 체력을 한 장으로 보여 줘요 · 보기만 하고 FM에는 아무것도 보내지 않아요')   /* ht-info-v4: on for everyone, not a lab feature */
        + tog('data-nskey="ftpop"', popOn('ftpop'), '🏁', '경기 끝 리포트 띄우기', '켜면 경기가 끝날 때 결과 · 득점 · 경기 기록 · 순위를 한 장으로 보여 줘요 · 자세한 건 매치센터에서')   /* ft-rep-v1 */
        + tog('data-nskey="gclip"', popOn('gclip'), '🎞', '골 2D 다시 보기', '켜면 골 직전 12초를 모아 두고 매치센터 › 리포트에서 ▶로 다시 봐요')
        + tog('data-nskey="gcpass"', popOn('gcpass'), '↗', '패스 순간 연출', '경기 끝나고 골을 다시 볼 때 마지막 패스와 뛰어간 길을 4초간 보여 줘요')
        + '<div class="st-ovgrp"><div class="st-ovh"><b>🎮 FM 화면 위에 띄우기</b>' + (v6On() ? '' : '<span><button type="button" class="ghost sm" data-stmove="1" title="팬 채팅 · 자막 · 골 연출을 끌어서 옮겨요 · 채팅 창 ✥ 버튼도 같아요">✥ 위치 옮기기</button><button type="button" class="ghost sm" data-streset="1" title="팬 채팅은 오른쪽 아래, 비서 자막과 골 연출은 원래 자리로">↺ 처음 자리</button></span>') + '</div>'
        + '<div class="st-grid st-opts st-ovlook">' + opt('🧩 FM 위 모양', '또렷하게 = 글씨 크게 · 작게 = 채팅 두 줄, 정보창 한 줄로 줄여요', seg('data-stov="look" data-v', [['a', '또렷하게 (기본)'], ['c', '작게 + 순간 카드']], ovLook()), 'st-wide') + '</div>'   /* ov-look-v1 */
        + ovLayHtml() + '<div class="st-ovr">' + tog('data-stovt="ck"', ovckIs('ck'), '👁', '오버레이 버튼 (FM 위)', '경기 중 FM 점수 옆 「👁 오버레이」 버튼 · 눌러서 띄울 것을 체크해 켜고 꺼요 · 한 번에 다 끄기도', ' st-mini')   /* ov-ck-v1: first, it switches the rest */
        + tog('data-stovt="on"', oc.on, '💬', '팬 채팅', '경기 중 FM 화면 위에 팬들의 반응이 떠요', ' st-mini')
        + tog('data-stovt="strip"', oc.strip, '📊', '경기 숫자 줄 ' + (oc.strip ? '켜짐' : '꺼짐'), '팬 채팅 안에 점유율 · 슈팅 · 유효 슈팅 · xG 표시', ' st-mini')
        + tog('data-stovt="goal"', gwOn(), '🎆', '골 연출', '우리 골이면 FM 화면 가운데에 GOAL이 크게 · 득점 카드는 왼쪽 위에', ' st-mini')
        + tog('data-stovt="concede"', concedeOn(), '◧', '실점 띠', '실점 띠를 3초간 표시하고 팬 채팅에 응원 세 줄을 남겨요. 득점 카드도 켜면 이어서 상대 득점자가 보여요.', ' st-mini')
        + tog('data-stovt="gstrip"', gsOn(), '⚽', '골 순간 띠', '골 · 퇴장 때 정보창에 한 줄 · 실점 띠와 겹치지 않아요', ' st-mini')
        + tog('data-stovt="gslive"', (loadJson('yagobi.overlay', {}) || {}).gslive !== false && gsOn() /* gslive-show-v1 (PC stage 183: looked switched off while the 중계 노트 lab was on): the switch shows what is saved */, '📈', '정보창', '하이라이트 동안 순위 · 흐름 · 다른 경기 카드가 4초마다 바뀌어요 · 누르면 고정', ' st-mini')   // gs-live-v2
        + tog('data-stovt="preko"', (loadJson('yagobi.overlay', {}) || {}).preko !== false, '⏱', '킥오프 예고', '정보창에 상대 전적과 경계 선수를 최대 30초간 표시해요', ' st-mini')
        + (function () { var oc2 = loadJson('yagobi.overlay', {}) || {}, nk2 = loadJson('yagobi.ovnote', {}) || {}, sz = oc2.gsz === 's' || oc2.gsz === 'l' ? oc2.gsz : 'm', pl = nk2.pl === 'tc' || nk2.pl === 'tl' || nk2.pl === 'bc' ? nk2.pl : nk2.fx >= 0 ? 'free' : pnDef() === 'tc0' ? 'tc' : 'tl',   /* gs-tl-v1: 위 왼쪽 is the default (pnDef) */ seg = function (at, cur, L) { return '<div class="seg">' + L.map(function (o) { return '<button type="button" ' + at + '="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
          return '<div class="st-gsx st-gsx-info"><span>정보창 크기</span>' + seg('data-gsz', sz, [['s', '작게'], ['m', '보통'], ['l', '크게']]) + (pl === 'free' ? '<small>정보창은 지금 직접 옮긴 자리예요 · 화면 배치를 다시 누르면 처음대로</small>' : '') + '</div>'; })()   /* top-skin-v1 · ov-lay-v1: the place comes from 화면 배치 */
        + tog('data-stovt="pp"', ppOn(), '📋', '선수 기록 판', '켜면 우리 선수 평점 · 체력 표가 FM 위에 떠요 · 보이는 때는 채팅과 같아요', ' st-mini')   /* pp-ov-v1 */
        + tog('data-stovt="subform"', (loadJson('yagobi.overlay', {}) || {}).subform !== false, '🔁', '교체 선수 성적 띠', '정보창에서 투입 10분 뒤 우리 선수의 평점과 기록을 한 번 보여 줘요', ' st-mini')
        + (function () { var mg = ppMerge(); return '<div class="st-gsx st-gsx-ppmg"><span>정보 카드 자리<small>선수 기록 판이 켜져 있을 때</small></span><div class="seg">' + [['off', '따로 두기 (기본)'], ['card', '판 위 카드'], ['line', '판 머리 한 줄']].map(function (o) { return '<button type="button" data-ppmg="' + o[0] + '" class="' + (mg === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div></div>'; })()   /* pp-merge-v1 (jacob 12-13 20:53 KST 'A b 둘다조아') */
        + (function () { var lk = (loadJson('yagobi.pp', {}) || {}).look === 'b' ? 'b' : 'a'; return '<div class="st-gsx"><span>선수 기록 판 모양</span><div class="seg">' + [['a', '먹빛 표 (기본)'], ['b', '중계 그래픽']].map(function (o) { return '<button type="button" data-pplk="' + o[0] + '" class="' + (lk === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div></div>'; })()   /* pp-look-v1 (jacob 12-13 'b로도 바꿀수있게'): 먹빛 표 = default; the 항목 list over FM has the same switch */
        + (function () { var F = window.YG && window.YG.fbot; if (!F || !F.ready || F.lab) return ''; var on = F.on; return '<div class="st-gsx st-gsx-fbot"><span>FM 하단 바 자동 숨기기<small>선수 기록 판과 같이 쓰기 좋아요 · 맨 아래에 마우스를 대면 나와요</small></span><div class="seg">' + [[1, '켜기'], [0, '끄기 (기본)']].map(function (o) { return '<button type="button" data-fbot="' + o[0] + '" class="' + (!!o[0] === on ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div></div>'; })()   /* fb-all-v1 */
        + '<p class="st-ovz">FM 위 창 크기: 오른쪽 아래 모서리를 끌면 통째로 크게 · 작게, 오른쪽 끝은 가로, 아래 끝은 세로' + (Object.keys(loadJson('yagobi.ovzoom', {}) || {}).length || Object.keys(loadJson('yagobi.ovbox', {}) || {}).length ? ' · <button type="button" class="st-ovzb" data-ovzreset="1">크기 모두 처음대로</button>' : '') + '</p>'   /* ov-rsz-v1 */
        + tog('data-stovt="goalseq"', goalSeqOn(), '🎬', '골 연출 순서', '득점 카드는 준비되는 즉시, 팬 반응은 한 박자 뒤에 보여요', ' st-mini')
        + tog('data-stovt="gsq"', gsQuiet(), '🤫', '큰 순간만 보기', '켜면 FM 위에 골 · 퇴장 띠와 골 · 교체 · 경고 뒤 카드만 떠요', ' st-mini')
        + tog('data-stovt="racelive"', raceOn(), '⚡', '다른 경기 순위 알림', '경쟁 팀의 골로 우리 순위가 바뀔 때만 정보창과 채팅에 알려요', ' st-mini')
        + tog('data-stovt="cap"', oc.cap, '💬', '비서 자막', '켜면 FM 화면 위에 비서 한마디가 자막으로 떠요 · 모양은 비서 설정에서', ' st-mini') + '</div>' + (v6On() ? '<div class="st-omw" data-sttxt="fm 화면 자리 지도 오버레이 자리 위치 옮기기 끄기 켜기 골 연출 팬 채팅 비서 자막 위쪽 정보창">' /* om-find-v1: the map is found by its name in the settings search */ + modPiece('ovmap', 'html', []) + '</div>' : '') + '</div>'   // ov-map-v1
        + (v6On() ? '<div class="st-grid st-opts">' + opt('📺 야고비 방송 패널', '다 보여주기 = 가운데 GOAL · MOM 카드까지 떠요 · 원래처럼 = GOAL! 팝업과 기본 카드만', seg('data-stpm="fjmode" data-v', [['all', '다 보여주기'], ['off', '원래처럼']], fjAll() ? 'all' : 'off')) + opt('🎬 골 화면 크기', '작게 = 점수판 밑 작은 상자 하나 (GOAL → 넣은 선수 · 리그 몇 호골 · 도움) · 크게 = 사진 · 숫자 칸 · 득점 TOP 5 · 그래프까지 다 나오는 큰 카드', seg('data-stpm="fjlook" data-v', [['calm', '작게'], ['full', '크게']], fjLook()), 'st-fjx') + (opt('⏱️ 득점 카드 떠 있는 시간', '골 뒤에 나오는 득점 카드 · 카드 위에 마우스를 올리면 멈춰요', seg('data-stpm="fjdur" data-v', [['s', '짧게 6.5초'], ['m', '보통 8.5초'], ['l', '길게 11초']], (function () { try { return localStorage.getItem('yagobi.fjdur') || 'm'; } catch (e) { return 'm'; } })()), 'st-fjx') + opt('🔆 득점 카드 진하기', '연하게 = 득점 카드 · GOAL 화면 뒤로 경기가 비쳐요 · 카드의 ◐ 버튼과 같아요', seg('data-stov="gop" data-v', [[70, '연하게'], [85, '보통'], [100, '진하게']], gwOpE()), 'st-fjx')) + opt('📺 다른 방송 플러그인과 같이 쓰기', '켜면 경기 전 화면에서 방송과 겹치는 숫자를 접어요 · 자동 = 그 플러그인이 있을 때만', seg('data-stpm="fmjh" data-v', [['auto', '자동'], ['on', '켜기'], ['off', '끄기']], fmjhPref()), 'st-wide') + '</div>' : '')   // fmjh-v1 (ideas8 #11) (ideas8 #10): under 6 the 자리 지도 holds ✥ 옮기기 · ↺ 처음 자리
        + link('data-nscoach="1"', '🧢', '비서 설정', '비서 사진 · 이름 · 말투 · 얼마나 자주 말할지 · 글씨 크기') + '</div>'
        + fold('', '자막 모양 · 보이는 때', '5개', '<div class="st-grid st-opts">' + (V6S ? '' : opt('자막 스타일', '채팅창 고정: 팬 채팅 맨 위에 📌로 마지막 한마디가 남아요', seg('data-stov="capStyle" data-v', [['pin', '📌 채팅창 고정'], ['line', '채팅 한 줄'], ['a', '말풍선'], ['c', '오른쪽 위 카드']], oc.capStyle)))   /* set-tabs-v1: under 6 the four pictures above pick the same thing */
          + opt('비서 한마디 떠 있는 시간', '몇 초 뒤 사라질지 · 0초는 다음 말까지 유지해요', seg('data-stov="hold" data-v', [[7, '7초'], [15, '15초'], [30, '30초'], [0, '다음 말까지']], oc.hold))
          + opt('다른 창을 띄웠을 때', '게임 볼 때만 = 다른 창으로 가면 FM 위 창이 숨어요', seg('data-stov="top" data-v', [['game', '🎮 게임 볼 때만'], ['any', '📌 항상 맨 위']], oc.top))
          + opt('골 연출 진하기', '연하게 = 골 연출 뒤로 경기가 더 잘 보여요', seg('data-stov="gop" data-v', [[70, '연하게'], [85, '보통'], [100, '진하게']], gwOpE()), v6On() ? 'st-fjo' : '')   /* gw-op-v1 */
          + opt('FM 위 창 보이는 때', '하이라이트 때만 = 경기 장면이 나올 때만 · 경기 중 계속 = 그 사이에도 (선수 기록 판도 같이 · 2D 화면에서 가리면 끌어서 옮기세요)', seg('data-stov="when" data-v', [['3d', '하이라이트 때만'], ['match', '경기 중 계속']], oc.when))
        + opt('FM 위 창 진하기', '팬 채팅 · 비서 · 선수 기록 판 같이 (위 정보 창은 늘 진하게 · 골 연출은 따로 고를 수 있어요) · 유리처럼 = 바탕만 비치고 글씨는 또렷해요', seg('data-stov="op" data-v', [[1, '유리처럼'], [70, '연하게'], [86, '보통'], [100, '진하게']], oc.glass ? 1 : oc.op)) + '</div>')
        + (labInfmSet() ? fold('infmset', 'FM 안에 그리기 (실험)<i class="yg-lab">🧪 실험</i>', '표시 항목 · 공통 옵션 · 자리 · 크기 · 색 세트 · 기본 꺼짐', '<div class="st-infmset" data-sttxt="fm 안에 그리기 실험 점수 띠 경기 기록 선수 기록 판 이야기 카드 goal 득점자 비서 자막 킥오프 알림 하프타임 경기 끝 최근 경기 세트"></div>') : '')   /* infmset-fix-v1 (Fable FIX-2): only for lab testers (the DLL said infm:true once) */
        // v5.19.7 (FM코리아 "경기 중 프레임 드랍"): shown only when the game side answers /api/perf.
        + fold('perf', '경기 중 끊김 줄이기 (성능)', '읽는 양 · 스위치 ' + (window.__v6no2d ? 4 : 5) + '개', '<div class="st-grid st-opts">' + opt('야고비가 경기 중 읽는 양', '가벼움 = 갱신을 줄여요 · 풍부 = ' + (window.__v6no2d ? '' : '2D 피치까지 ') + '숫자가 빨리 바뀌어요', seg('data-nsperf', [['light', '🪶 가벼움'], ['normal', '⚖️ 보통'], ['rich', '✨ 풍부']], ''), 'st-wide') + '</div>'
        + '<div class="st-grid">' + tog('data-nsperft="live"', true, '📡', '경기 중 실시간 읽기', '끄면 경기 중 숫자가 멈춰요 · 끊김 원인 찾을 때만 · 기록은 경기 뒤에 채워져요')
      + tog('data-lightguard="1"', lightAllowed(), '🪶', '가벼움 지킴이', '경기가 끊기면 효과와 채팅을 줄이고 2분 동안 안정되면 되돌려요')
        + (window.__v6no2d ? '' : tog('data-nsperft="pitch"', false, '🟩', '2D 피치', '선수 · 공 위치를 계속 읽어요 · 가장 무거운 항목이라 기본은 꺼짐 · 켜면 경기 중 화면에 2D 피치가 나와요'))
        + tog('data-nsperft="stats"', true, '⭐', '실시간 평점 · 선수 기록', '끄면 경기 중 선수 평점이 안 나와요 · 더 가벼워요')
        + tog('data-nsperft="table"', true, '📋', '실시간 순위표 · 다른 경기', '끄면 순위 · 다른 경기 점수가 안 나와요') + '</div>'
          + '<details style="font-size:13px;line-height:1.55"><summary>경기가 끊기거나 GPU 사용량이 높을 때</summary>같은 경기에서 창을 최소화했을 때와 열었을 때를 비교해 보세요. 다음에는 창을 연 채 팬 채팅·자막만 잠깐 꺼 보세요. 그래도 끊기면 표시를 복원한 뒤 실시간 읽기만 꺼서 차이를 살펴보세요. 확인한 항목은 원래대로 돌려 주세요.</details><p class="st-note">창 자동 전환(실험 기능)을 켜면 장면을 놓치지 않게 빠른 읽기는 그대로예요.</p>'
          + '<div data-sttxt="경기 중 끊김 줄이기 성능 프레임 렉 지난 1분간 0.1초 이상 멈춤 작업별 부담"><p class="ns-perfspk"></p><details class="ns-perfmore"><summary>멈춤 원인 · 작업별 시간</summary><p class="ns-perfcost"></p></details></div>'
          + '<div class="st-tip"><b>💡 FM 끊김 줄이는 팁</b><small>야고비가 바꾸는 건 없어요. 직접 해 보세요.</small><ul>'
          + '<li>FM 그래픽 품질(경기 3D)을 한 단계 낮추기</li>'
          + '<li>Steam 오버레이와 Xbox Game Bar 끄기</li>'
          + '<li>3D 장면이 시작되거나 끝날 때 잠깐 멈칫하는 건 FM 자체 때문이에요 (게임의 오류 보고 기록). 야고비를 꺼도 똑같다면 FM 쪽이에요. 커뮤니티에는 이걸 끄는 모드도 있어요.</li></ul></div>', true))
      + sec('noti', '🔔', '알림 · 소리', '꺼도 기록 · 업적 · 카드는 계속 쌓여요',
        (V6S ? '<div class="st-grid st-opts">' + popOpt + '</div>' : '') + '<div class="st-grid st-opts">' + opt('경기 뒤 소식', '한눈 요약 = 카드 한 장에 모아서 · 하나씩 = 소식마다 팝업 하나', seg('data-stpm="pmstyle" data-v', [['sum', '📋 한눈 요약'], ['box', '⬜ 같은 크기로 하나씩'], ['each', '하나씩 (예전)']], pmStyle()))
        + opt('카드 팩 순서', '결과 먼저 = 결과 · 업적을 본 뒤에 카드 팩을 열어요', seg('data-stpm="pmpack" data-v', [['last', '📋 결과 먼저'], ['first', '🎴 팩 먼저']], pmPackLate() ? 'last' : 'first'))
        + opt('작은 알림 사라지는 시간', '오른쪽 아래 작은 알림이 몇 초 뒤 닫힐지', seg('data-nstsec', [[0, '안 닫음'], [5, '5초'], [10, '10초'], [30, '30초']], toastSec()))
          // pol-home-v2 (Fable 12-07): 진행 템포 is picked once on 홈 and then lives here
          + (window.YG && YG.brief && YG.brief.setTempo ? opt('경기 뒤 팝업 속도', '빠른 = 바뀐 것 3개만 한 줄로 · 몰입 = 하나하나 크게', seg('data-sttempo', [['fast', '⏩ 빠른'], ['normal', '▶️ 보통'], ['deep', '🎬 몰입']], YG.brief.tempo())) : '') + '</div>'
        + fold('pops', '큰 팝업 하나씩 고르기', POP_KINDS.length + (V6S ? '개 · 위 "팝업 양"으로 한 번에 바꿀 수도 있어요' : '개 · 위 ⭐ 기본의 "팝업 양"으로 한 번에 바꿀 수도 있어요'),
          '<div class="st-grid st-opts">' + opt('큰 소식 보여 주는 방법', '한 줄만 = 팝업 대신 아래에 한 줄 · 눌러야 열려요', seg('data-stpm="pmquiet" data-v', [['smart', '✨ 팝업으로'], ['quiet', '🤫 한 줄만']], pmQuiet() ? 'quiet' : 'smart')) + '</div>'
          + '<div class="st-grid st-g3 st-chips">' + POP_KINDS.map(function (x) { var sh = x[2].replace(/ 팝업$/, ''); if (KW[sh]) sh = x[2]; return V6S && sh !== x[2] ? row([x[0], x[1], sh, x[3]]).replace('data-sttxt="', 'data-stfull="' + esc(x[2]) + '" data-sttxt="' + esc(x[2].toLowerCase()) + ' ') : row(x); }).join('')   /* set-short-v1: the card is called 큰 팝업, so the chips drop the word (idle QA: names cut at 1000 px) */ + '</div>' + '<div class="st-packfx"><span>🎴 카드팩 여는 장면 <small>팩 개봉 연출이 켜져 있을 때</small></span>' + seg('data-nspackfx', [['lt', '💡 조명'], ['sb', '🏟️ 전광판'], ['tn', '🚇 터널'], ['lk', '🚪 라커룸']], packFx()) + '</div>'
          + '<div class="st-acts"><button type="button" class="ghost sm" data-nsall="on">모두 켜기</button><button type="button" class="ghost sm" data-nsall="off">모두 끄기</button></div>')
        + opt('이번 경기만 조용히', '한 경기 동안 작은 알림만 쉬어요', '<button type="button" class="ghost sm" data-quiet-match>' + (window.YG.mods.matchquiet?.caption() || '경기 보기') + '</button>')
        + fold('toasts', '작은 알림 하나씩 고르기', toastRows.count + '개 · 오른쪽 아래에 잠깐 뜨는 알림', '<div class="st-grid st-g3 st-chips">' + toastRows.html + '</div>')
        + fold('', '소리 종류별', '알림음과 골 소리를 따로 켜고 끄기', '<div class="st-grid st-opts">'
          + opt('알림음', '새 소식 · 업적이 올 때 나는 짧은 소리', seg('data-stsnd="alert" data-v', [['on', '켜기'], ['off', '끄기']], sndChoice('alert') ? 'on' : 'off'))
          + opt('골 · 스킨 소리', '우리 팀 골 소리 · 스킨에 딸린 소리', seg('data-stsnd="goal" data-v', [['on', '켜기'], ['off', '끄기']], sndChoice('goal') ? 'on' : 'off')) + '</div>'))
      + sec('fm', '🔗', 'FM과 함께', '야고비 경기 화면 · FM과 같이 켜고 끄기 · 끊김 줄이기',
        '<div class="st-grid">' + tog('data-nsfm="fmstart"', fmPref('fmstart'), '🚀', 'FM 켜면 야고비도 켜기', 'FM27을 켜면 몇 초 뒤 야고비도 저절로 열려요')
        + tog('data-nsfm="fmquit"', fmPref('fmquit'), '🌙', 'FM 종료 시 함께 종료', '켬 · 함께 종료　/　끔 · 계속 볼지 묻기')
        + tog('data-stpin="1"', pinOn(), '📍', '야고비 창을 맨 위에 고정', '켜면 야고비가 항상 맨 위 · 경기 중 자동 창 전환은 쉬어요 · 위쪽 📍 버튼과 같아요')
        + '<span class="ns-ingame" hidden>' + tog('data-nsig="1"', false, '🏁', 'FM 안 시즌 결산 창', '켜면 FM 안에서도 시즌 결산을 봐요 (<b class="ns-igkey">Ctrl+F6</b>) · 1월과 시즌 끝엔 저절로 열려요') + '</span></div>'
        // mod-continue fills this block (its own switches) and calls ov.__stRefresh; it keeps the #st-cont id and the .st-sh h3/small it renames.
        + '<div class="st-subsec" id="st-cont" hidden><div class="st-sh"><h3>▶️ 진행</h3><small>⏩ 경기 날까지 · 🌙 경기 전날까지 · 중요한 일에서 멈춰요</small></div><div class="st-grid st-cont-slot"></div></div>')
      + sec('feat', '🧩', '기능 · 기록', '기능 켜고 끄기 · 지난 기록 불러오기',
        '<div class="st-grid">' + tog('data-nskey="sgrow"', sgOn(), '📈', '시즌 성장 ▲▼ 보이기', '켜면 선수단 표에 이번 시즌 능력치가 오르고 내린 만큼 ▲▼로 보여요')
        + tog('data-nstac="on"', !!tacCfg().on, '🧠', '전술 연구실', '끄면 전술 연구실 메뉴와 비서의 "전술 같이 짜기"가 숨어요')
        + link('data-aisetup=""', '🤖', 'AI 고르기', '<span class="st-ai">Claude · ChatGPT · Gemini · 로컬 AI 중 내가 쓰는 AI</span>')
        + (shopOk ? link('data-shall="1"', '🪙', 'Y코인 · 산 물건 사용 범위', (shopAll ? '모든 커리어' : '이번 커리어') + ' · 상점에서 모든 세이브의 공유 범위를 비교해요') : '')
        + (ysDetected() ? opt('🧮 Yagobi Stat 모드', '켜면 평점만 · 끄면 야고비 점수와 1점 넘게 다를 때 ▲▼', '<div class="seg ns-ysm">' + [['on', '평점만'], ['off', '▲▼ 보기']].map(function (o) { return '<button type="button" data-nsysm="' + o[0] + '" class="' + ((ysMode() ? 'on' : 'off') === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>') : '') + '</div>'
        + fold('tactic', '🧠 전술 연구실 세부', '추천 · 지도 · 비교 등 17개 + 자리 적합도',         (function () {
          var tc = tacCfg(), tt = function (k, ic, t, s) { return tog('data-nstac="' + k + '"', !!tc[k], ic, t, s); };
          return '<div class="st-grid">' + tt('ai', '🤖', 'AI로 전술 대화', '켜면 아무 말로 물어봐도 알아들어요 (AI 연결 필요) · 끄면 포메이션 · 스타일 말만')
            + tt('ti', '💡', '비서의 팀 지침 추천', '우리 선수 능력치에 맞춰 바꾼 줄에 💡와 이유 · 끄면 스타일 기본값만')
            + tt('roles', '🎭', '선수별 역할 추천', '선수 능력치로 더 맞는 역할을 🎭로 알려 줘요 · 한 번 누르면 그 역할로 바꿔요')
            + tt('pi', '👤', '개인 지침 추천', '선수마다 최대 2개 (드리블 · 크로스 · 태클 자제 …) · FM에 옮기는 법에도 들어가요')
            + tt('ab', '🔤', '역할 이름을 FM 줄임말로', 'CHF · TAM처럼 FM 전술 화면식 줄임말 · 끄면 한글 이름 (피치 아래 버튼으로도 바꿔요)')
            + tt('zone', '🗺️', '자리별 약점 지도', '피치 위 "🗺️ 약점" 버튼 · 9칸 중 가장 약한 자리와 메울 후보')
            + tt('pair', '🤝', '호흡 짝꿍', '피치 위 "🤝 호흡" 버튼 · 야고비 경기 기록으로 같이 많이 뛴 짝')
            + tt('subs', '🔁', '교체 플랜', '아래 경기 준비 탭 · 몇 분에 누구를 넣을지 (나이 · 체력 · 컨디션)')
            + tt('cmp', '🆚', '전술 A/B 비교', '① 전술 고르기의 "🆚 다른 전술과 비교" · 자리별 점수 비교')
            + tt('move', '⚽', '움직임 화살표 · 재생', '공 있을 때 / 없을 때 모양과 화살표, ▶ 움직임 재생')
            + tt('autoplay', '▶', '열 때 움직임 자동 재생', '전술 연구실을 열면 한 번 저절로 재생해요 · 기본 꺼짐')
            + tt('opp', '🆚', '다음 상대 맞춤 카드', '상대 순위 · 득실로 스타일과 지침을 제안해요')
            + tt('checks', '🔎', '비서 체크', '뒷공간 · 압박 체력 · 빌드업 같은 경고 카드')
            + tt('meta', '🔥', 'FM 메타 보이기', '많이 쓰는 지침 · 역할에 🔥 표시와 FM 메타 탭 · 커뮤니티 자료 요약')
            + tt('pool', '🔭', '스카우팅 풀 후보', '"더 잘 맞는 후보"에 스카우팅 풀 선수를 넣어요')
            + tt('youth', '🌱', '아카데미 · 유스 후보', '"더 잘 맞는 후보"와 유스 탭에 아카데미 선수를 넣어요')
            + tt('recruit', '🧑‍💼', '비서 추천(영입)으로 이어 찾기', '약한 자리 유형을 스카우팅 화면 비서 추천 탭에 바로 물어봐요') + '</div>'
            + '<div class="st-grid st-opts">' + opt('자리 적합도 계산', '선수가 자리에 얼마나 맞는지 · 공 있을 때 : 없을 때 역할 비중', seg('data-nstacv="fit" data-v', [[50, '50 : 50'], [60, '60 : 40 (기본)'], [70, '70 : 30']], tc.fit)) + '</div>'
            + '<p class="st-note">ℹ 전술 연구실은 FM 전술 화면을 바꾸지 않아요. "📋 FM에 옮기는 법"대로 직접 맞추면 돼요. 숨은 능력치(CA · PA 등)는 읽지 않아요.</p>';
        })())
        + fold('arch', '📼 지난 기록 · 세이브 연결', '야고비를 깔기 전 시즌 · 다른 이름으로 저장한 세이브', archSettings(tog, opt, seg, link))
        + fold('capa', '🧪 CA/PA 보기 (숨은 능력치 · 실험)', '기본 꺼짐', '<div class="st-grid st-opts"><div class="ns-capa st-wide" hidden>' + opt('🔍 CA/PA 보기', '켜면 게임이 숨겨 둔 현재(CA) · 잠재(PA) 능력 숫자가 선수단 표와 이적시장 선수 줄 옆에 나와요 · 보기만 하고 야고비 추천·점수에는 안 써요', seg('data-nscapa', [['off', '다 끄기'], ['ca', 'CA만'], ['both', 'CA/PA 다']], '')) + '</div></div>', true))
      + sec('about', '🛟', '도움 · 관리', '패치 노트 · 백업 · 문제가 생겼을 때',
        '<div class="st-grid">' + link('data-nshelp="1"', '❓', '도움말 · 자주 묻는 질문', '삭제 · 소리 · 채팅 옮기기 · AI 연결 · 기록 위치 (F1)') + link('data-nsrpt="1"', '🐞', '오류 신고', '기록 파일 만들고 GitHub 신고 양식 열기')
        + link('data-nswn="1"', '📋', '패치 노트', '지난번 본 뒤 바뀐 것 · 전체 기록') + link('data-stwelcome="1"', '👋', '처음 안내 다시 보기', document.body.classList.contains('yg5') ? '여섯 방과 현재 구단 보기' : '홈 맨 위에 처음 쓰는 사람용 안내 세 칸')
        + link('data-stbackup="1"', '💾', '기록 백업 · 다른 PC로', '카드 · 기록실 · 업적 · 설정을 파일 하나로') + link('data-stface="1"', '🖼️', '얼굴 팩 폴더', '다른 드라이브에 깐 선수 얼굴 팩 연결') + link('data-stkeys="1"', '⌨️', '단축키 바꾸기', '위치 조정 ' + esc(hk.move) + ' · 잠깐 숨기기 ' + esc(hk.hide) + ' · 메뉴 키 · 게임 안 키')
        + link('data-nsdiag="1"', '🩺', '문제 진단', '창 전환 · FM 위 창 · 연결이 잘 되는지 점검') + link('data-nsdel="1"', '🗑️', '야고비 삭제', '프로그램 · 모드 지우기 (세이브는 그대로)') + '</div>' + YG_DISCLAIMER)
      + sec('lab', '🧪', '실험 기능', '아직 다듬는 중이라 접어 뒀어요',
        fold('labf', '🧪 실험 기능 보기', '기본 꺼짐 · 베타', '<div class="st-grid">'   /* no-fm-cmd-v1: the '경기 중 야고비에서 FM 조작' row is gone */
        + (WINSW_HIDE ? '' : tog('data-nssw="1"', winSwOn(), '🔁', '경기 중 FM ↔ 야고비 창 자동 전환' + '<i class="yg-lab">🧪 실험</i>', '3D 장면은 FM, 장면 사이 · 하프타임 · 경기 끝은 야고비가 앞으로 · 키보드는 늘 FM에 있어요 · "FM 화면 보기"를 누르면 다음 장면까지 FM 그대로 · 기본 꺼짐', ' st-labw')
          // ways-v1 (jacob 12-07 "넷 다 실제 게임 상황이라도 하고 만들어봐"): four ways to live with FM's 3D clips, compared in real matches
          + opt('3D 장면 때 야고비는' + '<i class="yg-lab">🧪 비교 중</i>', '창 바꾸기 = 장면 땐 FM만 · 장면 창 = FM 화면이 야고비 안에 · 옆 띠 = 장면 때 오른쪽 띠로 접힘 · 나란히 = 경기 내내 오른쪽 칸 · 위 "창 자동 전환"을 켰을 때만', seg('data-nsway', [['swap', '창 바꾸기'], ['pip', '장면 창'], ['strip', '옆 띠'], ['side', '나란히']], winWayNow()), ' st-labw st-way'))
        + tog('data-nslab="scf"', labOn('scf'), '🧑‍💼', '비서 추천 조건을 FM 선수 검색에 넣기' + '<i class="yg-lab">🧪 실험</i>', 'AI 영입 추천의 검색 조건을 FM 검색 화면에 자동으로 넣어요 · 기본 꺼짐 · 응답이 없으면 8초 뒤 멈추고 안내로 돌아가요', ' st-labw')
        + tog('data-nslab="cont"', labOn('cont'), '▶', '야고비에서 FM 날짜 진행' + '<i class="yg-lab">🧪 실험</i>', '▶ 진행 버튼 · Space · 경기 날까지 자동 진행과 📬 받은 편지함 · 기본 꺼짐 · 야고비를 다시 켜면 적용돼요', ' st-labw')
        + tog('data-nslab="fjcard"', labOn('fjcard'), '⚽', '골 넣은 선수 카드' + '<i class="yg-lab">🧪 실험</i>', '우리 골 때 GOAL 뒤에 득점 선수 카드 (사진 · 시즌 골 · 도움) · 기본 꺼짐 = 가운데 GOAL만', ' st-labw')   /* goal-only-v1 */
        + tog('data-nslab="repov"', labOn('repov'), '🖥', '하프타임 · 경기 끝 리포트를 FM 화면 위에도' + '<i class="yg-lab">🧪 실험</i>', '리포트를 FM 게임 화면 위 창에도 띄워요 (접기 · 끌어 옮기기) · 기본 꺼짐 = 야고비 창에만 · 새 Yagobi.exe가 있어야 떠요', ' st-labw')   /* yagobi-only-v1 (jacob 12-15 '하려했다가 뺀거는 우선 다 실험실로'): the over-FM copy lives on in the lab */
        + '</div><div class="st-pnopt"></div>'   /* pn-one-v1: the 📺 중계 노트 lab row is gone (its cards live in the 정보창) */
        + '<p class="st-note">⚠ 베타라 가끔 멈추거나 창이 늦게 바뀔 수 있어요. 끄면 교체 · 팀토크 · 전술은 평소처럼 FM에서 하면 돼요.</p>'
        + ysLabHtml(opt, seg)));   // 🧪 Yagobi Stat (#152/#157/#210) sits in the folded lab with the other experiments
    var ov = el('<div class="tw-ov ns-ov st-ov"><div class="tw-box ns-box st-box" role="dialog" aria-label="설정"><div class="st-hd"><span class="cb-kicker">⚙️ 설정</span><h2>설정</h2>'
      + '<label class="st-q"><i>🔎</i><input type="search" placeholder="설정 찾기 · 자막, 알림, 테마, AI…" autocomplete="off"></label>'
      + '<button type="button" class="tw-x" aria-label="닫기">✕</button></div>'
      + '<div class="st-body"><nav class="st-nav">' + SECS.map(function (s, i) { return '<button type="button" data-stgo="' + s[0] + '" class="' + (i ? '' : 'on') + '"' + (s[0] === 'perf' ? ' hidden' : '') + '><i>' + s[1] + '</i><span>' + s[2] + (s[3] ? '<small class="st-nsub">' + s[3] + '</small>' : '') + '</span><em></em></button>'; }).join('') + '</nav>'
      + '<div class="st-main">' + html + '<p class="st-none" hidden>찾는 설정이 없어요. 다른 말로 찾아보세요.</p></div></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var TABS = V6S && !window.__stNoTabs; if (TABS) { ov.classList.add('st-tabs'); try { stTabLay(ov); } catch (e) { ov.remove(); window.__stNoTabs = true; try { return openNotiSettings(goSec, findQ); } finally { window.__stNoTabs = false; } } }   // set-tabs-v1: if moving rows ever fails, open the plain list instead of a half-moved one
    try { if (ysHostOk()) window.chrome.webview.postMessage('ystat:get'); } catch (e) { }   // 🧪 Yagobi Stat: ask Yagobi.exe what is in the game now
    var main = ov.querySelector('.st-main'), q = ov.querySelector('.st-q input'), flt = 'all';
    var tabGo = function (id) { var s1 = ov.querySelector('#st-' + id); if (!s1) return; [].forEach.call(ov.querySelectorAll('.st-sec'), function (x) { x.classList.toggle('st-cur', x === s1); }); [].forEach.call(ov.querySelectorAll('[data-stgo]'), function (b) { var on = b.getAttribute('data-stgo') === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; }); main.scrollTop = 0; };   // set-tabs-v1
    if (TABS) {
      var nav0 = ov.querySelector('.st-nav'); nav0.setAttribute('role', 'tablist'); [].forEach.call(nav0.querySelectorAll('[data-stgo]'), function (b) { b.setAttribute('role', 'tab'); });
      nav0.addEventListener('keydown', function (e) { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; var bs = [].filter.call(nav0.querySelectorAll('[data-stgo]'), function (b) { return !b.hidden; }), i = bs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); var n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.focus(); tabGo(n.getAttribute('data-stgo')); });
      tabGo('look');
    }
    // Counts: each section's "켜짐 n/m" and the filter totals, redrawn after every change.
    var counts = function () {
      var all = 0, on = 0;
      [].forEach.call(ov.querySelectorAll('.st-sec'), function (s) {
        var cb = [].filter.call(s.querySelectorAll('.st-tog input'), function (c) { return !c.closest('[hidden]:not(.sv-body)'); }), n = cb.filter(function (c) { return c.checked; }).length;
        all += cb.length; on += n;
        var t = cb.length ? n + '/' + cb.length : '';
        s.querySelector('.st-cnt').innerHTML = cb.length ? '켜짐 <b>' + n + '</b>/' + cb.length : '';
        var nv = ov.querySelector('[data-stgo="' + s.getAttribute('data-stsec') + '"] em'); if (nv) nv.textContent = t;
      });
      [].forEach.call(ov.querySelectorAll('[data-stflt]'), function (b) { var k = b.getAttribute('data-stflt'); b.querySelector('b').textContent = k === 'all' ? all : k === 'on' ? on : all - on; });
      [].forEach.call(ov.querySelectorAll('.st-tog'), function (l) { var c = l.querySelector('input'); l.classList.toggle('is-on', !!(c && c.checked)); });
      [].forEach.call(ov.querySelectorAll('.st-card'), function (c) { var g = c.querySelector('.st-cg'); c.hidden = !!g && ![].some.call(g.children, function (x) { return !x.hidden; }); });   // set-tabs-v1: a card whose rows all wait for the game stays hidden
      var tm = ov.querySelector('[data-nskey="toast"]'); [].forEach.call(ov.querySelectorAll('[data-nskey^="t-"]'), function (c) { var l = c.closest('.st-tog'); l.classList.toggle('st-dim', !!tm && !tm.checked); l.title = (tm && !tm.checked ? '작은 알림 전체가 꺼져 있어서 지금은 안 떠요 · ' : '') + l.querySelector('small').textContent; });
    };
    // set-fj-rows (idle QA 12-12: after 원래처럼 → 다 보여주기 the 카드 시간 · 진하기 rows only came back on reopen): both sets are built, the mode shows one
    var fjRows = function () { var a = fjCardOn(true);   /* goal-only-s1: card rows only with the lab card on */ [].forEach.call(ov.querySelectorAll('.st-fjx'), function (e) { e.classList.toggle('st-fjhide', !a); }); [].forEach.call(ov.querySelectorAll('.st-fjo'), function (e) { e.classList.toggle('st-fjhide', a); }); };
    // Search and the 켜짐/꺼짐 filter hide tiles and rows; a section with nothing left is hidden too.
    var filter = function () {
      if (ov.__sv && ov.__sv.search) { ov.__sv.sync && ov.__sv.sync(); return; }
      var v = (q.value || '').trim().toLowerCase(), any = false;
      [].forEach.call(ov.querySelectorAll('.st-sec:not([hidden])'), function (s) {
        var shown = 0, vt = v.split(/\s+/).filter(Boolean), vn = v.replace(/\s+/g, '');
        var hit = function (x) { x = String(x || '').toLowerCase(); return x.indexOf(v) >= 0 || (vt.length > 1 && vt.every(function (w) { return x.indexOf(w) >= 0; })) || (!!vn && x.replace(/\s+/g, '').indexOf(vn) >= 0); };   // set-short-v1 (Fable): '글씨 크기', '다크 모드', '항상위' find their rows
        [].forEach.call(s.querySelectorAll('[data-sttxt]'), function (it) {
          var tg = it.classList.contains('st-tog'), c = tg && it.querySelector('input');
          var fs0 = it.closest('details.st-fold'), ok = (!v || hit(it.getAttribute('data-sttxt')) || hit(s.querySelector('h3').textContent) || (!!fs0 && hit(fs0.querySelector('summary').textContent))) && (flt === 'all' || (tg && (flt === 'on') === !!c.checked));
          it.classList.toggle('st-hide', !ok); if (ok && !it.closest('[hidden]:not(.sv-body)') && !it.classList.contains('st-fjhide')) shown++;
        });
        var legal = s.querySelector('.ns-legal'); if (legal) legal.classList.toggle('st-hide', !!v || flt !== 'all');
        [].forEach.call(s.querySelectorAll('.st-sub'), function (h) { var g = h.nextElementSibling; h.classList.toggle('st-hide', !!g && !g.querySelector('[data-sttxt]:not(.st-hide)')); });
        [].forEach.call(s.querySelectorAll('.st-note'), function (n) { n.classList.toggle('st-hide', !!v || flt !== 'all'); });
        s.classList.toggle('st-hide', !shown); if (shown) any = true;
        var nv = ov.querySelector('[data-stgo="' + s.getAttribute('data-stsec') + '"]'); if (nv) nv.classList.toggle('dim', !shown);
      });
      [].forEach.call(ov.querySelectorAll('.st-card'), function (c) { c.classList.toggle('st-hide', (!!v || flt !== 'all') && !c.querySelector('[data-sttxt]:not(.st-hide)')); });   // set-tabs-v1: no title-only cards while searching
      ov.querySelector('.st-none').hidden = any;
      ov.classList.toggle('st-filtering', !!v || flt !== 'all');
      [].forEach.call(ov.querySelectorAll('details.st-fold'), function (f) { if (v) { if (f.__was == null) f.__was = f.open; f.open = !!f.querySelector('[data-sttxt]:not(.st-hide)'); } else if (f.__was != null) { f.open = f.__was; f.__was = null; } });
    };
    var spyLock = 0; // QA 12-03: a clicked section stays lit while the smooth scroll runs (the last section otherwise wins at the bottom)
    var spy = function () {
      if (TABS || Date.now() < spyLock) return;
      var top = main.getBoundingClientRect().top + 40, cur = null;
      [].forEach.call(ov.querySelectorAll('.st-sec:not(.st-hide)'), function (s) { if (s.getBoundingClientRect().top <= top || !cur) cur = s; });
      if (main.scrollTop + main.clientHeight >= main.scrollHeight - 4) { var vis = ov.querySelectorAll('.st-sec:not(.st-hide)'); if (vis.length) cur = vis[vis.length - 1]; }
      [].forEach.call(ov.querySelectorAll('[data-stgo]'), function (b) { b.classList.toggle('on', !!cur && b.getAttribute('data-stgo') === cur.getAttribute('data-stsec')); });
    };
    main.addEventListener('scroll', spy, { passive: true });
    q.addEventListener('input', function () { if (ov.__sv && ov.__sv.search) return ov.__sv.search(q.value); filter(); main.scrollTop = 0; spy(); });
    var labSync = function () { var on = labOn(), d = ov.querySelector('.st-dep'); if (d) { d.classList.toggle('st-off', !on); var c = d.querySelector('input'); c.disabled = !on; if (!on) c.checked = false; } };
    // set-tidy-v2 helpers: repaint the 팝업 양 / 소리 rows after any change, open a fold (and keep it open while searching).
    // set-v2 · one preview for the three existing bulk actions. Only the callbacks write.
    // Keep the settings-only mirror aligned with mod-brief.js TEMPO/POPK. Never call setTempo to preview.
    var tempoKeys = 'match ach pack walk window rewind review trophy challenge bigmatch lab paper program'.split(' ');
    var tempoSkip = { fast: 'match ach walk lab paper bigmatch challenge program'.split(' '), normal: ['walk', 'lab'], deep: [] };
    var tempoNames = { fast: '빠른', normal: '보통', deep: '몰입' };
    function noticePlan(kind, value) {
      var tempo = kind === 'tempo', preset = kind === 'preset', changed = [], total = 0, on = 0, off = 0;
      var title = tempo ? tempoNames[value] : preset ? ({ all: '다 보기', mid: '알맞게', quiet: '조용히' })[value] : value === 'on' ? '모두 켜기' : '모두 끄기';
      POP_KINDS.forEach(function (x) {
        var key = x[0];
        if (tempo && tempoKeys.indexOf(key) < 0) return;
        var was = popOn(key), next = tempo ? tempoSkip[value].indexOf(key) < 0 : preset ? popPresetOf(key, value) : value === 'on';
        total++;
        if (was === next) return;
        if (next) on++; else off++;
        changed.push([x[2].replace(/ 팝업$/, ''), was ? '켬' : '끔', next ? '켬' : '끔']);
      });
      if (preset && pmQuiet() !== (value === 'quiet'))
        changed.push(['큰 소식 표시', pmQuiet() ? '한 줄만' : '팝업', value === 'quiet' ? '한 줄만' : '팝업']);
      if (tempo) {
        var old = '';
        try { old = localStorage.getItem('yagobi.tempo') || ''; } catch (er) { }
        if (old !== value) changed.push(['진행 템포', tempoNames[old] || '미선택', title]);
      }
      var note = tempo ? '이적 포스터와 패치 노트는 유지합니다.' : preset ? '큰 소식을 한 줄로 볼지도 함께 정합니다.' : '큰 소식을 보여 주는 방식은 유지합니다.';
      if (tempo && value === 'fast') note += ' 큰 경기 날에는 알림이 잠시 켜질 수 있습니다.';
      return { title: title, note: note, total: total, on: on, off: off, changed: changed };
    }
    function confirmNotices(kind, value, apply) {
      if (ov.querySelector('.ns-diff')) return;
      var box = document.createElement('dialog'), plan;
      box.className = 'ns-diff';
      box.setAttribute('aria-labelledby', 'ns-diff-title');
      box.setAttribute('aria-describedby', 'ns-diff-note');
      box.innerHTML = '<style>'
        + '.ns-ov dialog.ns-diff{padding:0;margin:auto;width:min(500px,92vw);max-height:90vh;overflow:auto;color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:4px;box-shadow:0 15px 70px #0005;font:inherit;font-variant-numeric:tabular-nums}'
        + '.ns-ov .ns-diff::backdrop{background:#0009}.ns-ov .ns-diff>div{padding:16px 20px}'
        + '.ns-ov .ns-diff h3{font-size:18px;line-height:1.4;margin:0 0 6px;padding:0;color:var(--ink)}'
        + '.ns-ov .ns-diff p{font-size:13px;line-height:1.55;margin:4px 0;color:var(--muted)}'
        + '.ns-ov .ns-diff .ns-diff-list{padding:0 20px;background:var(--bg);max-height:42vh;overflow:auto}'
        + '.ns-ov .ns-diff .ns-diff-list>div{display:grid;grid-template-columns:minmax(0,1fr) auto 14px 58px;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line);font-size:13px;text-align:right}'
        + '.ns-ov .ns-diff .ns-diff-list span{text-align:left}.ns-ov .ns-diff .ns-diff-list i{font-style:normal;color:var(--muted)}'
        + '.ns-ov .ns-diff .ns-diff-list b{color:var(--ink)}.ns-ov .ns-diff .ns-diff-actions{display:flex;gap:8px;justify-content:flex-end}'
        + '.ns-ov .ns-diff .ns-diff-actions button{display:block;border-radius:3px;background:var(--soft);color:var(--ink);padding:8px 14px;border:1px solid var(--line);font-size:14px;cursor:pointer}'
        + '.ns-ov .ns-diff .ns-diff-actions button:last-child:not([hidden]){background:var(--acc);color:var(--on-acc,#161616)}'
        + '.ns-ov .ns-diff [hidden]{display:none!important}.ns-ov .ns-diff :focus-visible{outline:2px solid var(--acc);outline-offset:-2px}'
        + '</style><div><h3 id="ns-diff-title"></h3><p id="ns-diff-count" aria-live="polite"></p><p id="ns-diff-note"></p></div>'
        + '<div class="ns-diff-list" role="region" aria-label="바뀌는 값" tabindex="0"></div>'
        + '<div class="ns-diff-actions"><button type="button" autofocus>취소</button><button type="button"></button></div>';
      var buttons = box.querySelectorAll('button'), list = box.querySelector('.ns-diff-list');
      function paintPlan(next, stale) {
        plan = next;
        box.querySelector('h3').textContent = '큰 알림 ' + plan.total + '종  ·  ' + plan.title;
        box.querySelector('#ns-diff-count').textContent = (stale ? '다른 곳에서 설정을 바꿨습니다. 다시 확인하세요. ' : '')
          + (plan.changed.length ? '켜기 ' + plan.on + '종  ·  끄기 ' + plan.off + '종  ·  나머지 ' + (plan.total - plan.on - plan.off) + '종 유지' : '바뀌는 값이 없습니다.');
        box.querySelector('#ns-diff-note').textContent = plan.note + ' 작은 알림은 그대로입니다.';
        list.innerHTML = plan.changed.map(function (r) {
          return '<div><span>' + esc(r[0]) + '</span><i>' + esc(r[1]) + '</i>→<b>' + esc(r[2]) + '</b></div>';
        }).join('');
        list.scrollTop = 0;
        buttons[0].textContent = plan.changed.length ? '취소' : '닫기';
        buttons[1].hidden = !plan.changed.length;
        buttons[1].textContent = plan.changed.length + '개 변경';
      }
      paintPlan(noticePlan(kind, value), false);
      // Keep Escape inside the modal so settings and its search query stay intact.
      box.onkeydown = function (e) { e.stopPropagation(); };
      box.onclick = function (e) { e.stopPropagation(); };
      box.onclose = function () { box.remove(); };
      buttons[0].onclick = function () { box.close(); };
      buttons[1].onclick = function () {
        var now = noticePlan(kind, value);
        if (JSON.stringify(now) !== JSON.stringify(plan)) { paintPlan(now, true); buttons[0].focus(); return; }
        if (!box.open || !ov.isConnected || !plan.changed.length) return;
        box.close();
        apply();
      };
      ov.appendChild(box);
      box.showModal();
    }
    function paintTempoChoice() {
      if (!window.YG || !YG.brief || !YG.brief.tempo) return;
      var now = YG.brief.tempo();
      [].forEach.call(ov.querySelectorAll('[data-sttempo]'), function (b) {
        var selected = b.getAttribute('data-sttempo') === now;
        b.classList.toggle('on', selected);
        b.setAttribute('aria-pressed', String(selected));
        var row = b.closest('.st-opt'), text = row && row.querySelector('small');
        if (text) text.textContent = (now === 'own' ? '직접 고름 · ' : '') + '큰 알림 ' + tempoKeys.length + '종을 함께 바꿉니다. 변경 전 목록을 확인하세요.';
      });
    }
    paintTempoChoice();
    var popPaint = function () { paintTempoChoice(); var pre = popPreset(), r0 = ov.querySelector('.st-popq'); if (!r0) return; var sg = r0.querySelector('.seg'), cu = sg.querySelector('[data-stpop="custom"]');
      if (pre === 'custom' && !cu) sg.insertAdjacentHTML('beforeend', '<button type="button" data-stpop="custom">✏️ 내가 고름</button>');
      [].forEach.call(sg.querySelectorAll('[data-stpop]'), function (b) { b.classList.toggle('on', b.getAttribute('data-stpop') === pre); }); var sm0 = r0.querySelector('small'); if (sm0) sm0.textContent = popPreTxt(pre); };
    var sndPaint = function () {
      var m = sndMode(), row = ov.querySelector('.st-sound'), label = sndLabel();
      if (row) { row.querySelector('small').textContent = label; row.title = label; }
      [].forEach.call(ov.querySelectorAll('[data-stsnd3]'), function (b) { b.classList.toggle('on', b.getAttribute('data-stsnd3') === m); });
      [].forEach.call(ov.querySelectorAll('[data-stsnd]'), function (b) {
        b.classList.toggle('on', (b.getAttribute('data-v') === 'on') === sndChoice(b.getAttribute('data-stsnd')));
        b.closest('.st-opt').classList.toggle('st-dim', m === 'off');
      });
    };
    var openFold = function (id, noScroll) { var f = ov.querySelector('#st-' + id); if (!f || f.tagName !== 'DETAILS') return; f.open = true; if (!noScroll) setTimeout(function () { main.scrollTo({ top: main.scrollTop + f.getBoundingClientRect().top - main.getBoundingClientRect().top - 8, behavior: 'smooth' }); }, 0); };
    labSync(); sndPaint(); counts();
    // mod-continue fills the ▶ 진행 section (its own switches) and calls this to recount.
    ov.__stRefresh = function () { var c0 = ov.querySelector('#st-cont'); if (c0 && c0.querySelector('.st-cont-slot').children.length) { c0.hidden = false; var nb = ov.querySelector('[data-stgo="cont"]'); if (nb) nb.hidden = false; } counts(); filter(); };
    var capaShow = function (j) { var box = ov.querySelector('.ns-capa'); if (!box || !j || !j.mode) return; box.hidden = false; var cf = ov.querySelector('#st-capa'); if (cf) cf.hidden = false; [].forEach.call(box.querySelectorAll('[data-nscapa]'), function (b0) { b0.classList.toggle('on', b0.getAttribute('data-nscapa') === j.mode); }); filter(); };
    fetch('/api/capa', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(capaShow).catch(function () { });
    var igShow = function (j) { var box = ov.querySelector('.ns-ingame'); if (!box || !j || typeof j.on !== 'boolean') return; box.hidden = false; var igc = box.querySelector('[data-nsig]'); if (igc) igc.checked = !!j.on; ov.dataset.sv2Panel = j.on ? 'on' : 'off'; ov.dispatchEvent(new CustomEvent('sv2-panel')); counts(); var k = box.querySelector('.ns-igkey'); if (j.key && !/^off$/i.test(j.key)) state.igKey = j.key; if (k && j.key) k.textContent = /^off$/i.test(j.key) ? '단축키 끔' : j.key; filter(); };
    var perfShow = function (j) {
      var box = ov.querySelector('#st-perf'); if (!box || !j || !j.preset) return; box.hidden = false; var nb = ov.querySelector('[data-stgo="perf"]'); if (nb) nb.hidden = false;
      [].forEach.call(box.querySelectorAll('[data-nsperf]'), function (b0) { b0.classList.toggle('on', b0.getAttribute('data-nsperf') === j.preset); });
      [].forEach.call(box.querySelectorAll('[data-nsperft]'), function (c) { c.checked = j[c.getAttribute('data-nsperft')] !== false; });
      perfBrief(box, j);
      window.__yptOff = j.pitch === false;
      if (window.__v6no2d && j.pitch === true) { window.__yptOff = true; fetch('/api/perf?pitch=0', { method: 'POST' }).catch(function () { }); }   // no2d-v1: '풍부' or an old setting must not turn the 2D reads back on in 6
      counts(); filter();
    };
    var perfSet = function (qs, msg) { fetch('/api/perf?' + qs, { method: 'POST' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { perfShow(j); if (j) toast('⚡', msg, '바로 적용돼요 · 경기 중이면 다음 읽기부터', false); }).catch(function () { }); };
    try { fetch('/api/perf', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(perfShow).catch(function () { }); } catch (e) { }
    try { fetch('/api/ingame').then(function (r) { return r.ok ? r.json() : null; }).then(igShow).catch(function () { }); } catch (e) { }
    // Which AI writes now (shown on the AI 고르기 tile); an edition without AI keeps the plain line.
    try { fetch('/api/ai', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : r.status === 404 ? { edition: false } : null; }).then(function (a) { var s0 = ov.querySelector('.st-ai'); if (a && typeof a.edition === 'boolean') { ov.dataset.sv2Ai = a.edition ? '1' : '0'; if (ov.__sv) ov.__sv.refresh(); } if (!s0 || !a) return; s0.innerHTML = a.edition === false ? '야고비 설치·관리 → 판 바꾸기 → AI판 · 기록과 카드는 유지돼요.' : a.ready === false ? '<b class="st-warn">연결된 AI 없음</b> · 눌러서 골라요' : '현재 연결　<b>' + esc(a.engine || 'AI') + '</b> · ' + esc(a.usingModel || a.model || '모델 확인하기') + '<br>연결 · 모델에서 변경'; }).catch(function () { }); } catch (e) { }
    var set = function (k, on) { try { if (k === 'ach') localStorage.setItem('yagobi.achpop', on ? 'on' : 'off'); else localStorage.setItem('yagobi.pop.' + k, on ? 'on' : 'off'); } catch (e) { } if (k === 'ach') achPopButton(); };
    var close = function () { ov.dispatchEvent(new CustomEvent('sv2-close')); ov.remove(); document.removeEventListener('keydown', onKey); };
    ov.__svClose = close;
    var onKey = function (e) { if (!ov.isConnected || document.querySelector('dialog[open]')) return; if (e.key === 'Escape') { if (ov.__sv && ov.__sv.escape && ov.__sv.escape()) return; if (q.value) { q.value = ''; filter(); return; } close(); } else if ((e.ctrlKey || e.metaKey) && /^f$/i.test(e.key)) { e.preventDefault(); q.focus(); q.select(); } };
    document.addEventListener('keydown', onKey);
    var pnOpt = function () { var el = ov.querySelector('.st-pnopt'); if (el && labOn('pnote')) loadMod('pnote', function () { try { window.YG.mods.pnote.opts(el); } catch (e) { } }); else if (el) el.innerHTML = ''; }; pnOpt();   // pnote-v1
    ov.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-fbot]'); if (!b) return; var on = b.getAttribute('data-fbot') === '1'; try { window.YG.fbot.set(on); } catch (er) { } [].forEach.call(b.parentNode.children, function (x) { x.classList.toggle('on', x === b); }); });   // fb-all-v1
    var ifsFold = ov.querySelector('#st-infmset'); if (ifsFold) ifsFold.addEventListener('toggle', function () { if (ifsFold.open) loadMod('infmset', function () { try { window.YG.mods.infmset.mount(ifsFold.querySelector('.st-infmset'), ov); } catch (er) { } }); });
    loadMod('ovmode', function () { if (ov.isConnected) window.YG.mods.ovmode.mount(ov, ovModeApply);
      try { var om = ov.querySelector('.yg-ovmode'), an = om || ov.querySelector('#st-match .st-olay'); if (an && !ov.querySelector('[data-aarr]')) { var r = document.createElement('label'); r.className = 'st-aarr'; r.setAttribute('data-sttxt', '오버레이 창 자동 정리 겹침 비켜'); r.style.cssText = 'display:flex;align-items:center;gap:8px;margin:6px 0;font-size:13px;cursor:pointer'; r.innerHTML = '<input type="checkbox" data-aarr' + (aaOn() ? ' checked' : '') + '> 오버레이 창 자동 정리 <span style="opacity:.65;font-size:12px">· 창끼리 겹치면 알아서 비켜요</span>'; an.parentNode.insertBefore(r, an.nextSibling); r.querySelector('input').addEventListener('change', function (e) { try { localStorage.setItem('yagobi.autoarr', e.target.checked ? '1' : '0'); } catch (er) { } toast('🪟', e.target.checked ? '오버레이 창 자동 정리를 켰어요' : '오버레이 창 자동 정리를 껐어요', e.target.checked ? '겹치면 알아서 비켜요' : '옮겨 둔 자리 그대로 있어요'); }); } } catch (er) { }   // aa-gate-v2 setting row
    });
    ov.addEventListener('change', function (e) {
      var t = e.target; if (!t.getAttribute) return;
      if (t.getAttribute('data-nslab') === 'scf') { labSet(t.checked, 'scf'); toast('🧑‍💼', t.checked ? 'FM 검색 조건 넣기(베타)를 켰어요' : 'FM 검색 조건 넣기(베타)를 껐어요', t.checked ? '비서 추천 화면에 버튼이 생겨요' : '조건은 안내로만 보여 드려요'); }
      else if (t.getAttribute('data-nslab') === 'repov') { labSet(t.checked, 'repov'); toast('🖥', t.checked ? '리포트를 FM 화면 위에도 띄워요' : '리포트는 야고비 창에만 떠요', ''); }   // yagobi-only-v1
      else if (t.getAttribute('data-nslab') === 'fjcard') { labSet(t.checked, 'fjcard'); try { fjRows(); } catch (er) { } toast('⚽', t.checked ? '골 넣은 선수 카드를 켰어요' : '골 넣은 선수 카드를 껐어요', t.checked ? '다음 골부터 GOAL 뒤에 떠요' : '골 때 가운데 GOAL만 떠요'); }
      else if (t.getAttribute('data-nslab') === 'pnote') { labSet(t.checked, 'pnote'); pnOpt(); toast('📺', t.checked ? '중계 노트를 켰어요' : '중계 노트를 껐어요', ''); }
      else if (t.getAttribute('data-nslab') === 'cont') { labSet(t.checked, 'cont'); toast('▶', t.checked ? '야고비 진행(베타)을 켰어요' : '야고비 진행(베타)을 껐어요', '야고비를 다시 켜면 적용돼요'); }
      else if (t.getAttribute('data-nslab')) { labSet(t.checked); labSync(); toast('🧪', t.checked ? '경기 중 FM 조작(베타)을 켰어요' : '경기 중 FM 조작(베타)을 껐어요', '다음 경기부터 적용돼요'); }
      else if (t.getAttribute('data-nssw')) { winSwSet(t.checked); }
      else if (t.getAttribute('data-stovt')) { var ok0 = t.getAttribute('data-stovt'); if (ok0 === 'gslive' || ok0 === 'gstrip') {
          ovckSet(ok0, t.checked);
          ['gslive','gstrip'].forEach(function (k) { var box = ov.querySelector('[data-stovt="' + k + '"]'); if (box) box.checked = ovckIs(k); });
        } else if (ok0 === 'on') ovckSet(ok0, t.checked); else ovSet(ok0, t.checked);
        if (ok0 === 'strip') t.closest('.st-tog').querySelector('b').textContent = '경기 숫자 줄 ' + (t.checked ? '켜짐' : '꺼짐');
         try { if (ok0 !== 'on' && ok0 !== 'gslive' && ok0 !== 'gstrip') overlayHostTick(state.data); } catch (er) { } }
      else if (t.getAttribute('data-stpin')) pinSet(t.checked);
      else if (t.getAttribute('data-nstac')) tacSet(t.getAttribute('data-nstac'), t.checked ? 1 : 0);
      else if (t.getAttribute('data-stpast')) { var pon = t.checked; linkPost('past', [], function (j) { if (!j.ok) { t.checked = !pon; toast('📼', '바꾸지 못했어요', '세이브를 불러온 뒤 다시 해 주세요.', false); return; } if (state.data) state.data.pastOff = !pon; toast('📼', pon ? '연결 이전 기록을 불러와요' : '연결 이전 기록을 껐어요', pon ? 'FM이 쉴 때 조금씩 읽어요.' : '더 읽지 않고 📼 기록도 숨겨요. 다시 켜면 읽은 데서 이어가요.', false); }, undefined, { on: pon }); }
      else if (t.getAttribute('data-stlkoffer')) { try { localStorage.setItem('yagobi.linkoffer', t.checked ? '1' : '0'); } catch (er) { } try { linkCard(state.data, $('banner')); } catch (er) { } }
      else if (t.getAttribute('data-lightguard')) { try { localStorage.setItem('yagobi.lightguard', t.checked ? '1' : '0'); state.lightDirty = true; lightSync(); } catch (er) { t.checked = lightAllowed(); } }
      else if (t.getAttribute('data-nsperft')) { var pk = t.getAttribute('data-nsperft'); perfSet(pk + '=' + (t.checked ? 1 : 0), ({ live: '경기 중 Live 전체', pitch: '2D 피치', stats: '실시간 평점 · 선수 기록', table: '실시간 순위표 · 다른 경기' })[pk] + (t.checked ? '를 켰어요' : '를 껐어요')); }
      else if (t.getAttribute('data-nsfm')) fmPrefSet(t.getAttribute('data-nsfm'), t.checked);
      else if (t.getAttribute('data-nsauto')) { autoUpdSet(t.checked); try { var hr = document.querySelector('[data-nshot]'); if (hr && hr.closest('label')) hr.closest('label').hidden = !t.checked; } catch (e) { } }
      else if (t.getAttribute('data-nshot')) hotUpdSet(t.checked);
      else if (t.getAttribute('data-nsig')) { var igOn = t.checked; fetch('/api/ingame?on=' + (igOn ? 1 : 0), { method: 'POST' }).then(function (r) { return r.json(); }).then(function (j) { igShow(j); toast('🎮', j.on ? '게임 안 결산 창을 켰어요' : '게임 안 결산 창을 껐어요', j.on ? (j.key || 'Ctrl+F6') + '로 게임 안에서 열 수 있어요.' : '이제 야고비에서만 보여요.', false); }).catch(function () { t.checked = !igOn; }); }
      else if (t.getAttribute('data-nsart')) { try { localStorage.setItem('yagobi.art', t.checked ? 'on' : 'off'); } catch (er) { } try { if (window.YG && YG.art) YG.art.redo(); else if (window.YG && YG.clubTintRedo) YG.clubTintRedo(); } catch (er) { } }   // mg-art-v1
      else if (t.getAttribute('data-nsclub')) { try { localStorage.setItem('yagobi.clubtint', t.checked ? 'on' : 'off'); } catch (er) { } try { if (window.YG && YG.clubTintRedo) YG.clubTintRedo(); } catch (er) { } }   // club-tint-v1
      else if (t.getAttribute('data-nskey')) { var k = t.getAttribute('data-nskey'); set(k, t.checked); if (k === 'sgrow' || k === 'gmfirst') { try { render(false, false); } catch (er) { } } popPaint(); }
      counts(); if (flt !== 'all') filter();
    });
    ov.onclick = function (e) {
      var mq = e.target.closest('[data-quiet-match]');
      if (mq) { loadMod('matchquiet', function () { window.YG.mods.matchquiet?.open(ov); }); return; }
      if (e.target === ov || e.target.closest('.tw-x')) return close();
      var go = e.target.closest('[data-stgo]');
      if (go && TABS) { if (q.value) { q.value = ''; filter(); } tabGo(go.getAttribute('data-stgo')); return; }   // set-tabs-v1: a tab shows that room only
      if (go) { if (go.getAttribute('data-stgo') === 'lab') openFold('labf', true); var s0 = ov.querySelector('#st-' + go.getAttribute('data-stgo')); if (s0 && !s0.classList.contains('st-hide')) { spyLock = Date.now() + 900; main.scrollTo({ top: s0.offsetTop - main.offsetTop - 4, behavior: 'smooth' }); } [].forEach.call(ov.querySelectorAll('[data-stgo]'), function (b) { b.classList.toggle('on', b === go); }); return; }
      var fl = e.target.closest('[data-stflt]');
      if (fl) { flt = fl.getAttribute('data-stflt'); [].forEach.call(ov.querySelectorAll('[data-stflt]'), function (b) { b.classList.toggle('on', b === fl); }); filter(); main.scrollTop = 0; spy(); return; }
      var pp = e.target.closest('[data-stpop]');   // set-tidy-v2: 팝업 양
      if (pp) { var pre = pp.getAttribute('data-stpop'); if (pre === 'custom') { openFold('pops'); return; }
        return confirmNotices('preset', pre, function () {
          POP_KINDS.forEach(function (x) { set(x[0], popPresetOf(x[0], pre)); }); try { localStorage.setItem('yagobi.pmquiet', pre === 'quiet' ? 'quiet' : 'smart'); } catch (er) { }
          [].forEach.call(ov.querySelectorAll('#st-pops [data-nskey]'), function (c) { c.checked = popOn(c.getAttribute('data-nskey')); }); [].forEach.call(ov.querySelectorAll('[data-stpm="pmquiet"]'), function (b) { b.classList.toggle('on', b.getAttribute('data-v') === (pre === 'quiet' ? 'quiet' : 'smart')); }); try { pmBoxSync(); } catch (er) { }
          popPaint(); counts(); toast('🔔', '팝업 양: ' + ({ all: '다 보기', mid: '알맞게', quiet: '조용히' })[pre], '하나씩 바꾸려면 ' + (v6On() ? '경기 뒤 알림 · 소리' : '🔔 알림 · 소리') + ' › 큰 팝업 하나씩 고르기', false);
        });
      }
      var s3 = e.target.closest('[data-stsnd3]');
      if (s3) { var sm = s3.getAttribute('data-stsnd3'); sndSet(sm); sndPaint(); if (sm !== 'off') { try { playTone('up'); } catch (er) { } } return; }
      var s1 = e.target.closest('[data-stsnd]');
      if (s1) { sndSetKind(s1.getAttribute('data-stsnd'), s1.getAttribute('data-v') === 'on'); sndPaint(); return; }
      var pmo = e.target.closest('[data-stpm]');   // pm-sum-v1
      if (pmo) { try { localStorage.setItem('yagobi.' + pmo.getAttribute('data-stpm'), pmo.getAttribute('data-v')); } catch (er) { } if (pmo.getAttribute('data-stpm') === 'fjmode') fjRows(); [].forEach.call(ov.querySelectorAll('[data-stpm="' + pmo.getAttribute('data-stpm') + '"]'), function (b) { b.classList.toggle('on', b === pmo); }); pmBoxSync(); popPaint(); return; }
      if (e.target.closest('[data-stwhen]')) {
        q.value = ''; flt = 'all'; filter(); if (TABS) tabGo('match');
        var when = ov.querySelector('[data-stov="when"].on') || ov.querySelector('[data-stov="when"]');
        if (when) { when.focus({ preventScroll: true }); when.scrollIntoView({ block: 'nearest' }); }
        return;
      }
      var so = e.target.closest('[data-stov]');
      if (so) { var key = so.getAttribute('data-stov'), raw = so.getAttribute('data-v'); ovSet(key, key === 'hold' || key === 'op' || key === 'gop' ? +raw : raw); if (key === 'when' && ov.querySelector('[data-stwhen]')) ov.querySelector('[data-stwhen]').textContent = ovWhenText(raw); if (key === 'gop') ovSet('gopU', 1); [].forEach.call(ov.querySelectorAll('[data-stov="' + key + '"]'), function (b) { b.classList.toggle('on', b === so); }); try { overlayHostTick(state.data); } catch (er) { } return; }
      if (e.target.closest('[data-stwelcome]')) {
        var intro = ov.querySelector('[data-y5l-link="guide"]');
        if (document.body.classList.contains('yg5') && intro) return intro.click();
        try { localStorage.setItem('yagobi.welcome', 'show'); } catch (er) { } close(); try { state.userChose = true; showView('now'); window.scrollTo(0, 0); if (window.YG && YG.mods.brief && YG.mods.brief.paint) YG.mods.brief.paint(); } catch (er) { } return; }   // welcome-v1
      if (e.target.closest('[data-streset]')) { ovResetPlaces(); toast('↺', '처음 위치로 되돌렸어요', '팬 채팅은 오른쪽 아래, 비서 자막과 골 연출은 원래 자리예요 · 경기 중이면 바로 옮겨져요', false); return; }   // grip-v1
      var olu = e.target.closest('[data-ovlayundo]'); if (olu) { ovLayUndo(); var oly = olu.closest('.st-olay'); if (oly) oly.outerHTML = ovLayHtml(); try { overlayHostTick(state.data); } catch (er) { } return; }   // Fable R-7
      var olb = e.target.closest('[data-ovlay]'); if (olb) { ovLaySet(olb.getAttribute('data-ovlay')); var oly2 = olb.closest('.st-olay'); if (oly2) { oly2.outerHTML = ovLayHtml(); [].forEach.call(document.querySelectorAll('.st-gsx-info small'), function (o) { o.remove(); }); try { overlayHostTick(state.data); } catch (er) { } return; } [].forEach.call(document.querySelectorAll('[data-ovlay]'), function (o) { o.classList.toggle('on', o === olb); }); [].forEach.call(document.querySelectorAll('.st-gsx-info small'), function (o) { o.remove(); }); try { overlayHostTick(state.data); } catch (er) { } return; }   // ov-lay-v1
      if (e.target.closest('[data-stmove]')) { if (ovMoveAll()) { close(); toast('✥', '위치 조정', 'FM 화면 위 점선 상자를 하나씩 끌어서 옮기고 모두 완료를 누르세요 · 단축키를 다시 눌러도 저장돼요', false); return; } if (!hostMessage('overlay:move:' + ovPlaceMsg(ovCfg()))) { toast('✥', '야고비 프로그램에서만 돼요', '브라우저로 연 화면에서는 경기 화면 위 패널을 옮길 수 없어요.', false); return; } close(); toast('✥', '위치 조정 견본을 띄웠어요', 'FM 화면 위 점선 상자를 끌어서 옮기고 완료를 누르세요.', false); return; }
      var tv = e.target.closest('[data-nstacv]');
      if (tv) { tacSet(tv.getAttribute('data-nstacv'), +tv.getAttribute('data-v')); [].forEach.call(ov.querySelectorAll('[data-nstacv="' + tv.getAttribute('data-nstacv') + '"]'), function (b) { b.classList.toggle('on', b === tv); }); return; }
      if (e.target.closest('[data-shall]')) { close(); return window.YG.shop.open('wallet-switch'); }
      if (e.target.closest('[data-stkeys]')) { close(); return openKeysHelp(); }
      if (e.target.closest('[data-nshelp]')) { close(); return openHelp(); }
      if (e.target.closest('[data-stbackup]')) { close(); return openBackup(); }
      if (e.target.closest('[data-stface]')) { close(); return openFacePack(); }   // face-dir-v1
      if (e.target.closest('[data-aisetup]')) { close(); return; } // the page-wide [data-aisetup] listener opens AI 고르기
      var wy = e.target.closest('[data-nsway]');
      if (wy) {
        try { var cw = JSON.parse(localStorage.getItem('yagobi.pitch') || '{}') || {}; cw.way = wy.getAttribute('data-nsway'); localStorage.setItem('yagobi.pitch', JSON.stringify(cw)); if (window.YG && window.YG.winWay) window.YG.winWay(cw.way); } catch (er) { }
        [].forEach.call(ov.querySelectorAll('[data-nsway]'), function (b0) { b0.classList.toggle('on', b0 === wy); });
        return;
      }
      var th = e.target.closest('[data-nstheme]'), zm = e.target.closest('[data-nszoom]');
      if (th || zm) {
        try { if (th) localStorage.setItem('yagobi.theme', th.getAttribute('data-nstheme')); else localStorage.setItem('yagobi.zoom', zm.getAttribute('data-nszoom')); } catch (er) { }
        applyLook();
        [].forEach.call(ov.querySelectorAll(th ? '[data-nstheme]' : '[data-nszoom]'), function (b0) { b0.classList.toggle('on', b0 === (th || zm)); });
        try { render(false, false); } catch (er) { }
        return;
      }
      var yp = e.target.closest('[data-nsys]');
      if (yp) { if (!ysHostOk()) { toast('🧮', '야고비 프로그램 창에서만 바꿀 수 있어요'); return; } var yv = yp.getAttribute('data-nsys'); [].forEach.call(ov.querySelectorAll('[data-nsys]'), function (b0) { b0.classList.toggle('on', b0 === yp); }); try { window.chrome.webview.postMessage('ystat:set:' + yv); } catch (er) { } var yst = ov.querySelector('.ns-ysst'); if (yst) yst.textContent = '⏳ 확인하는 중…'; return; }
      var ym = e.target.closest('[data-nsysm]');
      if (ym) { try { localStorage.setItem('yagobi.ysmode', ym.getAttribute('data-nsysm')); } catch (er) { } ysModeApply(); [].forEach.call(ov.querySelectorAll('[data-nsysm]'), function (b0) { b0.classList.toggle('on', b0 === ym); }); toast('🧮', ysMode() ? '평점을 하나로 보여줘요 (Yagobi Stat 모드)' : '야고비 점수와 1점 넘게 다르면 평점 옆에 ▲▼를 붙여요'); try { render(false, false); } catch (er) { } return; }
      var lk = e.target.closest('[data-stlk]');
      if (e.target.closest('[data-stlkun]') && !confirmUnlink()) return;
      if (lk) { var lm = lk.getAttribute('data-stlk'); linkSetMode(lm, function (ok) { if (!ok) return; [].forEach.call(ov.querySelectorAll('[data-stlk]'), function (b0) { b0.classList.toggle('on', b0 === lk); }); if (state.data.careerLink) state.data.careerLink.mode = lm; }); return; }
      if (e.target.closest('[data-stlkun]')) { linkPost('unlink', [], function (j) { toast('🔗', j.ok ? '연결을 해제했어요' : '해제하지 못했어요', j.ok ? '이 세이브는 다음 갱신부터 자기 이름의 기록을 써요.' : '잠시 뒤 다시 눌러 주세요.', false); }); return; }
      var pf = e.target.closest('[data-nsperf]');
      if (pf) { var pv = pf.getAttribute('data-nsperf'); perfSet('preset=' + pv, '경기 중 읽는 양: ' + ({ light: '가벼움', normal: '보통', rich: '풍부' })[pv]); return; }
      var cp = e.target.closest('[data-nscapa]');
      if (cp) { var mo = cp.getAttribute('data-nscapa'); fetch('/api/capa?mode=' + mo, { method: 'POST' }).then(function (r) { return r.json(); }).then(function (j) { capaShow(j); toast('🔍', j.mode === 'off' ? 'CA/PA를 껐어요' : j.mode === 'ca' ? 'CA를 보여줘요' : 'CA·PA를 보여줘요', j.mode === 'off' ? '숨겨진 능력은 다시 읽지 않아요.' : '다음 갱신(몇 초)부터 선수단 표 · 이적시장 목록에 나와요.', false); }).catch(function () { }); return; }
      var ig = e.target.closest('[data-nsingame]');
      if (ig) { var v = ig.getAttribute('data-nsingame'); fetch('/api/ingame?on=' + v, { method: 'POST' }).then(function (r) { return r.json(); }).then(function (j) { igShow(j); toast('🎮', j.on ? '게임 안 결산 창을 켰어요' : '게임 안 결산 창을 껐어요', j.on ? (j.key || 'Ctrl+F6') + '로 게임 안에서 열 수 있어요.' : '이제 야고비에서만 보여요.', false); }).catch(function () { }); return; }
      var pfx = e.target.closest('[data-nspackfx]');
      if (pfx) { try { localStorage.setItem('yagobi.packfx', pfx.getAttribute('data-nspackfx')); } catch (er) { } [].forEach.call(ov.querySelectorAll('[data-nspackfx]'), function (b0) { b0.classList.toggle('on', b0 === pfx); }); return; }
      var tq = e.target.closest('[data-sttempo]');   // pol-home-v2
      if (tq) {
        return confirmNotices('tempo', tq.getAttribute('data-sttempo'), function () {
          try { YG.brief.setTempo(tq.getAttribute('data-sttempo')); } catch (er) { } [].forEach.call(ov.querySelectorAll('[data-sttempo]'), function (b0) { b0.classList.toggle('on', b0 === tq); });
          [].forEach.call(ov.querySelectorAll('#st-pops [data-nskey]'), function (c) { c.checked = popOn(c.getAttribute('data-nskey')); }); try { popPaint(); counts(); } catch (er) { }
        });
      }
      var ts = e.target.closest('[data-nstsec]');
      if (ts) { try { localStorage.setItem('yagobi.toastsec', ts.getAttribute('data-nstsec')); } catch (er) { } [].forEach.call(ov.querySelectorAll('[data-nstsec]'), function (b0) { b0.classList.toggle('on', b0 === ts); }); return; }
      var fb = e.target.closest('[data-nsfont]'), fs = e.target.closest('[data-nsfontset]');
      if (fb || fs) {
        var val = fb ? fb.getAttribute('data-nsfont') : '', msg = ov.querySelector('.ns-fmsg');
        if (fs) { var nm0 = fontClean(ov.querySelector('.ns-fcustom input').value); if (!nm0) { fontHas.ask = ''; if (msg) msg.textContent = '글꼴 이름을 적어 주세요.'; return; } if (!fontHas(nm0) && fontHas.ask !== nm0) { fontHas.ask = nm0; if (msg) msg.textContent = '“' + nm0 + '” 글꼴이 아직 안 보여요. 글꼴 파일을 오른쪽 클릭 → \'모든 사용자용으로 설치\' 하고 야고비를 껐다 켜 주세요 · 이름은 Windows 설정 › 글꼴에 나오는 이름 그대로 · 그래도 쓰려면 적용을 한 번 더'; return; } fontHas.ask = ''; val = 'custom:' + nm0; if (msg) msg.textContent = '적용했어요.'; }   // font-find-v1 (FM코리아 12-11): new fonts show only after a restart; never a dead end
        else { fontHas.ask = ''; if (msg) msg.textContent = ''; }
        try { localStorage.setItem('yagobi.font', val); } catch (er) { }
        applyLook();
        [].forEach.call(ov.querySelectorAll('[data-nsfont]'), function (b0) { b0.classList.toggle('on', b0.getAttribute('data-nsfont') === val); });
        try { render(false, false); } catch (er) { }
        return;
      }
      if (e.target.closest('[data-nswn]')) { close(); return openWhatsNew(); }
      if (e.target.closest('[data-nsrpt]')) { close(); return openDiag(); }
      if (e.target.closest('[data-nsdiag]')) { close(); return openSwitchDiag(); }
      if (e.target.closest('[data-nsdel]')) { close(); return openUninstall(); }
      if (e.target.closest('[data-addon-alerts]')) {
        const active = () => state.data && state.data.club && !state.noClub && window.YG.careerKey(state.data,'addon.alerts');
        const key = active();
        if (!key) return toast('⚽','구단 확인 필요','세이브를 불러온 뒤 다시 열어 주세요.',false);
        loadMod('addonbuilder', function () {
          if (!ov.isConnected || key !== active()) return;
          const ui = window.YG.mods.addonbuilder;
          if (ui) ui.open({key, club:state.data.club, current:() => key === active(), apply:window.__addonRules,
            caption:() => !!ovCfg().cap, toast:() => hooks.toastOn ? hooks.toastOn('game') : popOn('toast'),
            coachCfg:hooks.coachCfg, coLevel:hooks.coLevel});
        }, function () { toast('⚠','조건 알림을 열지 못했어요','잠시 후 다시 시도해 주세요.',false); });
        return;
      }
      if (e.target.closest('[data-addon-layout]')) { close(); return window.__addonEdit(); }
      if (e.target.closest('[data-nscoach]')) { close(); return openCoachSettings(); }
      var a = e.target.closest('[data-nsall]'); if (!a) return;
      var on = a.getAttribute('data-nsall') === 'on';
        return confirmNotices('all', on ? 'on' : 'off', function () {
          [].forEach.call(ov.querySelectorAll('#st-pops [data-nskey]'), function (c) { c.checked = on; set(c.getAttribute('data-nskey'), on); });
          popPaint(); counts(); filter();
        });
    };
    try { if (ov.querySelector('#uiskPick')) loadMod('uiskin', function () { var m = window.YG.mods.uiskin; if (m && m.pick) m.pick(ov.querySelector('#uiskPick')); }); } catch (e) { }   // ui-skin-v1
    function originalRoute() {
    if (typeof goSec === 'string' && /^[a-z]+$/.test(goSec)) {
      goSec = ({ player: 'feat', tools: 'feat', cont: 'fm', lab: 'labf' })[goSec] || goSec;   // set-tidy-v2: old section names → where they live now
      var g0 = ov.querySelector('#st-' + goSec); if (g0 && g0.tagName === 'DETAILS') g0.open = true;
      if (g0 && TABS) { var gs = g0.closest('.st-sec'); if (gs) tabGo(gs.getAttribute('data-stsec')); }   // set-tabs-v1
      if (g0) setTimeout(function () { main.scrollTop += g0.getBoundingClientRect().top - main.getBoundingClientRect().top - 4; spy(); }, 0);
    }
    fjRows();
    if (typeof findQ === 'string' && findQ) { q.value = findQ; filter(); main.scrollTop = 0; if (!ov.querySelector('.st-none').hidden) { q.value = ''; filter(); } }   // a row hidden here (e.g. off for this PC) → just its room   // set-find-v1: the finder (Ctrl+K) opens settings already searched for that row
    }
    if (TABS) {
      fjRows();
      loadMod('setv2', function () {
        Promise.resolve().then(function () {
          if (ov.isConnected) window.YG.mods.setv2.mount(ov,
            Object.assign({}, hooks, { counts, filter, popPaint, sndPaint, fjRows }), requested, findQ);
        }).catch(function () { if (ov.isConnected && !ov.__sv) originalRoute(); });
      }, originalRoute);
    } else originalRoute();
    setTimeout(function () { try { if (ov.isConnected) setIdxSave(ov); } catch (e) { } }, 1500);   // after the late rows (화면 모양, 색약, FM 기다림) are in
    setTimeout(function () { try { if (ov.isConnected && (!ov.__sv || !ov.contains(document.activeElement))) q.focus({ preventScroll: true }); } catch (e) { } }, 50);
  }
  // set-find-v1 (PC check 6.0.13: Ctrl+K '방송 패널' found the shop item, '원래처럼' nothing): every settings row (title · room · search words incl. choices)
  //   is remembered when settings opens, so the finder lists the row itself; mod-find has a built-in copy for before the first open.
  function setIdxSave(ov) {
    var out = [], hid = [];
    [].forEach.call(ov.querySelectorAll('.st-sec [data-sttxt]'), function (it) {
      var b = it.querySelector('b'), sec = it.closest('.st-sec'); if (!b || !sec) return;
      var t = (it.getAttribute('data-stfull') || b.textContent).replace(/🧪\s*실험$/, '').trim(); if (!t) return;
      if (ov.__sv && ov.__sv.basic() && it.closest('[data-sv-owner=ai]')) return;
      if (it.closest('[hidden]:not(.sv-body)') || it.classList.contains('st-fjhide')) { hid.push(t + '|' + sec.getAttribute('data-stsec')); return; }   // not shown on this PC → the finder leaves it out
      out.push([t, sec.getAttribute('data-stsec'), it.getAttribute('data-sttxt').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 260)]);
    });
    if (out.length < 20) return;
    var js = JSON.stringify({ rows: out, hid: hid }); try { if (localStorage.getItem('yagobi.setidx') !== js) localStorage.setItem('yagobi.setidx', js); } catch (e) { }
  }

  function ovLayHtml() {   // ov-lay-v1: 설정 › 경기 중 › 화면 배치 (three little screens)
    var L = ovLay(), b = function (v, t, s2, boxes) { return '<button type="button" class="st-olb' + (L === v ? ' on' : '') + '" data-ovlay="' + v + '"><span class="st-olm">' + boxes + '</span><b>' + t + '</b><small>' + s2 + '</small></button>'; },
      bx = function (c, x, y, w, h) { return '<i class="' + c + '" style="left:' + x + '%;top:' + y + '%;width:' + w + '%;height:' + h + '%"></i>'; },
      fm = bx('fm', 1, 2, 18, 7) + bx('fm', 3, 86, 94, 12), cht = bx('ch', 74, 44, 24, 36), pp = bx('pp', 2, 56, 20, 24), crd = bx('cd', 2, 12, 34, 22);
    return '<div class="st-olay" data-sttxt="화면 배치 자리 위치 정보창 득점 카드 채팅 비서 선수 기록 판 옮기기"><div class="st-olh"><b>🧩 화면 배치</b><small>골 때 GOAL은 가운데 · 채팅 + 📌비서의 기본 자리는 오른쪽 아래예요</small></div><div class="st-olp">'
      + b('a', 'A 정보 위 가운데', '정보창은 위 가운데 · 선수 기록 판은 왼쪽 아래 (기본)', fm + cht + pp + bx('in', 38, 2, 24, 12))
      + b('c', 'C 아래 두 칸', '정보를 선수 기록 판 위에 · 평소엔 아래 두 칸만', fm + cht + pp + bx('in', 2, 40, 20, 15))
      + b('b', 'B 왼쪽 위 한 자리', '정보창과 득점 카드가 같은 자리 · 골 때 카드로 바뀌어요', fm + cht + pp + bx('in', 2, 12, 24, 12))
      + '</div><div class="st-olf"><button type="button" class="ghost sm" data-stmove="1">✥ 직접 옮기기</button>' + (localStorage.getItem('yagobi.ovlayundo') ? '<button type="button" class="ghost sm" data-ovlayundo="1">↩ 옮겼던 자리로 되돌리기</button>' : '') + '<small>' + (ovLayOwn() ? '직접 옮긴 채팅 자리는 배치를 바꿔도 유지돼요 · 자리 지도에서 처음 자리로' : '경기를 멈추고 누르면 모든 창 견본이 떠요 · 끌어 놓고 모두 완료 · 배치를 다시 누르면 처음 자리로') + '</small></div></div>'; }   /* Fable R-3: an old hand-moved spot wins over the picked layout, so say so */

  function openSwitchDiag() { // v5.21: was a second openDiag(), which replaced the 🐞 버그·제안 보내기 window (GitHub #94)
    var old = document.querySelector('.dg-ov'); if (old) old.remove();
    var ov = el('<div class="tw-ov ns-ov dg-ov"><div class="tw-box ns-box dg-box"><style>.dg-ov>.dg-box{height:auto!important;min-height:0!important;max-height:calc(100vh - 40px)!important;align-self:center}.dg-ov .dg-box .cb-kicker{color:var(--ink)!important}.dg-ov .dg-box :is(.cb-kicker,.ns-tip,small,code){font-size:13px!important}.dg-ov .dg-box .dg-kpis b{color:var(--ink)!important}</style><button type="button" class="tw-x" aria-label="닫기">✕</button><span class="cb-kicker">🩺 문제 진단</span><h2>FM ↔ 야고비 창 전환</h2><div class="dg-body"><p class="ns-tip">확인하는 중…</p></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); window.yDiag = null; };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.onclick = function (e) { if (e.target === ov || e.target.closest('.tw-x')) close(); };
    var body = ov.querySelector('.dg-body'), got = false;
    window.yDiag = function (j) {
      got = true; if (!j) return;
      var row = function (ic, t, sub) { return '<div class="ns-row dg-row"><span class="ns-ic">' + ic + '</span><span><b>' + t + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span></div>'; };
      var tot = (j.ok || 0) + (j.fail || 0), h = '';
      h += '<div class="dg-kpis"><div><b>' + (j.rate == null ? '–' : j.rate + '%') + '</b><small>전환 성공률</small></div><div><b>' + (j.ok || 0) + '</b><small>성공' + (j.retried ? ' (다시 시도 ' + j.retried + ')' : '') + '</small></div><div class="' + (j.fail ? 'bad' : '') + '"><b>' + (j.fail || 0) + '</b><small>실패</small></div><div class="' + (j.fm ? '' : 'bad') + '"><b>' + (j.fm ? '✓' : '✕') + '</b><small>FM 창 찾음</small></div></div>';
      if (!tot) h += '<p class="ns-tip">이번에 야고비를 켠 뒤로 아직 경기 장면 전환이 없었어요. 경기를 한 번 본 뒤 다시 열면 성공률이 나와요.</p>';
      var seen = j.seen || [];
      h += '<h3>포커스를 가져간 프로그램 <small class="ns-fh">이번 실행 동안</small></h3>';
      h += seen.length ? seen.map(function (x) { return row('⚠️', esc(x.label || x.name) + ' <small class="dg-n">' + esc(x.name) + ' · ' + esc(SW_KIND[x.kind] || x.kind || '') + ' · ' + x.n + '번</small>', esc(x.tip || '경기 중에는 이 프로그램을 끄거나 최소화해 두면 돼요. 야고비는 자동으로 FM을 다시 앞으로 가져와요.')); }).join('') : row('✅', '없어요', '전환을 막은 프로그램이 없었어요.');
      var run = j.running || [];
      h += '<h3>지금 켜져 있는 오버레이 프로그램 <small class="ns-fh">문제가 없으면 그대로 둬도 돼요</small></h3>';
      h += run.length ? run.map(function (x) { return row('🧩', esc(x.label) + ' <small class="dg-n">' + esc(x.name) + '</small>', esc(x.tip)); }).join('') : row('✅', '없어요', '알려진 게임 오버레이 프로그램이 안 보여요.');
      h += '<p class="ns-tip">문제를 알려 줄 때는 이 파일을 같이 보내 주세요: <code>' + esc(j.log || 'Yagobi.log') + '</code></p>';
      body.innerHTML = h;
    };
    if (!hostMessage('diag:get')) { body.innerHTML = '<p class="ns-tip">야고비 프로그램(Yagobi.exe)에서 열었을 때만 진단할 수 있어요.</p>'; return; }
    setTimeout(function () { if (!got && body.isConnected) body.innerHTML = '<p class="ns-tip">이 기능은 다음 야고비 업데이트부터 돼요.</p>'; }, 2000);
  }

  return { openNotiSettings, openSwitchDiag };
  };
})();
