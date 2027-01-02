# 경우의 수 점검 (cases)

jacob 2026-12-05: "이적쪽만하지말고 모든 경우의수 다 체크해서 확인해". 가짜 FM(`dev/perf/mock/srv.py`)으로
야고비를 여러 상황에 넣어 보고, 기록·정산·카드·팝업·오류가 맞는지 자동으로 본다. FM·PC 없이 돈다.

```bash
node dev/checks/cases/cases.js                      # 이 작업 트리의 live, 3개씩 동시에 (약 10분)
node dev/checks/cases/cases.js /path/to/live        # 다른 빌드 (예: 묶음 후보)
node dev/checks/cases/cases.js --only 경기          # 분야나 이름 일부만
bash dev/perf/gate.sh                               # 무게 게이트 끝에 자동으로 같이 돈다 (--nocases로 뺌)
```

결과: `<out>/report.md` (✅ 통과 · ❌ 실패 · ⏳ 알려진 문제와 고칠 버전 · ℹ️ 정답이 정해지지 않은 동작은 기록만), `result.json`.
❌가 하나라도 있으면 exit 1. ⏳는 실패로 치지 않는다 (고쳐지면 ✅로 바뀐다).

## 파일
- `lib.js` — 가짜 FM 조종(`h.ctl`), 경기 한 판(`h.playMatch({res:[우리,상대], away, comp, rpatch, mpatch, patch})`),
  재시작(`h.restart`), 모든 메뉴 열기(`h.sweep`), 전체 화면 팝업 세기(`h.overlays`), 저장소 읽기(`h.reports/shop/cards/lsj`).
- `fam-*.js` — 분야별 경우. 점검표(경우·예상·PC 필요 여부)는 프로젝트 파일 `yagobi/idle-qa/case-matrix/`에 같은 ID로.
- 가짜 FM이 새로 받는 ctl 값 (`srv.py`): `ev` (골 순서 → 최종 점수), `away`, `comp`, `patch` (데이터에 덮어쓰기, `'__del__'`=지우기),
  `mpatch` (경기 중 데이터), `rpatch` (최근 결과 줄: 승부차기 `penWin`/`penLoss` 등), `lpatch` (지난 경기).

## 새 경우 넣기
`fam-<분야>.js`에 `{ fam, name, async run(h) { … h.ok(id, 제목, 조건, 메모) } }` 하나 추가. 이미 고칠 예정인 문제는
`h.known(id, 제목, 조건, 메모, '6.0.1 cons-cid-v1')`. 가짜 FM이 못 만드는 상황은 점검표에 **PC**로 적고 테스트 플레이 쓰레드로.

## 12-14 추가
- fam-econ.js: Y코인 상점 22개 (사기·두 번 눌러도 한 번·돈 모자람·환불·새로고침·창 두 개·세이브별 지갑·상점 탭 전부).
- fam-rooms.js: 방 6개 × 모든 탭 (+ 탭 안 버튼 누르기). 게이트에선 빠른 2개만, 전부는 `CASES_ROOMS=1` (약 25분).
