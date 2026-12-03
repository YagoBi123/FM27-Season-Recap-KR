# 야고비 무게 점검 (자동)

야고비를 가볍게 유지하는 건 늘 1순위다. **메이저 패치, 또는 한 번에 많이 넣은 묶음은 내기 전에 이 점검을 통과해야 한다.**
새 버전이 이전 공개 버전보다 무거우면 내지 않는다. 내려면 jacob의 OK가 있어야 한다.

점검은 두 부분으로 나뉜다.

| | 어디서 | 무엇을 | 명령 |
|---|---|---|---|
| A. 헤드리스 | 클라우드 / GitHub Actions (FM 없음) | CPU · 메모리 · 렉(긴 작업, 끊긴 프레임) · 화면 이동 멈춤(메뉴별) · 메모리 누수 · JS 에러 · 파일 크기 | `bash dev/perf/gate.sh` |
| B. PC | jacob PC + FM (PC 담당 스레드 "내 PC 설치·FM 점검"만) | FM fps · 야고비 ms/frame · Yagobi.exe와 WebView2의 CPU · 메모리 · 창 멈춤 | `dev/perf/pc/` (아래) |

## A. 헤드리스: 한 줄 명령

```bash
bash dev/perf/gate.sh                  # 마지막 공개 버전(release-notes/latest.txt)과 지금 작업 트리를 비교. 2회 반복, 약 25분
bash dev/perf/gate.sh --quick          # 2회, 화면당 12초. 약 14분 (작은 묶음, 중간 확인용)
bash dev/perf/gate.sh v5.21.8 HEAD     # 아무 두 git ref
```

- 결과는 `report.md`(통과/실패 표)와 `result.json`. 실패하면 exit 1을 낸다. 경로는 마지막 줄에 나온다.
- GitHub Actions의 "무게 점검"이 같은 걸 돌린다. 제목에 `메이저` 또는 `🚀`가 있는 PR, `perf-gate` 라벨이 붙은 PR, 수동 실행이 대상이다. 표는 실행 요약(Summary)에 뜨고, 원본 JSON은 아티팩트 `perf-gate`에 있다.

무엇을 하나:
1. 두 버전의 `ai/SeasonRecapAI/live`를 꺼내 각각 연습 서버(`mock/srv.py`, FM 대신 1초마다 경기 데이터)에 띄운다.
2. **실사용 크기 저장소**를 만든다(`mkseed.js`). 이전 버전으로 경기를 하나 실제로 치러 리포트를 남기고, 그걸 60경기로 늘린다. 다른 세이브의 기록도 jacob PC의 저장 공간 점검(약 6.7 MB, 454 키)과 비슷한 크기로 채운다. 새 버전은 업데이트 직후처럼 옛 데이터를 읽고 옮겨야 한다.
3. 버전마다(`measure.js`):
   - **시작**: 업데이트 후 첫 실행 1번, 그 뒤 재시작 5번. 첫 화면까지 걸린 시간, 처음 3초 동안 일한 시간, 메모리, 화면 요소 수.
   - **경기 중**: 대시보드 · 경기 화면 · FM 위 오버레이 · 미니 창을 각각 30초 동안 잰다. CPU, 스크립트, 스타일 계산, 50 ms 넘는 작업(렉), 50 ms 넘게 끊긴 프레임, 메모리.
   - **대기 중**: 경기 없는 날의 대시보드와 오버레이 CPU.
   - **화면 이동**: 메뉴의 모든 화면을 3바퀴 돈다. 화면마다 멈춤 시간(3번 중 가운데 값과 첫 이동), 전체 렉 합계, 3바퀴 뒤 메모리 증가(누수).
   - **에러**: 페이지 에러, console.error, 앱이 `/api/log`로 보낸 오류 줄.
4. `compare.py`가 두 버전을 비교해 표를 만든다. 반복 측정의 흔들림보다 큰 차이만 실패로 친다.

### 판정 규칙 (요약, 정확한 값은 `compare.py` 맨 위 `RULES`)
- 새 버전이 **비율 한도와 절대 한도를 둘 다 넘게** 나쁘고, 그 차이가 반복 측정 흔들림의 2배보다 클 때만 ❌.
  - 경기 중 CPU: +10% 그리고 +2%p. 스타일/스크립트: +20% 그리고 +5 ms/s. 렉 합: +30% 그리고 +150 ms. 메모리: +20% 그리고 +3 MB.
  - 시작: +15% 그리고 +100 ms. 대기 CPU: +15% 그리고 +1.5%p.
  - 화면 이동: 화면별 +30% 그리고 +50 ms. 전체 합 +20% 그리고 +100 ms.
- 버전과 상관없는 절대 한도: 화면 이동 멈춤 300 ms 초과, 3바퀴 뒤 메모리 +2 MB 초과(누수), **이전 버전에 없던 새 에러 1개라도**.
- ⚠️(실패 아님): 업데이트 후 첫 실행이 크게 느려짐, 화면 요소 수 증가, 파일 크기 +10% 초과.
- 헤드리스 Chromium은 소프트웨어 렌더링이라 CPU 절대값이 PC보다 높다. **두 버전의 차이만 본다.**

