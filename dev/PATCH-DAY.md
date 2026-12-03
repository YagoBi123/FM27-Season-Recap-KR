# FM 패치 당일 체크리스트 (Claude용)

FM27 업데이트(첫 대상: 27.2.0, 2026-12 둘째 주 예정)가 나오면 이 순서대로 한다. 사용자는 실시간으로 못 볼 수 있다: 막히는 곳만 물어보고 나머지는 진행.

## 0. 감지 (자동)
- `.github/workflows/fm-watch.yml`: 30분마다 Steam 공개 빌드 번호(appid **4530370**) · Steam 뉴스 · SI 사이트 → `fm-watch` 브랜치 `fm-watch/state.json`, `changes.log`.
- 읽기: `gh api "repos/YagoBi123/FM27-Season-Recap-KR/contents/fm-watch/changes.log?ref=fm-watch" --jq .content | base64 -d`
- 기준(2026-12-02): FM 27.1.1, Steam 빌드 26797085, GameAssembly.dll 59,904,472 bytes (2026-11-25), Unity 6000.3.18f1, BepInEx be.785(사용자 PC)/be.793(설치 파일), simatch.fmf `6FC7B8A8…C745`.
- 패치 노트(Steam 뉴스 `text`)에서 볼 것: 경기 엔진, 팀 토크, 교체/전술 화면, 진행(Continue) 흐름, 받은편지함, 하이라이트/2D, Unity 버전, "modding"/"BepInEx".

## 1. 사용자 PC (한 번에 한 스레드만 FM을 몬다 — 지금은 "레전드관·코치 대화·떠난 선수 근황 만들기")
1. Steam이 업데이트를 받았는지: `device_list_dir` 로 `GameAssembly.dll` 크기·날짜가 위 기준과 다른지.
2. FM을 메인 메뉴 → 테스트 세이브(찰턴/버밍엄)까지 켠다 → BepInEx가 interop을 다시 만든다(1~3분). **켜지지 않거나 바로 꺼지면**: Unity 버전이 바뀌어 BepInEx가 안 맞는 경우 → 2a.
   - 2a. `LogOutput.log` 첫 줄들 확인. BepInEx be.793/최신 bleeding-edge로 교체가 필요한지 판단(설치 파일의 `$LoaderUri`도 같이 올림).
3. 세이브를 불러오고 10초 → 모드가 `BepInEx\SeasonReview\compat-report.txt` 를 쓴다(FAIL/NOTE/꺼짐 줄).
4. `tools/patchday-check.ps1 -NoPause -Source <ai\SeasonRecapAI>` (RC 세션 "검은 박스 없는 야고비 PC에 설치"에서) → `%LOCALAPPDATA%\Yagobi\patchday\*.txt`.

## 2. 클라우드에서 컴파일 검사 (가장 확실)
1. PC의 `BepInEx\core` 4개 + `BepInEx\interop` 15개(SeasonReview.csproj 의 GameReference 목록)를 `device_stage_files` → `/home/claude/gamedir/Football Manager 27/BepInEx/`.
2. `dotnet build ai/SeasonRecapAI/src/SeasonReview -c Release -p:GameDir=...` 와 `basic/SeasonRecap/...` — **main과 개발 라인(e9b7e0/27yqjk 계열) 둘 다**.
3. 컴파일 오류 = 사용자 PC에서 설치·업데이트가 실패하는 원인(릴리스 zip은 소스를 사용자 PC에서 컴파일한다). 이게 1순위 핫픽스.

## 3. 기능별 확인 (compat-report + 실제 게임)
| 기능 키 | 무엇 | 확인 방법 |
|---|---|---|
| read | 시즌·선수 읽기 | 야고비 화면이 채워지는지, 로그 `Season Review update failed` 없음 |
| match | 경기 중 1초 읽기 | 경기 1개: 점수·시간·이벤트(골=1, 경고=38 …) |
| pitch2d | 2D 경기 | 경기 중 2D가 움직이는지 |
| highlight | 하이라이트 타이밍(창 전환) | 3D 장면 때 FM 앞으로 |
| subs | 야고비 교체 | 테스트 세이브에서 교체 1번 (EventFmxSwapPlayers 필드 id 929121399 등 — 필드 id가 바뀌면 Verify 단계가 "확인 안 됨") |
| tweaks | 경기 중 전술 지시 | 지시 1번 → FM 전술 화면에서 확인 |
| training | 훈련 집중 | 1명 바꾸고 FM 화면 확인 |
| continue | 진행/경기 날까지 | ContinueManagerModule · ContinueFlowState 이름 · 받은편지함 정지 규칙 |
| teamtalk | 팀 토크 보내기 | (개발 중) TeamTalkEvent/OnTeamTalkCommentSelected 이름 |
| ystat | Yagobi Stat | 아래 4 |

- 모드는 FM 빌드가 바뀐 첫 실행에서 목록을 검사하고, **쓰기 기능은 하나라도 실패하면 끈다.** 읽기 기능은 타입이 사라졌을 때만 끈다. 같은 빌드에서는 끄지 않고 기록만 한다(목록이 맞는지 확인용).
- 게임 이벤트 번호는 `Compat.Event("이름")` 으로 실행 중인 게임에서 이름으로 찾는다. 새 쓰기 기능도 반드시 이걸 쓰고 `Compat.Need(기능, "T"/"M"/"E"/"B", 이름)` 으로 필요한 이름을 등록한다.

## 4. Yagobi Stat (비공개, jacob만 사용)
- Steam이 `shared\data\simatch.fmf` 를 새 원본으로 덮는다 → 야고비 상단 알림 "Yagobi Stat이 꺼졌어요", 해설은 FM 기본 공식으로 자동 전환.
- 새 원본 해시가 `6FC7B8A8…` 그대로면: jacob이 FM 끄고 "Yagobi Stat 켜기 - 후함.bat" 다시 실행.
- 다르면(엔진 조정으로 평점 파일이 바뀜): 새 simatch.fmf 를 stage → `/mnt/project-files/yagobi/yagobi-stat/builder/build_ystat.py <새 원본> <출력> --ps1 <yagobistat.ps1>` → 계수 이름이 바뀌었으면 빌더가 멈춘다(사람이 볼 것). 새 pkg + Compat.cs 의 `YStat.Known` 과 `patchday-check.ps1` 해시 표 갱신.

## 5. 고치고 내보내기
- 고칠 것: 컴파일 오류 → 이름 바뀐 곳(리플렉션 이름은 Compat 목록·SeasonSpec 바인딩 이름), FAIL 줄.
- 공개 정책: 버그 수정은 바로 공개(Latest). 공개 라인 v5.17.x 와 main(v5.18.x 프리릴리스) 둘 다 확인.
- 설치: "검은 박스 없는 야고비 PC에 설치" 스레드. 설치 후 야고비 상단 띠가 "✅ 모두 확인"인지.
- 유저 공지 초안: `/mnt/project-files/yagobi/patchday/notice-27.2.0.md` (jacob OK 후에만 게시).

## Steam 자동 업데이트
- 끄지 않는다(사용자 PC 설정은 건드리지 않음). 권장 여부는 스레드에서 jacob에게만 안내.
