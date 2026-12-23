// Expanded details remain off the startup path. Actions and confirmation stay in the host.
(function(Y) {
  'use strict';
  function panel(L,cands,linkCard,linkNm,linkModes,linkModeName,LK_INFO) {
    const esc=Y.esc, picking=linkCard.picking;
    let html='';
    if (picking && linkCard.confirm && cands.length) {
      // jacob (12-03 "처음 합치고나 불러오기전에 확실히"): a summary of exactly what joins, and how to undo it, before anything moves.
      var sel = picking === '*' ? cands : cands.filter(function (c) { return c.name === picking; }), m = linkCard.confirm, n = 0;
      sel.forEach(function (c) { n += c.n || 0; });
      var yes = function (t) { return '<li class="ok">✓ ' + t + '</li>'; }, no = function (t) { return '<li class="no">✕ ' + t + '</li>'; };
      html = '<b>🔗 이렇게 합쳐요 · 확인해 주세요' + LK_INFO + '</b><span>' + esc(linkModeName(m).replace(/^\S+ /, '')) + ' 방식이에요.</span>'
        + '<div class="lk-sum"><div><h5>가져오는 세이브</h5><ul>' + sel.map(function (c) { return '<li><b>' + esc(linkNm(c.name)) + '</b> · ' + esc(c.first === c.last ? c.first || '' : (c.first || '') + ' ~ ' + (c.last || '')) + ' · ' + (c.n || 0) + '시즌</li>'; }).join('')
        + '<li class="to">→ 지금 세이브 <b>' + esc(linkNm(L.save)) + '</b>와 한 커리어로 (모두 ' + n + '시즌)</li></ul></div>'
        + '<div><h5>이렇게 보여요</h5><ul>' + yes('시즌 결산 메뉴 · 연대기 · 레전드 · 이적 기록')
        + (m === 'records' ? no('트로피 룸: 이 세이브에서 새로 시작') : yes('트로피 룸 (예전 우승 트로피)'))
        + (m === 'achievements' ? yes('업적 (달성 표시만)') : no('업적: 이 세이브에서 새로 시작'))
        + no('Y코인: 예전 기록으로는 생기지 않아요') + '</ul></div>'
        + '<div><h5>안전 · 되돌리기</h5><ul><li>예전 기록은 <b>복사</b>만 해요. 지금 세이브의 기록은 덮어쓰거나 지우지 않아요.</li><li>Y코인 지갑 · 산 아이템 · 팬클럽은 그대로예요.</li>'
        + '<li>되돌리기: <b>⚙ 설정 › 📼 지난 기록 › 연결 해제</b>. 보여 줄 범위도 거기서 언제든 바꿔요.</li></ul></div></div>'
        + '<div class="lk-row"><button type="button" class="lk-2" data-lk="back">뒤로</button><button type="button" data-lkgo="1">확인하고 합치기</button></div>';
    } else if (picking && cands.length) {
      var who = picking === '*' ? cands.map(function (c) { return linkNm(c.name); }).join(', ') : linkNm(picking);
      html = '<b>🔗 예전 세이브를 어디까지 이어 볼까요?' + LK_INFO + '</b><span>' + esc(who) + '의 기록을 지금 세이브와 함께 봐요. 나중에 설정에서 바꿀 수 있고, 어느 쪽이든 Y코인은 생기지 않아요.</span>'
        + linkModes('data-lkmode', '') + '<div class="lk-row"><button type="button" class="lk-2" data-lk="back">취소</button></div>';
    } else if (cands.length) {
      html = '<button type="button" data-lk="hide">닫기</button><b>🔗 같은 커리어의 다른 세이브가 있어요' + LK_INFO + '</b><span>시작일과 클럽이 같은 결산 기록이에요. 연결하면 시즌 결산 · 연대기 · 레전드가 한 커리어로 합쳐져요. '
        + '어디까지 이어 볼지는 다음에 골라요. Y코인 · 팬클럽은 지금 세이브 그대로예요.</span><div class="lk-list">'
        + cands.map(function (c) {
          return '<div class="lk-row"><span class="lk-nm">' + esc(linkNm(c.name)) + '</span><span class="lk-meta">' + esc(c.clubs || '') + ' · '
            + esc(c.first === c.last ? c.first || '' : (c.first || '') + ' ~ ' + (c.last || '')) + ' · 시즌 ' + (c.n || 0) + '개</span>'
            + '<button type="button" data-lk="pick" data-nm="' + esc(c.name) + '">연결</button>'
            + '<button type="button" class="lk-2" data-lk="decline" data-nm="' + esc(c.name) + '">다른 커리어</button>'
            + '<button type="button" class="lk-2" data-lk="later" data-nm="' + esc(c.name) + '">나중에</button></div>';
        }).join('') + (cands.length >= 2 ? '<div class="lk-row"><button type="button" data-lk="pick" data-nm="*">' + cands.length + '개 모두 연결</button></div>' : '') + '</div>';
    }
    return html;
  }
  Y.mods.linkoffer={panel};
})(window.YG);