### 실패하면
1. `report.md`의 "실패 이유"에서 항목을 본다. 원본 숫자는 `<버전>.r1.json`에 있다.
2. 흔한 원인(지난 기록): `body:has()` · `html:has()` CSS(모든 DOM 변경마다 스타일 재계산), 화면마다 큰 저장소를 다시 JSON.parse하기, 멈추지 않는 애니메이션, 숨은 화면까지 그리기. `/mnt/project-files/yagobi/perf/v522-bench.md` 참고.
3. 반복이 1회뿐이면 흔들림을 못 재서 헛실패가 난다(그래서 --quick도 2회). 고친 뒤 `--quick`으로 확인하고, 내기 전에 기본(2회)으로 한 번 더 돌린다.

## B. PC 점검 (FM fps)

**메이저마다, 그리고 경기 중 기능을 넣은 묶음마다 필수다(헤드리스만으로는 FM 프레임을 못 잰다).** **PC는 PC 담당 스레드만 만진다. 한 번에 한 스레드만 FM을 몬다.** 그 스레드에 이 절차를 넘긴다.

준비: 같은 테스트 세이브(찰턴 · 버밍엄 중 하나. Bradford는 금지), 같은 경기, 같은 경기 속도, 3D, 같은 화면 배치. 이전 버전과 새 버전을 같은 조건으로 한 번씩 잰다. 이전 버전 값이 이미 있으면(`baseline/pc-*.json`) 새 버전만 잰다.

1. 새 버전을 설치한다. 경기 직전 날까지 진행해 둔다. 저장하지 않고 다시 불러올 수 있게 해 둔다.
2. **대기**: FM 받은편지함 화면에서 5분 둔다. 그동안 `powershell -ExecutionPolicy Bypass -File dev\perf\pc\sample.ps1 -Label <버전> -Phase idle -Minutes 5`.
3. **경기**: 경기를 시작하고, 시작하자마자 `sample.ps1 -Label <버전> -Phase match -Minutes 12`. 경기 중에는 야고비 대시보드 → 경기 화면 → 몇몇 메뉴를 오간다(화면 이동 멈춤도 로그에 남는다).
4. 끝나면 세 파일을 클라우드로 가져온다.
   - `BepInEx\SeasonRecap-logs\events.log`: 매분 "Yagobi frame cost" 줄(fps, 야고비 ms/frame)
   - `%LOCALAPPDATA%\Yagobi\Yagobi.log`: `[상태]` 메모리와 `[멈춤]` 창 멈춤
   - `%LOCALAPPDATA%\Yagobi\perfgate\samples-<버전>.csv`
5. 요약과 비교:
   ```bash
   python3 dev/perf/pc/pc_report.py sum --label v5.22 --events events.log --ylog Yagobi.log --samples samples-v5.22.csv --from 03:40 > pc-v5.22.json
   python3 dev/perf/pc/pc_report.py cmp dev/perf/baseline/pc-v5.21.8.json pc-v5.22.json --md pc-report.md
   ```
   `--from/--to`(HH:MM)는 이번 측정 시간만 자를 때 쓴다. 기본값은 events.log의 마지막 게임 실행 전체다.
6. 통과하면 새 버전 json을 `dev/perf/baseline/pc-<버전>.json`으로 커밋한다. 다음 비교의 기준이 된다.

PC 판정(정확한 값은 `pc_report.py`의 `RULES`):
- 경기 중 야고비 ms/frame: +30% 그리고 +0.03 ms면 ❌. 절대 한도 0.25 ms.
- 경기 중 FM fps 평균: −5% 그리고 −4 fps면 ❌. 장면에 따라 ±5씩 흔들린다.
- Yagobi.exe 메모리 +15% 그리고 +8 MB, WebView2 메모리 +15% 그리고 +40 MB, WebView2 CPU +20% 그리고 +1.5%p.
- 야고비 창 멈춤(`[멈춤]`)이 1번이라도 있으면 ❌.
- FM 자체가 힘들어지는지(jacob 2026-12-04 "FM이랑 야고비 둘 다 쾌적하게"): 경기 중 FM fps 최저 −8% 그리고 −8, FM CPU +10% 그리고 +3%p, FM 메모리 +10% 그리고 +300 MB, 야고비가 FM 한 프레임을 잡은 최대 시간 2배 그리고 +25 ms면 ❌. 절대 한도 100 ms.

기준값 v5.21.8 (2026-12-04, 찰턴): 경기 중 FM 114 fps, 야고비 0.073 ms/frame, Yagobi.exe 35 MB. 파일은 `baseline/pc-v5.21.8.json`.

## 파일
- `gate.sh`: 한 줄 명령(A 전체)
- `mock/srv.py`: 연습 서버. `ctl.json`으로 경기 중 / 대기 / 경기 끝 모드를 바꾼다.
- `mkseed.js`: 실사용 크기 저장소
- `measure.js`: 한 버전 측정 → JSON
- `compare.py`: 두 버전 비교 → report.md, 통과/실패
- `pc/sample.ps1`: PC 프로세스 CPU · 메모리 기록(읽기만 함)
- `pc/pc_report.py`: PC 로그 요약 · 비교
- `baseline/`: PC 기준값
- `bench.py`: 예전 벤치(참고용)
