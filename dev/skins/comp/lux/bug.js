//#s 프리미어리그: 두 구단 색 판이 번개로 꺾여 보라 가운데로 들어가요. 큰 숫자와 표시가 막대 밖으로 나오고 시계는 아래 주머니에
  BG.s = function () {
    var l = function (x) { return 'M0 0H' + x + 'l40 69h-28l84 81H0z'; }, r = function (x) { return 'M1480 150H' + (1480 - x) + 'l-40-69h28l-84-81H1480z'; };
    return '<svg class="bk" viewBox="0 0 1480 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="cxv"><stop offset=".28" stop-color="#8a35f0"/><stop offset=".5" stop-color="#37003c"/><stop offset=".72" stop-color="#8a35f0"/></linearGradient></defs><path fill="url(#cxv)" d="M0 0h1480v150H0z"/><path fill="#fff" d="' + l(434) + r(434) + '"/><path fill="var(--ca)" d="' + l(422) + '"/><path fill="var(--cb)" d="' + r(422) + '"/></svg>';
  };
