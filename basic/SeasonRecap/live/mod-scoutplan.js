// Scouting display code only. The entry point still owns the shared player model.
(function (Y) {
  'use strict';
  if (!Y || Y.mods.scoutplan) return;
  const {DK_KO,esc,urgList,urgCount} = Y;
    // v5.16.7: an empty shortlist is not an error: one clear guide instead of a pitch full of "후보 없음".
  function scEmptyHtml(d,slots) {
      var need = urgList(slots);
      return '<div class="card sc-empty"><div class="sce-ico">🔭</div><h2>아직 후보가 없어요</h2><p>영입 명단이 없어도 괜찮아요. 게임의 <b>선수 검색</b> 결과나 <b>스카우트 보고</b>만 있어도 야고비가 자리별로 줄 세워 드려요.</p>'
        + '<ol class="sce-steps"><li><b>1</b><span>FM <em>선수 검색</em>에서 포지션·나이·몸값으로 걸러 두거나, 선수를 <em>쇼트리스트에 추가</em>해요</span></li><li><b>2</b><span>야고비가 바로 읽어서 <em>자리별 추천 순위</em>를 만들어요</span></li><li><b>3</b><span>스카우트 리포트가 쌓일수록 <em>점수가 정확</em>해져요</span></li></ol>'
        + (need.length ? '<div class="sce-need"><small>먼저 찾아볼 자리 · 스쿼드 진단 기준 · ' + urgCount(need) + '</small><div>' + need.map(function (s) { return '<span class="' + esc(s.lv) + '">' + esc(DK_KO[s.k] || s.k) + '</span>'; }).join('') + '</div></div>' : '')
        + '<p class="sce-note">야고비는 게임의 명단을 읽기만 하고 바꾸지 않아요.</p></div>';
    }

  Y.mods.scoutplan = {pages:{empty:scEmptyHtml}};
})(window.YG);
