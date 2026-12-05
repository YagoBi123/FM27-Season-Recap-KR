# 세이브 창고 (park-v1) 테스트

연습 서버: `python3 dev/perf/mock/srv.py <port> ai/SeasonRecapAI/live <run dir>` (ctl.json의 `career`로 FM이 다른 세이브를 불러온 것처럼 바꿀 수 있음)

- `node park_test.js <port> <run>`: 세이브 3개(약 9.6MB 분량) 이사 → 다른 세이브 불러오기 → 되돌리기 → 백업 파일 내보내기/나누기. PASS 11개.
- `node auto_test.js <port> <run> idle|live`: 시작 95초 뒤 자동 이사(idle), 경기 중엔 안 함(live).
- `node boot_cmp.js <port> <run>`: 같은 빌드에서 이사 전/후 시작 시간·메모리, 세이브 바꾸기 시간.
