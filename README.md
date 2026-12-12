# 야고비 · FM27 한국어 동반 프로그램

Football Manager 27 옆에서 쓰는 **무료 한국어 동반 프로그램**이에요. 순위 예측과 실시간 대시보드, 경기 중 화면, 감독을 따라다니는 비서, 잡지처럼 정리한 시즌 결산까지. 게임과 함께 켜져서 기록이 쌓일수록 더 깊어져요.

![야고비](docs/images/title.png)

## 📥 다운로드

👉 **[최신 버전 받기 (Releases)](../../releases/latest)** → Assets에서 **`Yagobi-Setup-vX.exe`** 하나만 받으세요. 바로 받기: **[Yagobi-Setup.exe](https://github.com/YagoBi123/FM27-Season-Recap-KR/releases/latest/download/Yagobi-Setup.exe)** (늘 최신, 야고비 6부터)

❓ 막히면 **[자주 묻는 질문](FAQ.md)** 부터 보세요.

- Steam판 또는 Xbox Game Pass(PC)판 FM27 · Windows 10/11 64비트 (게임패스는 아래 [🎮 게임패스로 설치하기](#-게임패스xbox-앱로-설치하기) 참고)
- 받은 파일을 실행하면 "Windows의 PC 보호" 창이 뜰 수 있어요. **추가 정보 → 실행**을 눌러 주세요. 개인이 만든 무료 프로그램이라 서명 인증서가 없어서 나오는 안내예요.
- 같은 릴리스의 ZIP 파일(`FM27-SeasonRecap-KR-Basic/AI-vX.zip`)은 직접 설치하려는 분과 게임 안 자동 업데이트용이에요. 대부분은 받지 않아도 돼요.

## 🛠 설치

`Yagobi-Setup`을 실행하면 「야고비 설치·관리」가 열려요. 검은 창이나 질문 입력 없이 버튼만 누르면 돼요.

1. **점검** — Steam이나 게임패스(Xbox 앱)에 깔린 FM27 폴더를 찾고, 모드 로더(BepInEx) 버전, 다른 모드, 로고 팩, FM27 실행 여부를 보여 줘요.
2. **판 고르기** — 기본판(추천) 또는 AI판. 나중에 언제든 바꿀 수 있어요.
3. **설치** — 처음 설치할 때는 FM27이 한 번 저절로 켜져요(1~3분). **메인 메뉴가 나오면 게임을 꺼 주세요.** 끄면 이어서 설치해요. 모드를 이 PC의 게임 파일에 맞춰 만드는 도구(.NET SDK, 약 300MB)도 처음 한 번 받아요.
4. **완료** — FM27을 켜고 커리어를 불러오면 바탕화면의 **Yagobi** 창이 자동으로 연결돼요. 게임 안에서는 **Ctrl+F6**으로 시즌 결산을 열어요.

- 게임 폴더를 못 찾으면: Steam 라이브러리에서 FM27 오른쪽 클릭 → **관리 → 로컬 파일 보기**로 열리는 폴더(`fm.exe`가 있는 곳)를 고르세요. 게임패스는 아래를 보세요.
- BepInEx가 너무 오래된 버전(be.785 미만)이면 백업해 두고 be.793으로 바꿀지 고를 수 있어요. 다른 모드는 건드리지 않아요.
- 로고는 들어 있지 않아요. 내 PC의 로고 팩(`문서\Sports Interactive\Football Manager 27\graphics\logos`)을 자동으로 읽고, 다른 곳에 있으면 설치 화면에서 폴더를 고를 수 있어요.

### 🎮 게임패스(Xbox 앱)로 설치하기

게임패스판 FM27에서도 야고비의 모든 기능을 Steam판과 똑같이 쓸 수 있어요. 설치 방법도 같아요.

1. **`Yagobi-Setup` 실행** — 설치 프로그램이 `X:\XboxGames\Football Manager 27\Content` 폴더(X는 설치한 드라이브)를 스스로 찾고 **✓ 게임패스에서 찾음**으로 보여 줘요. (v6.0.4부터)
   - 못 찾으면 **폴더 바꾸기**를 눌러 `fm.exe`가 들어 있는 **`Content`** 폴더를 골라요. 그 위의 `Football Manager 27` 폴더가 아니에요.
   - 폴더를 모르겠으면: **Xbox 앱** → 내 라이브러리에서 FM27 → **⋯ → 관리 → 파일 → 찾아보기**를 누르면 그 폴더가 열려요.
2. **설치** — 처음 설치할 때 FM27이 한 번 켜져야 해요. 저절로 안 켜지면 **Xbox 앱에서 FM27을 켜 주세요.** 메인 메뉴가 나오면 게임을 끄면 이어서 설치해요.
3. **그다음부터는 Steam판과 같아요** — FM27은 평소처럼 Xbox 앱에서 켜고, 업데이트 · 되돌리기 · 제거 · 🐞 오류 신고도 그대로 돼요.

- Yagobi Stat을 쓰다 FM 평점 파일을 원래대로 돌려야 하면: Steam의 "무결성 확인" 대신 **Xbox 앱 → FM27 → ⋯ → 관리 → 파일 → 확인 및 복구**를 눌러요.
- 막히면 [게임패스 도움말](FAQ.md#gamepass)을 보거나 🐞 오류 신고로 알려 주세요.

### 단축키

| 키 | 기능 |
|---|---|
| **Ctrl+F6** | 결산 열기 · 닫기 |
| **Esc** | 닫기 |
| **Ctrl+F11** | HTML · Markdown 파일로 저장 |

야고비 창에서 **?** 를 누르면 단축키 창이 열려요. 메뉴 키, 어디서나 쓰는 키(Ctrl+Shift+Y · Ctrl+Shift+H), 게임 안 결산 키(Ctrl+F6)를 눌러서 원하는 키로 바꿀 수 있어요.

결산 파일은 `문서\Sports Interactive\Football Manager 27\SeasonReviews-KO`에 저장돼요.

### 업데이트 · 복구 · 제거

시작 메뉴의 **「야고비 설치·관리」**(또는 Windows 설정 → 앱 → Yagobi → 수정)에서 모두 할 수 있어요.

| 할 일 | 방법 |
|---|---|
| **업데이트** | 새 버전이 있으면 **업데이트** 버튼. FM27이 켜져 있으면 야고비 창은 바로, 게임 안 모드는 FM27을 끌 때 바뀌어요. 게임 안이나 야고비 창의 업데이트 알림도 그대로 쓸 수 있어요. |
| **되돌리기** | 설치 기록에서 **이 버전으로 되돌리기**. 최근 3개 버전을 보관해요. |
| **복구** | 빠지거나 망가진 파일을 같은 버전으로 다시 넣어요. |
| **판 바꾸기** | 기본판 ↔ AI판. 세이브와 기록은 그대로예요. |
| **문제 보고** | 설치·야고비 기록을 묶어 복사하고 GitHub 이슈 화면을 열어요. 내 PC 사용자 이름은 가려져요. |
| **제거** | "프로그램과 모드만" 또는 "설정·캐시까지 모두". 게임, 세이브, 다른 모드는 남아요. BepInEx는 다른 모드가 안 쓰면 같이 지워요. |

세이브와 지난 결산 기록, AI 연결 설정은 업데이트해도 그대로 남아요.

### 🗑️ 야고비 삭제 방법

![지금 야고비 지우는 법: FM27 끄기 → 왼쪽 아래 도구 → 야고비 삭제 → 기록 남기기 또는 싹 다 고르기 → 지우기 · 예](docs/images/uninstall-now.png)

두 가지 중에 고를 수 있어요. 어느 쪽이든 **FM27 게임 · 세이브 · 다른 모드 · 로고 팩은 그대로** 남아요. BepInEx는 다른 모드가 안 쓰면 같이 지우고, 쓰면 로그 창만 꺼요. **FM27을 먼저 꺼 주세요.**

| | 지우는 것 | 남는 것 |
|---|---|---|
| **📦 기록 남기고 지우기** (추천) | 야고비 프로그램 · FM27 안의 야고비 모드 · 설정 · 캐시 · 로그 · 업데이트 파일 · 바로가기 | 기록 · Y코인 · 카드 · 시즌 결산 (다시 설치하면 그대로 이어져요) |
| **🧹 싹 다 지우기** | 야고비가 만든 파일 전부 | 없음: 남은 야고비 파일 0개 (되돌릴 수 없어요) |

1. **야고비 안에서**: 🔧 도구 → **🗑️ 야고비 삭제**, 화면 맨 아래 **🗑️ 야고비 삭제**, 또는 ⚙ 설정 → ℹ️ 정보 · 도구. FM27에 연결되지 않아도 첫 화면(FM27을 기다리고 있어요) 아래 **🗑️ 야고비 삭제**로 지울 수 있어요. 둘 중 하나를 고르면 한 번 더 물어보고, 다 지운 뒤 남은 파일 수를 보여 줘요.
2. **Windows에서**: 설정 → 앱 → 설치된 앱 → **Yagobi · 야고비 (FM27)** 옆 ⋯ → **제거** (또는 시작 메뉴 **야고비 설치·관리** → **제거**). ZIP으로 설치했어도 v5.25.3부터는 여기에 보여요.
3. **목록에 없으면** (v5.25.2 이전에 ZIP으로 설치한 경우): FM27을 끄고 FM27 폴더의 `BepInEx\plugins\SeasonRecapKR` · `BepInEx\plugins\SeasonRecapAI` 폴더, `%LOCALAPPDATA%\Programs\Yagobi` 폴더, 바탕화면의 Yagobi 아이콘을 지우면 끝이에요. 기록까지 지우려면 `%LOCALAPPDATA%\Yagobi` · `%LOCALAPPDATA%\SeasonRecapKR` 폴더, 문서의 `Sports Interactive\Football Manager 27\SeasonReviews-KO` 폴더, FM27 폴더의 `BepInEx\SeasonRecap-logs` 폴더와 `BepInEx\config\fm27.seasonrecap.ko*` 파일도 지우세요. `BepInEx` 폴더 자체는 다른 모드도 쓰니까 지우지 마세요.

<details><summary>ZIP으로 직접 설치하기 (고급)</summary>

1. FM27을 끄고, 받은 ZIP을 오른쪽 클릭 → **모두 압축 풀기**
2. 기본판은 `Install_FM27.cmd`, AI판은 `Install_FM27_AI.cmd` 더블클릭
3. 처음이라면 게임이 한 번 켜져요. 메인 메뉴가 나오면 FM27만 종료하면 설치 창에서 이어서 진행돼요.
4. 제거는 FM27을 끄고 게임 폴더의 `BepInEx\plugins\SeasonRecapKR`(AI판은 `SeasonRecapAI`) 폴더를 지우세요. 다른 모드를 안 쓰면 `winhttp.dll` · `doorstop_config.ini` · `.doorstop_version` 파일과 `BepInEx` · `dotnet` 폴더도 지우면 깨끗해요. 다른 모드를 쓰면 이것들은 남겨 두세요.

</details>

## ✨ 주요 기능

야고비 6은 기능을 **방 6개**로 나눠 담았어요. 왼쪽 메뉴에서 방을 고르고, 방 안의 탭으로 넘겨 봐요.

| 방 | 들어 있는 것 |
|---|---|
| 🏠 **홈** | 오늘 할 일 · 다음 경기 · 내 자리 온도계 · 최근 소식을 한 화면에 |
| ⚽ **매치센터** | 경기 중 화면(점수판 · 순위표 · 평점 · 타임라인) · 일정과 경기 리포트 · 참가 대회 한눈에 |
| 👥 **선수단** | 스쿼드 · 전술 연구실 · 스쿼드 플랜과 계약 · 선수별 훈련 추천 · 아카데미(유소년 · 임대) |
| 🔭 **이적시장** | 스카우팅 · 시장 현황 · 스쿼드 보강판 · 이적 장부와 성적표 · 이적 일기 |
| 📈 **기록실** | 시즌 전망 · 선수/팀 기록 · 라이벌 · 데이터 랩 · 명예의 전당 · 트로피와 레전드 · 시즌 리캡 · 다이어리 · 시즌 결산 |
| ⭐ **클럽하우스** | 오늘 신문과 가판대(신문 7종) · 기자회견 · 팬 광장 · 등번호 계보 · 카드 앨범과 시즌 덱 · 업적 · 상점 |

| 그 밖에 | 내용 |
|---|---|
| 🎨 **화면 스킨 11종** | ⚙ 설정에서 먹빛(기본) · 분석실 · 유리 · 작전판 · 진열장 · 아틀리에 · 중계석 · 더그아웃 · 상황실 · 연감 · 전광판 중에 골라요. 어두운/밝은 화면 모두 |
| 💬 **경기 중 FM 위 화면** | 팬 채팅 · 비서 한마디 · 위쪽 정보창. 위치와 크기를 옮길 수 있고, 하나씩 끌 수 있어요 |
| 📊 **게임 안 시즌 결산 (Ctrl+F6)** | FM 안에서 바로 여는 결산. 야고비 창 없이 **결산만 쓰는 모드**도 있어요 (설치할 때 고르기) |
| 🤖 **AI 글 (AI판)** | 내 AI가 팬 게시판 · 상대 팀 팬 · 기자회견 · 칼럼을 작성 → [AI판 가이드](AI-가이드.md) |
| 🔄 **자동 업데이트** | 새 버전을 조용히 받아 두고, FM27을 끈 다음 켤 때 바꿔요. 되돌리기도 돼요 |

### 선수 카드 & 올해의 팀

![선수 카드](docs/images/fut-cards.png)

### 시즌 랩

![시즌 랩](docs/images/season-wrap.png)

### 결산 화면

![결산 표지](docs/images/cover.png)

> 이미지 속 구단과 선수는 예시용 가상 데이터예요.

## 🐛 문제 제보 · 기능 제안

👉 **[Issues → New issue](../../issues/new/choose)**

- 버그는 **🐞 버그 제보** 양식으로 올려 주세요. 버전과 스크린샷을 꼭 적어 주세요.
- 게임 폴더의 `BepInEx\LogOutput.log` 파일을 같이 올려 주시면 원인을 훨씬 빨리 찾을 수 있어요.
- 새 업적이나 기능 아이디어는 **💡 기능·업적 제안** 양식으로 올려 주세요.

### ❓ 자주 묻는 질문

👉 **[자주 묻는 질문 전체 보기 (FAQ)](FAQ.md)** · 야고비 안에서는 위쪽 **❓**(또는 **F1**)로 같은 내용을 찾을 수 있어요.

| 궁금한 것 | 바로 가기 |
|---|---|
| 🧭 메뉴가 바뀌었어요 (방 6개 · 예전 메뉴로) | [메뉴](FAQ.md#menu) · [야고비 Lite](FAQ.md#lite) |
| 🌍 FM의 다른 선수 중에서도 영입 후보 찾기 | [전체 선수 훑기](FAQ.md#world) |
| 🗑️ 야고비를 지우고 싶어요 · 앱 목록에 안 보여요 | [지우기](FAQ.md#delete) · [앱 목록](FAQ.md#not-in-apps) |
| ⬆ 업데이트 · 지금 몇 버전? | [업데이트](FAQ.md#update) |
| ✥ 경기 화면 위 채팅 · 패널 옮기기 | [옮기기](FAQ.md#move) |
| 🔕 소리 끄기 | [소리](FAQ.md#sound) |
| ⏳ 설치가 멈춰요 · 연결이 안 돼요 | [설치](FAQ.md#install-stuck) · [연결](FAQ.md#connect) |
| 🤖 AI판 · 기본판 차이, AI 무료로 쓰기 (Gemini 키 · Ollama) | [차이](FAQ.md#ai-vs-basic) · [AI](FAQ.md#ai-free) |
| 💾 기록은 어디에? 다른 PC로? | [기록](FAQ.md#records) |
| 🎮 게임패스 FM27 | [게임패스](FAQ.md#gamepass) |

## 📁 폴더 구성 (제작자용)

```
basic/                 기본판 소스와 설치 파일
setup/YagobiManager/   「야고비 설치·관리」(Yagobi-Setup.exe) 소스
site/                  다운로드 페이지 (GitHub Pages)
ai/                    AI판 소스와 설치 파일
docs/images/           README 이미지
tools/                 배포 파일 만들기 스크립트
AI-가이드.md            AI판 연결·이용 안내
배포파일_만들기.cmd     두 판을 빌드해서 release/ 폴더에 배포 ZIP을 만듭니다
```

게임 파일(BepInEx interop, 게임 DLL)은 저장소에도 배포 ZIP에도 넣지 않아요.

## 🙏 원작 · Credits

야고비는 **티아고.모타(MOTTA)** 님이 만든 FM27 시즌 결산 모드(Season Recap KR, [wakoop/fm27-season-recap-kr](https://github.com/wakoop/fm27-season-recap-kr))에서 시작했어요. 원작의 MIT 저작권 고지는 [LICENSE](LICENSE)에 그대로 남겨 두었어요. 좋은 출발점을 만들어 주신 모타 님께 감사드려요.

Yagobi started from **MOTTA (티아고.모타)**'s FM27 season recap mod (Season Recap KR, [wakoop/fm27-season-recap-kr](https://github.com/wakoop/fm27-season-recap-kr)). The original MIT copyright notice is kept in [LICENSE](LICENSE).

## 라이선스

MIT. Football Manager는 Sports Interactive의 상표이며, 이 모드는 공식 제품이 아니에요.

## ⚖️ 안내 · Disclaimer

- **야고비는 무료 · 비공식 팬 메이드 도구예요.** Sports Interactive · SEGA, 어떤 리그 · 클럽 · 방송사와도 관련이 없고 승인받지 않았어요.
- 야고비에는 공식 로고나 상표가 들어 있지 않아요. 화면의 로고는 **사용자가 직접 받아 설치한 로고 팩**에서 오며, 권리는 각 권리자에게 있어요.
- 스코어보드 디자인은 중계 스타일에서 영감을 받은 **자체 디자인**이에요.
- **비상업적** 용도로 무료 배포돼요. **후원 · 기부 · 스폰서 · 유료 기능을 받지 않아요.** 팬으로서 만들고 있어요. 팬 채팅의 "후원"과 🎯 승부 예측은 경기 분위기를 위한 가상 연출이에요. 거기 쓰이는 Y코인은 게임 안 점수일 뿐이라 충전 · 환전 · 거래가 안 되고, 실제 돈이 오가지 않아요.

- **Yagobi is a free, unofficial fan-made tool**, not affiliated with or endorsed by Sports Interactive, SEGA, or any league, club or broadcaster.
- It ships no official logos or trademarks. Logos shown come from **logo packs users download and install themselves** and belong to their respective owners.
- Scoreboard designs are **original works** inspired by broadcast styles.
- Distributed free for **non-commercial** use. **Yagobi accepts no donations, sponsorships or payments of any kind**; it is made purely by a fan. The "donations" in the fan chat are fictional flavor and involve no real money.
