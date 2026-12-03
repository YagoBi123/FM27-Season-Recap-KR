# Yagobi / FM27 시즌 결산 KR — 작업 인수인계 (Claude용)

새 대화(프로젝트)에서 이 저장소를 붙인 뒤 **이 파일을 먼저 읽고** `bash dev/setup.sh`를 실행하면 이전 작업 환경이 그대로 만들어진다.

## 사용자와의 약속 (항상 지킬 것)
- 항상 한국어. 사용자는 비개발자, 모바일로 자주 봄 → 결론 먼저, 짧게, 목록으로.
- 직접 해야 하는 일은 단계별로 자세히.
- 품질 기준 "팔 수 있는 수준". **숨겨진 능력치(hidden)는 절대 읽지 않는다.**
- 빌드마다 오류·버그·크래시·한글·UI 비율·글씨 잘림 점검, 바뀐 화면은 스크린샷으로 보낸다.
- 검증한 것과 못 한 것을 정직하게: 화면은 연습용 데이터로만 검사. 모드 C# DLL과 PowerShell은 여기서 컴파일·실행 불가(사용자 PC에서 install.ps1이 컴파일). Yagobi.exe C#은 GitHub Actions가 컴파일.
- 새 아이디어는 시안(이미지) 먼저 → 번호로 고르게. 사용자가 원하는 것: **몰입감, 한눈에 보이는 정보, 정신없지 않은 화면, 이미지가 들어간 정보, 빈 공간 없음, 기록·스탯 중시.** 목록이 길어지면 높이는 고정하고 "더보기".
- GitHub Desktop은 쓰지 않는다. 큰 업데이트는 "🚀 대규모 업데이트"로 표시.

## 공개 정책
- 내가 올리는 것은 전부 **Pre-release("나만 쓰기")**. 사용자가 직접 Latest로 바꿔야 모든 사용자에게 퍼진다(업데이터가 `/releases/latest`를 읽음). 공개할 만하면 "공개 추천"이라고 말한다.
- 올릴 때마다 릴리스 링크 + "특히 확인할 것"(꼭 확인 / 한 번 눌러 보기 / 안 봐도 되는 것).
- 패치 노트 팝업과 릴리스 설명은 **마지막 공개 버전 이후 바뀐 것만**. 현재 공개 Latest = v5.10.2.

