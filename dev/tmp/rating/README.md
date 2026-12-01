# 야고비 평점 2 (v5.17, 2026-12-01)

app.js `MR_GRP / MR_W / MR_PEN / MR_FMW / mrMins / mrStat / mrRaw / MR_FAIR0 / mrFair / mrScore`.

- 데이터: 사용자 PC Yagobi WebView2 localStorage의 `yagobi.matches.*`(경기 기록실) → 9경기, 양 팀, 포지션 있는 선수 198명.
  읽는 법: `~/AppData/Local/Yagobi/WebView2/EBWebView/Default/Local Storage/leveldb`를 가져와 `ccl_chromium_reader`(pip, GitHub cclgroupltd)로 연다. 값 첫 바이트 0 = UTF-16LE.
  `load.py`는 `/tmp/claude-0/matches.json`(키 → 저장값)을 읽는다.
- 가중치: 4묶음(GK/수비/미드/공격). 공개 평점 모델식 사전값에서 시작해 FM 평점에 릿지(사전값 쪽으로 λ=30) → `fit.py`. 경기 하나씩 빼고 맞춘 교차 검증 상관 0.89(기록만), 예전 공식 0.76.
- 드문 일(실수·카드)은 데이터가 적어 사전값(`MR_PEN`).
- 섞기: 기록 점수 70% + FM 30% (`MR_FMW`, 예전 45%).
- 공정성: 포지션 평균이 같아지도록 `mrFair()`가 이 커리어 경기 기록실(양 팀 전원)에서 포지션별 평균을 배워 빼 준다. 처음 값 `MR_FAIR0`(반 무게), 표본이 적으면 n/(n+30)로 줄이고 최대 ±0.35.
- 출전 시간: 게임의 `x.MatchTime`은 교체된 분. 포지션 번호가 있으면 나간 분(선발), 없으면 들어온 분(교체 투입). 무실점·실점·승패는 뛴 비율만큼.
- 확인: `node compare.js [learn]`(전/후), `node sanity.js`(극단 상황), `dev/tmp/rc/mrsim.js`(카드 40/30/30 유지).
- 데이터가 더 쌓이면: PC localStorage를 다시 가져와 `fit.py`로 다시 맞추고 `prior.js`로 `MR_FAIR0`를 새로 계산.
