# 세이브 창고 (park-v1) 테스트

연습 서버: `python3 dev/perf/mock/srv.py <port> ai/SeasonRecapAI/live <run dir>` (ctl.json의 `career`로 FM이 다른 세이브를 불러온 것처럼 바꿀 수 있음)

- `node park_test.js <port> <run>`: 세이브 3개(약 9.6MB 분량) 이사 → 다른 세이브 불러오기 → 되돌리기 → 백업 파일 내보내기/나누기. PASS 11개.
- `node auto_test.js <port> <run> idle|live`: 시작 95초 뒤 자동 이사(idle), 경기 중엔 안 함(live).
- `node season_test.js <port> <run>`: 지금 세이브의 2시즌 넘은 기록이 창고로, 옛 시즌 세이브를 불러오면 되돌아옴, 세이브별 백업에 포함. PASS 6개.
- `node unpark_test.js <port> <run> <live dir>`: live 폴더에 mod-unpark.js(내용에 unpark)를 두면 창고가 전부 책상으로 돌아오고 이사가 꺼짐 (PC 테스트 키트·롤백용). PASS 4개.
- `node backup_test.js <port> <run>`: 💾 백업 창 숫자에 창고 포함, 백업 파일에 창고 세이브가 그대로 들어감(중복 없음). PASS 3개.
- `node boot_cmp.js <port> <run>`: 같은 빌드에서 이사 전/후 시작 시간·메모리, 세이브 바꾸기 시간.