## 올리는 방법
1. `bash dev/sync-back.sh` (작업 트리 → 저장소)
1-1. (2026-12-03부터, 출시 전 필수) **해상도 · 배율 점검**: `bash dev/setup.sh` → `python3 dev/checks/screens.py` (약 8분). 9개 조합(1366×768 · 1600×900 · 1920×1080 100/125/150% · 150% 기본 창 · 2560×1440 100/150% · 3840×2160)에서 모든 화면 · 안쪽 탭 · 시즌 결산 · 팝업을 열어 가로 스크롤 · 화면 밖 넘침 · 글자/내용 잘림 · 겹침 · 말줄임으로 거의 안 보이는 글자 · 화면 밖 팝업을 찾는다. `합계: 0`이어야 낸다. 결과 `/tmp/screens/report.md`, 화면별 프로필 비교 그림 `/tmp/screens/sheets/`. 밝은 테마는 `--theme light`, 글자 크기는 `--zoom 120`, 빠르게는 `--quick`. 일부러 잘라 둔 장식은 screens.py의 `IGNORE`에 이유와 함께 넣는다.
1-3. (2026-12-04부터, 메이저 · 큰 묶음마다 필수, jacob "가볍게는 항상") **무게 점검**: `bash dev/perf/gate.sh` (약 25분, 마지막 공개 버전과 비교) → `✅ 통과`여야 낸다. CPU · 메모리 · 렉 · 화면 이동 멈춤 · 누수 · 새 JS 에러를 본다. FM fps · 야고비 ms/frame은 PC 담당 스레드가 `dev/perf/pc/` 절차로 잰다. 더 무거우면 jacob OK 없이는 내지 않는다. 방법 · 규칙: `dev/perf/README.md`.
1-2. (2026-12-04부터, 메이저마다 필수, jacob) **전체 화면 정리**: 모든 화면을 연습 데이터로 찍어(`/tmp/rc/views.py 1600`) ① 박스 크기 · 빈 공간 ② 중요한 박스를 위로 ③ 관련 있는 박스끼리 묶기 ④ 비슷한 것이 많으면 섹션/접는 폴더(업적 · 카드 도감의 `details.ya-sec` 방식) ⑤ 글씨 대비(`python3 dev/checks/contrast.py dark,light 4.0`, 반투명 대신 색으로) ⑥ 깨짐 · 뭉개짐(`screens.py` 전체 9종) ⑦ 가로 · 세로 비율과 가시성(`python3 dev/checks/ratio.py 1600`, 1366 · 1920도): 글씨 11px 미만, 한 줄 110자 넘는 긴 줄, 너무 긴 카드(세로 1600px 넘음), 너무 납작하거나 좁고 긴 박스는 고친다. 넓은 화면에서는 2~3단, 좁은 화면에서는 위아래로 바뀌는지(가로 ↔ 세로 배치) 1100 · 1366 · 1600 · 1920에서 직접 본다. 경기장 위 선수 라벨 · 미니 카드 · 히트맵 칸은 예외로 둔다. 를 본다. 전후 그림을 남기고, 화면 길이 · 화면 전환 시간을 이전 버전과 비교해 무거워지지 않았는지 확인한다. 1차 예: PR #130.
2. (2026-12-03부터) 패치 노트는 손으로 쓰지 않는다: 고친 PR마다 `python3 tools/notes.py add ...` → 낼 때 `python3 tools/notes.py cut X` 가 `release-notes/vX.md` · title · 앱 데이터 · 버전 번호를 만든다 (`release-notes/README.md`). 예전 방식: `release-notes/vX.md`, `release-notes/vX.title.txt` 작성 (X = `ai/SeasonRecapAI/src/SeasonReview/SeasonReview.csproj`의 Version). 기본판은 4.x.y로 같이 올린다(csproj, 시작하기.txt, README.md 모두).
3. 커밋 후 `git -c push.negotiate=true push origin main` → `.github/workflows/release.yml`이 zip 2개 + Setup exe를 만들어 Pre-release 생성(약 4~5분).
4. `gh api repos/YagoBi123/FM27-Season-Recap-KR/releases?per_page=1`로 자산 3개 확인, `/releases/latest`가 그대로인지 확인.
- API로 릴리스 직접 만들기·태그 푸시는 이 세션 종류에서 막혀 있었다.

## 구조
- `ai/`(AI판 5.x) · `basic/`(기본판 4.x). `live/app.js · app.css · index.html`은 두 트리에서 **완전히 같아야** 한다.
- 모드: BepInEx IL2CPP C#(net6). Yagobi.exe: .NET Framework 4.8 WinForms + WebView2. 대시보드: `live/app.js`(ES5 IIFE, 약 1.5MB).
- **app.css는 직접 고치지 않는다.** `/tmp/app.css.pre57` + 테마 + `/tmp/post57.css` → `python3 /tmp/theme.py`. 새 CSS는 post57.css 끝에 추가.
- app.js를 고칠 때는 파이썬으로 **정확한 문자열이 1번만 나오는지 assert** 후 교체. 큰 교체 뒤에는 파일 크기·함수 수(`grep -c "^  function \|^    function "`)를 확인(한 번 3천 줄을 날린 사고가 있었다).
- 고친 뒤: `node --check`, 두 트리와 `/home/claude/work/livetest`에 복사.

## 검사
- 연습용 서버: `/home/claude/work/livetest/server.py 27027`(자주 죽음 → curl로 확인 후 다시 띄움). 기준 데이터 `/tmp/live_keep.json`.
- 해상도 · 배율: `python3 dev/checks/screens.py` (위 "올리는 방법 1-1"). 좁은 칸 대응은 미디어 쿼리보다 컨테이너 쿼리(`container-type: inline-size`)를 쓴다. 스카우팅 카드는 이미 `sccard` 컨테이너라 이름을 새로 붙이면 덮어써지니 그 이름을 쓴다.
- `/tmp/runall.sh` → `/tmp/runall.txt` (`v52t`는 원래 시간 초과 — 무시. 나머지는 `ERR []` · `fails []` · `problems: 0`).
- `python3 /home/claude/work/checks/deep_audit.py <폭> <dark|light>` (무시: `.rc-*`, `.col-art`, `.exmatch`, `.bf-v`, `.bf-rows`; 760에서 알려진 것: story `div > b x span`, trophy `.cabinet`).
- `/tmp/rc/`: views.py(모든 화면 스크린샷), gaps.py(빈 공간 찾기), club2.py(경기 7번 치른 뒤 클럽하우스), prom.py, mk.py, six.py, tm.py, lab.py, lab2.py, now2.py, pop3.py, wnimg.py(패치 노트 그림 다시 찍기), rcsave.py. `k.py`는 낡았다(없어진 칸을 누름).

## 사용자 PC 연결
- Claude 데스크톱 앱으로 `C:\Program Files (x86)\Steam\steamapps\common\Football Manager 27\BepInEx` 읽기 권한을 받은 적이 있다(세션마다 다시 요청해야 할 수 있음). `LogOutput.log`, `SeasonRecap-logs\events.log`, `SeasonReview\probe-*.txt`로 실제 동작을 확인할 수 있다.
- 프로브: config `[Developer] ProbeHotkey = true` → Ctrl+Shift+F11 → `BepInEx\SeasonReview\probe-tree-N.txt`(이름·형식만).

## 가장 먼저 할 일
- 사용자 PC에 설치된 것은 **v5.11.3**이다(로그로 확인). v5.11.4~5.11.8은 올라가 있지만 아직 설치하지 않았다. Pre-release는 Yagobi의 자동 업데이트로 오지 않으므로, 릴리스 페이지에서 Setup 파일을 직접 받아 설치해야 한다. 새 작업을 얹기 전에 사용자가 v5.11.8을 설치해 확인하도록 안내하고, 아래 "아직 확인 못 한 것"을 로그로 같이 본다.
- 줄바꿈: 저장소는 LF로 보관하고 GitHub Actions(Windows)가 CRLF로 꺼내 zip을 만든다(v5.11.8 zip에서 .cmd/.ps1이 CRLF인 것 확인). 리눅스에서 받은 .cmd가 LF여도 그대로 두면 된다.
- `dev/setup.sh`는 새 복제본에서 실제로 돌려 봤다: app.css가 그대로 재현되고 `/tmp/runall.sh`가 통과했다.

## v5.12.0 (2026-11-30) 스카우팅 접목
- 새 화면 `scout`(영입 묶음, 단축키 S): 모드가 읽은 쇼트리스트(`snap.scouting`, 최대 `SeasonSpec.ShortlistMax`=40명)를 app.js의 `sc*` 함수들이 줄 세운다. 역할·키워드·스타일 표는 `SC_ROLES / SC_TRAITS / SC_PROFILES`(숨겨진 능력치 기반 항목은 뺐다).
- 메뉴: 5묶음 접힘(`navFold`, `yagobi.navopen`) + 고정(`navPins`, `yagobi.pins`). **자동 검사(navigator.webdriver)에서는 접지 않는다.** 접힘까지 보려면 `add_init_script('window.__fold=1')`. v5.12 이전에 저장한 메뉴 순서는 묶음이 달라 기본 순서로 돌아간다(이름·아이콘·숨김은 유지).
- 유소년: `월간 보고` 탭(`yrBuild/yrTick/youthReportTab`), 성장 노트의 스타일 카드(`youthStyleCard`).
- `dev/v512/`는 처음 붙일 때 쓴 조각과 스크립트(참고용). 이제는 app.js가 원본이니 app.js를 직접 고친다.
- 검사: `dev/tmp/rc/pitch.py`(포메이션 8종×폭 4종: 중복·겹침·잘림), `navtest.py`(메뉴), `scout.py [폭] [테마]`(화면 캡처), `mkscout.py`(연습 데이터에 쇼트리스트 추가), `wnshots.py`(패치 노트 그림).
- 패치 노트 그림 `WN_IMG`는 그 릴리스의 `WHATSNEW.items`가 쓰는 것만 남긴다(안 쓰는 그림이 250KB였다).
- **기본판 Core는 AI판과 같지 않다**(AiEdition.cs, AiLive.cs 등 없음). Core를 통째로 복사하지 말고 바꾼 부분만 patch로 옮긴다.
- 이 컨테이너에서 모드 전체 컴파일 가능: apt로 dotnet-sdk-8.0/10.0, 사용자 PC의 BepInEx core/interop DLL 14개를 `/home/claude/gamedir/Football Manager 27/BepInEx/`에 두고 `dotnet build src/SeasonReview -c Release -p:GameDir=...`. DLL은 커밋 금지.
- 아직 확인 못 한 것(실제 게임): 쇼트리스트의 새 값(시즌 기록·계약·주급·리그)과 추가 능력치 15개가 실제로 읽히는지, 40명 읽을 때 부하, 한글 포지션 표기의 그룹 분류. 화면은 연습 데이터로만 확인.
- 사용자 요청 대기: 실시간 연결(FMAX/elevenform식), 경기 중 라이브 화면, AI 활용, 전반적 UI·편의성 업그레이드(시안 먼저), 프로그램 이름은 "야고비"로 부른다.

## v5.13.0 (2026-12-01) 라이브 센터 · 경기 기록실 · 경기 카드
- 모드(C#): `SeasonSpec.MatchDetail()`로 `Team.NextFixture/LastFixture`의 `Stats`(ctx isHomeTeam)와 `PlayerMatchStatsOnPitch`를 읽는다 → `liveMatch.match`(경기 중), `snap.lastMatch`(끝난 경기). 선수별 체력은 `Player.Condition(String)`(화면에 보이는 값). 추가 기록은 `Man.x`. 전부 try로 감싸 실패하면 그냥 비어 나온다.
- **실제 게임에서 하나도 확인 못 했다**: 경기 읽기 전체(팀 기록·선수 기록·체력·추가 기록), 경기 중 갱신 주기(지금 약 20초), LIVE 판정. 화면은 연습 데이터(`dev/tmp/rc/mkmatch.py live|done|none`)로만 확인.
- 대시보드: `mtc-*` 클래스. `mcTick`(경기 추적·기록 저장, 저장 키 careerKey 'matches'), `matchCentreCard`(현황 맨 위), `renderMatches`(경기 기록실, 단축키 M), `mcReport`, `mcReview`(리뷰 글), `mcPitch`(포메이션·패스 원. 패스 선 없음), `mcMen`(선수 줄: 포지션·이름·최근 5·체력·시즌·FM·야고비·xG).
- 경기 카드: `mrScore`(포지션별 야고비 점수, 가중치 `MR_W`는 1차 값), `mrGive`(승/무/패 규칙, 40/30/30, TOTS 확률·천장), 카드 종류 `mstar/mtots/shine`, 팩 등장 연출 `.walk`(알림 설정 'walk'로 끔).
- 미니 모드(경기 중·직후): `miniLiveHero`(3탭: 요약/평점/순위), `miniPostHero`, `miniTinyLive`, `miniAlerts`(알림 한 줄, `yagobi.mini.toast`). 가로 띠 모양은 Yagobi.exe 창 크기 추가가 필요해 아직 안 만듦.
- `/tmp/v52t.py`는 `[data-mpost=troll]` 클릭에서 멈춘다. v5.12.1에서도 똑같이 멈추는 기존 검사 문제(스토리 화면 버튼이 안 보임)라 이번 변경과 무관. 원인 미확인.
- 검사: `minitest.py`(미니 모드 탭·초소형·알림·경기 직후), `mctest.py [폴더]`(테마·폭별 잘림/가로 스크롤/깨진 저장), `mrtest.py`(카드 지급·연출), `node mrsim.js`(시즌 시뮬레이션: 비율 40/30/30 확인).
- 다음 할 일: 실제 경기 데이터로 야고비 점수 가중치 보정(FM 평점과 비교, 항상 0인 기록 제외), 패스 선(`Fixture.HomePassMap` → `PassMapReference.SubjectTeamPlayerData/PassCombinations`는 프로브에 타입이 안 나와 PC에서 더 깊이 프로브 필요), 미니 모드 새 시안(`/mnt/project-files/yagobi/mock-mini-live.png`, 사용자 선택 대기), 대회 센터(시안 `mock-competitions.png`, 선택 대기), 카드 진화·레전드, 실시간 푸시(SSE).

## v5.14.0 (2026-12-01) 수석 코치 · 3D 경기 화면 패널
- app.js: `coachTips(d, m)` = 조언 규칙 30여 개(보이는 경기 기록만). `coachMatchTick`이 아직 말하지 않은 가장 급한 조언을 골라요(pr 80 이상은 조용한 간격 무시). 말투는 `coachWrap`.
- 측면 사용 = 측면 포지션 선수의 패스 수 비교(게임이 공 구역을 주지 않음). 드리블 실패 수도 없어서 볼 뺏김으로 대신.
- 패널: `?overlay=1` 페이지 + `src/Yagobi/Overlay.cs`. 옮기기 = `overlay:move` → `BeginMove`(클릭 통과 해제) → 페이지가 `ov:pos:dx:dy` → `ov:movedone` → `__ovMoved(fx, fy)`가 `yagobi.overlay`에 place=free 저장.
- 여러 감독: `NoteGameEvents`가 2초마다 감독 구단 이름을 보고 바뀌면 `LiveHub.RequestRefresh()`.
- 테스트: `/tmp/rc/coachtest.py`, `/tmp/rc/ovtest.py`, `dev/tmp/tiptest.js`(node, 규칙 문장 전부 출력), `dev/tmp/shot.py`.
- **실제 게임에서 확인 못 한 것**: 패널 끌어서 옮기기(C# 쪽), 새 조언이 실제 경기에서 뜨는 모습, 감독 전환 자동 다시 읽기, 미니 모드 🎬 자동 숨김. 패널 자체(기록 줄 · 하프타임 브리핑)는 v5.14 작업 중 실제 경기에서 확인.
- 카드 · 앨범 · 경기 기록실 기록은 커리어 단위 키라 여러 감독 세이브에서는 팀이 섞여요(미해결, 감독별 기록 + 전환기 제안 상태).

## v5.13.1 (2026-12-01) 1초 라이브 · 미니 모드 자동 숨김
- **경기 중 읽기의 핵심**: 경기 중에는 바인딩 최상위(`game` 옆)에 **`Match`** 노드(FM.UI.MatchReference)가 생긴다. `Team.NextFixture`는 경기 중에 갱신되지 않는다. `Spec.Global` + `GameReader.ParkGlobal`로 읽는다(`SeasonSpec.MatchView`).
- 전체 읽기는 10초마다(약 2.4초 걸림), 그 사이 `SeasonSpec.BuildMatchTick`(RequestFrames 40)으로 시간·점수·화면 상태·팀 기록만 1초마다 덮어쓴다(`LiveMatch.Tick`, `Behaviour.TryMatchTick`). 사용자 PC 버밍엄 테스트 세이브에서 실제 경기 2번 확인: 오류 0, 프레임당 평균 0.05~0.09ms.
- 게임은 골 리플레이 동안 `MatchHomeScore/MatchAwayScore`를 되감는다 → `LiveMatch.HoldScore`(리플레이 중에는 점수를 내리지 않음) + app.js `mcTick`이 같은 점수의 골을 한 번만 기록. 킥오프 전 `Match` 노드에는 지난 경기 값이 남아 있을 수 있다 → 시계가 20분 넘게 뒤로 가면 라이브 기록을 새로 시작.
- 화면 상태 값: `MatchHighlightVisibility`(3D 장면이면 True), `MatchIsInReplay`, `IsInOverview` → `liveMatch.match.highlight/replay/overview`(문자열).
- 미니 모드 자동 숨김: app.js `miniAuto()`(`yagobi.mini.auto` = always|live3d), `miniGhostTick` → Yagobi.exe에 `mini:hide`/`mini:show` → `Program.SetGhost`(Opacity 0 + WS_EX_TRANSPARENT). **연습 화면 테스트만 함(`dev/tmp/rc/ghosttest.py`), Yagobi.exe 쪽은 실제 PC에서 미확인.**
- `Probe.MatchTree()`는 `BepInEx\SeasonReview\probe-match.flag` 파일이 있을 때만 동작하는 개발용 덤프(사용자 PC에는 플래그가 남아 있다).
- 다음 작업(사용자 확정): **수석 코치 모드**(경기 중 한마디·하프타임·경기 후·앱 곳곳, 사진/이름 변경, 말투 5종, 빈도) + **경기 화면 오버레이 B안**(한마디 + 끌 수 있는 얇은 기록 줄). 시안: `/mnt/project-files/yagobi/mock-coach.png`. 실존 인물 사진·이름은 배포물 어디에도 넣지 않는다. 사용자가 넣은 사진은 그 PC에만 저장하고 공유 이미지에서 뺀다.
- ELEVENFORM(사용자 PC에 설치된 다른 프로그램): 화면·기능 관찰만. 코드·디자인을 가져오지 않고 설정도 바꾸지 않는다.

## 최근 상태 (v5.11.8, 2026-12-01)
- 한 일: Data Lab(카드 10장·5위+더보기, 확률표, 기대 승점표, 레이스, 파워 랭킹, 팀 기록 지도), 첫 화면 위쪽 줄, 약속·출전 시간 주의, 이주의 팀(시즌 베스트 XI, 히트맵, 골·도움 지분), 다이어리 대회 여정, 이적시장 한 줄, 덱 지름길, 리캡 PNG 폴더 저장.
- 실제 게임에서 아직 확인 못 한 것: 팀 기록 읽기(`Yagobi stats: … N team boards` 로그), 다른 팀 최근 5경기 직접 읽기(`Yagobi table form: all: using the game's form values`가 나오면 성공), 리캡 폴더 저장, AdGuard 대응, 로고 선명도.
- 알려진 문제: 이 세이브에서 선수별 주급을 못 읽음(계약 화면 프로브 필요). Gemini CLI는 구글이 2026-06-18부터 개인 로그인을 막음(대체: Antigravity CLI `agy -p`, 미지원).
- 사용자 답을 기다리는 것: 팬 투표 칸 대체(1 다음 5경기 난이도 / 2 득실 페이스 / 3 뜨거운 선수 / 4 되돌리기), 경기 날 화면(A 전용 화면 / B 큰 팝업 / C 둘 다), 육성실 개선, 짧은 탭 채우기, Antigravity 지원 여부.


## v5.14.1 (2026-12-01) 코치 잡담 · 성격 10가지 · 라이브 센터 손질
- v5.14.0 릴리스는 a1b8a53 빌드(오후 초반)라 이후 수정이 없다. 이 버전이 그 뒤 작업 전부.
- 실제 게임(버밍엄 테스트 세이브, EFL컵 위컴전)에서 확인: 라이브 기록, 후반 득점자·도움 붙기, 경기 종료 후 LIVE 내려감, 경기 카드 팩, 경기 기록실 저장(다시 치른 경기는 새 결과로 교체), 오버레이 "경기 중 계속", 사용자 사진.
- 연습 경기로만 확인: 잡담(coachChat), 새 성격 5종(COACH_LINES_X), 하프타임 긴 브리핑, 그래프 카드(data-mctip), 최근 5 막대, 사진 맞춤(pz/py).
- 알려진 한계: 야고비를 경기 도중에 켜면 이미 들어간 골의 득점자·도움을 분과 묶지 못한다(짐작하지 않고 이름만 표시). FM 경기 개요 화면에는 "도움 → 득점자 분" 목록이 있으니 다음에 그 바인딩을 probe해서 읽을 것. 사기(Morale)는 ctx "team, human" 필요, 라이벌/더비 플래그와 팀 토크 반응도 미확인.
- 사용자 PC 설치 주의: /mnt/project-files 에 복사한 직후 device_commit_files 하면 예전 파일이 갈 수 있다. 15초 기다리고 device_list_dir 로 크기 확인.
- 테스트: /tmp/runall.sh, dev/tmp/rc/live3.py <폭>, dev/tmp/rc/coachtest.py (코치 줄은 .co-live 에서 읽음. 라이브 센터 위에서는 토스트를 띄우지 않는다).

## v5.14.2 (2026-12-01) 경기 이벤트 읽기 · 최근 5 상세 · 말투 층 · PC 옮기기
- 경기 이벤트: `MatchReference.IncidentsHomeTeam / IncidentsAwayTeam` (컨텍스트 `ShowAllEventTypes=true`) 가 실제 게임에서 답한다. `TeamIncidents`(isHomeTeam)는 항상 빈 목록이었다(둘 다 요청하고 답하는 쪽을 쓴다, 키 `.Inc` / `.Inc2`).
- `IncidentType` 는 숫자로 온다. 실제 경기에서 본 값: 1 = 골(Player = 득점자, Player2 = 도움), 6 = 부상, 38 = 경고, 7 = 승부차기 성공, 8 = 승부차기 실축. 자책골 · PK 골 · 퇴장 · 교체 번호는 아직 모른다 → `mcIncKind` 는 모르는 번호를 무시하고, 골 개수가 스코어와 다르면 목록을 쓰지 않는다(예전 방식으로 돌아간다).
- 교체 시간(`CameOnMinute` 등)은 경기 중 선수 기록(PlayerMatchStatsReference)에서 답하지 않는다. JS 의 ▲▼ 표시는 값이 있을 때만 나오므로 지금은 보이지 않는다. 교체는 이벤트 목록에도 없다.
- 라이벌: `Club.FierceRivals` / `Club.Rivals` 가 답한다 → `snap.rivalsFierce`, `snap.rivals` (팀 이름). 잡담 주제 `derby`.
- 팀 토크 반응: 읽을 곳을 찾지 못해 넣지 않았다.
- 말투: `coachVoice()` 가 `COACH_PLAIN`(vet, cheer) 말투에서 존댓말을 반말로 바꾼다. 문장을 새로 쓸 때는 "~요/~세요/~죠" 끝맺음을 지키면 자동으로 바뀐다.
- 백업: 직접 넣은 사진(`yagobi.coach.photo`, `yagobi.yphoto.*`)은 체크했을 때만 파일에 들어간다. `yagobi.cofeed` 는 넣지 않는다.
- PC 에서 FM 을 끌 때: Steam 라이브러리의 "정지" 버튼(저장 안 함). 바탕화면의 "풋볼 매니저 26" 바로가기는 FM26 이라 쓰지 않는다. Steam 창을 보려면 steamwebhelper.exe 권한이 필요하다.
- (v5.14.2 뒤, 릴리스 없음) 승부차기/종료 대기 중에는 조언을 멈춘다(`cur.over`: 이벤트 종류 7·8 또는 90분 이후 시계가 20초 넘게 멈춤). 후반이 시작되면 하프타임 브리핑을 라이브 센터와 3D 패널에서 내린다(`coachSecondHalfOn`). 경기 기록 위 팀 이름은 두 줄까지 나오고 1320px 이하에서는 엠블럼을 뺀다. `시작하기.txt` 원본은 /home/claude/src_ai/ 와 /home/claude/src/ 에 있다(sync-back 이 저장소 쪽을 덮어쓴다). 다음 릴리스 때 버전을 올리면서 그 줄도 같이 바꿀 것.

## v5.14.2 뒤 추가 (2026-12-01, 릴리스 없음 · 메이저 릴리스에 합칠 것) 교체 시간 · 반응 · 모르는 이벤트 번호
- **실제 게임 미확인**: `MatchReference.MatchHomeTeamPlayers / MatchAwayTeamPlayers` (컨텍스트 없음, 항목은 MatchPlayerReference 로 추정)에서 `CameOnMinute`, `CameOffMinute`, `BodyLanguage.InteractionBodyLanguageString / Level / ChangeType` 을 요청한다(키 `.Sq`). 답이 오면 `Man.on/off/body/bodyLv/bodyCh` 로 나간다. 로그 "Yagobi match read: … squad n / n [샘플]" 로 확인. 답이 없으면 아무것도 안 보인다(오류 없음).
- 반응(body): 게임 경기 전술 화면의 "반응" 칸과 같은 글자. 평점표 줄 툴팁, 하프타임 브리핑 한 줄("선수단 반응은 …"), 하프타임 뒤 반응이 바뀐 선수 잡담(`talk`). 팀 토크 화면 자체(`MatchTacticReference.TeamTalk.Players[].Reaction`)는 팀 토크 창이 떠 있을 때만 있고 가는 길(컨텍스트)이 불확실해 쓰지 않았다.
- 이벤트 번호: 게임 interop DLL 의 enum 에는 경기 이벤트 번호표가 없다(FM.UI.dll 전체를 이름으로 찾아봄). 그래서 `mcIncStudy` 가 경기에서 배운다: 선수 목록에 퇴장 표시가 있고 그 선수의 모르는 번호 이벤트가 하나면 red, 골 수가 모자라고 모르는 번호 한 종류가 딱 그만큼이면 → 그 선수의 골 수가 맞으면 goal(표시 없음, 아마 PK), 그 선수가 상대 팀이면 og("자책" 표시). `localStorage yagobi.inctypes` 에 저장, 진단 메모 "inc type N = kind". 확인되면 `MC_INC_FIXED` 에 옮길 것.
## v5.15 작업 중 (2026-12-01) 감독 생활: 연대기 · 경기 분석 · 라커룸 · 이적시장 상황실
- 새 메뉴 없이 기존 화면에 넣었다(사용자 요청). app.js 끝 쪽 "v5.15: 감독 생활" 블록 하나 + 연결 몇 줄.
- 감독 연대기: 트로피룸 위 탭(`state.trTab`, `chronHtml`, 저장 `chTick` → careerKey 'chron'). careerSeasons + seasonLines + 앨범 + 박물관 + 경기 기록실을 합친다.
- 수석 코치 경기 분석: 경기 리뷰 아래(`caCard/caBuild`). 새 경기 기록 때 토스트 한 번(키 'caseen').
- 라커룸: 스쿼드 `roomCard` 끝에 `lrExtra`(리더 그룹: 보이는 리더십·의지·팀워크, 계약 고민, 출전 불만 위험, 소식 기록 `lrTick` 키 'room').
- 상황실: 영입 데스크 첫 탭(기본 탭) `wrRoom`. D-7, D-1 토스트(`wrTick`, 키 'wroom').
- 검사: `dev/tmp/rc/lifeshot.py <폭> <dark|light>` (live.json 에 mkmatch.py done 먼저). runall 통과(v52t 기존 시간 초과).
- 아직 게임에서 안 읽는 것(PC 프로브 후보): 팀 위계(팀 리더·영향력), 받은/보낸 이적 제안, 리그별 실제 이적시장 날짜.
- **실제 게임 결과(2026-12-01, 감독 생활 스레드 시험)**: `MatchHomeTeamPlayers/AwayTeamPlayers` 는 경기 중 0개, 경기 뒤 20개가 오지만 항목이 PlayerMatchStatsReference 라서 교체 시간 · 반응 값이 없다. → 교체 시간과 반응은 **읽을 수 없음**으로 결론. 답 없는 요청(TeamIncidents, 선수 목록, CameOn/Off 5개)은 읽기 시간만 늘려서(4.3초 → 6초) 뺐다. JS 쪽 표시 코드는 값이 없으면 아무것도 안 하므로 그대로 뒀다. `IncidentType=7` 은 승부차기 성공(교체 · 카드 아님).
- **5.15.0 출시 준비(2026-12-01)**: 버밍엄 실경기(위컴 컵 원정 0-0, 승부차기 승)로 확인. 승부차기는 `d.recent[].penWin/penLoss`를 날짜·상대로 찾아 읽는다(`caPk`): 경기 리뷰 첫 문장, 코치 경기 후 한마디(postW/postL + "(승부차기 승/패)"), 분석 헤드라인 · 잘된 것/고칠 것 · 점수 ±5. 선수 한 줄 "아쉬움"은 bad > good 일 때만. 365e52d 합친 DLL로 match read 6초 → 2.2초. 패치 노트 수석 코치 카드 그림(WN_IMG.coach) 추가.
- 주의: 목업 서버(`/home/claude/work/livetest`)는 자기 폴더의 app.js/app.css를 쓴다. 테스트 전에 live/ 파일을 그 폴더로 복사할 것.
