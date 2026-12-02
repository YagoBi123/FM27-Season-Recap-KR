# FM27 시즌 결산 KR

Football Manager 27 시즌이 끝나면 **한 시즌을 잡지처럼 정리해 주는 한국어 모드**예요.
시즌이 끝나면 게임 안에서 자동으로 열리고, 시즌 중에도 **Ctrl+F6**으로 언제든 볼 수 있어요.

![FM27 시즌 결산 KR](docs/images/title.png)

## 📥 다운로드

👉 **[최신 버전 받기 (Releases)](../../releases/latest)** — 아래 **Assets**에서 둘 중 하나만 받으세요.

| 파일 | 이런 분께 |
|---|---|
| `FM27-SeasonRecap-KR-Basic-vX.zip` | **기본판.** 설치만 하면 바로 쓸 수 있어요. 대부분은 이걸 받으면 됩니다. |
| `FM27-SeasonRecap-KR-AI-vX.zip` | **AI판.** 기본판 기능 전부 + 내가 쓰는 AI(ChatGPT·Gemini·Claude 등)가 팬 게시판·기자회견·칼럼·다큐를 우리 시즌에 맞춰 새로 써 줘요. 👉 [AI판 가이드](AI-가이드.md) |

> **Source code (zip / tar.gz)** 는 개발용 원본이에요. 받지 않으셔도 됩니다.

## 🛠 설치

1. FM27을 끄고, 받은 ZIP을 오른쪽 클릭 → **모두 압축 풀기**
2. 기본판은 `Install_FM27.cmd`, AI판은 `Install_FM27_AI.cmd` 더블클릭
3. 처음이라면 모드 로더(BepInEx)와 빌드 도구를 자동으로 준비해요. 게임이 한 번 켜지면 **메인 메뉴가 나올 때까지 기다렸다가 FM27만 종료**하세요. 열어 둔 설치 창에서 이어서 진행돼요.
4. '설치 완료'가 뜨면 게임에서 커리어를 불러온 뒤 구단 관리 화면에서 **Ctrl+F6** → 결산이 열리면 성공!

- 게임 폴더를 묻는 경우: Steam 라이브러리에서 FM27 오른쪽 클릭 → **관리 → 로컬 파일 보기**에서 열리는 폴더(`fm.exe`가 있는 곳)를 고르세요.
- Steam판 FM27 · Windows 64비트에서 동작해요.

### 단축키

| 키 | 기능 |
|---|---|
| **Ctrl+F6** | 결산 열기 · 닫기 |
| **Esc** | 닫기 |
| **Ctrl+F11** | HTML · Markdown 파일로 저장 |

결산 파일은 `문서\Sports Interactive\Football Manager 27\SeasonReviews-KO`에 저장돼요.

### 업데이트 · 제거

- **업데이트:** 새 ZIP을 받아서 설치 파일을 다시 실행하면 덮어써져요. 세이브와 지난 결산 기록, AI 연결 설정은 그대로 남아요.
- **제거:** FM27을 끄고 게임 폴더의 `BepInEx\plugins\SeasonRecapKR` 폴더(AI판은 `SeasonRecapAI`)만 지우세요. 다른 모드도 쓰는 `BepInEx` 폴더는 지우지 마세요.
- **AI판 → 기본판:** `원래버전으로_되돌리기.cmd`를 실행하세요.

## ✨ 주요 기능

![v3 새 기능](docs/images/features.png)

| 기능 | 내용 |
|---|---|
| 📊 **시즌 결산 17페이지** | 표지 · 대회 성적 · 타임라인 · 명단 · 선수 기록 · 수상 · 부상 · 이적 · 재정 · 구단·팬 평가 · 다음 시즌 전망 |
| 🃏 **선수 카드 & TOTS** | 출전·평점·공격포인트·클린시트로 OVR을 계산한 FIFA식 카드. 시즌 MVP · 골든 부트 · 올해의 팀(4-3-3), 카드팩 개봉, 이미지 저장 |
| ▶ **시즌 랩** | 경기 · 득점 · 최다 연승 · 베스트 경기를 한 장씩 넘겨 보는 연말 결산 스타일 카드 |
| 🏆 **업적 311개** | 시즌 업적 · 도전 과제 · 도감. 시즌 중에도 진행도가 보여요 |
| 🧭 **감독 유형** | 운영 스타일을 분석해 4글자 감독 유형으로 |
| 🔮 **징크스 리포트** | 요일 · 홈/원정별 승률. 우리 팀이 유독 약한 그날 |
| 🌦 **시즌 날씨 & 블랙 뮤지엄** | 월별 분위기를 날씨로, 최악의 패배는 박물관에 전시 |
| 🗺 **원정 정복 도감** | 상대한 모든 팀 기록. 처음 이긴 팀, 아직 못 이긴 팀 |
| 📣 **팬 반응 · 신문** | 팬 게시판, 신문 1면, 이사회 평가 |
| 🤖 **AI 글 (AI판)** | 내 AI가 팬 게시판 · 상대 팀 팬 · 기자회견 · 칼럼 · 다큐멘터리를 작성 → [AI판 가이드](AI-가이드.md) |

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

### 자주 묻는 질문

- **Ctrl+F6을 눌러도 안 열려요** → 구단 관리 화면(메인 화면)에서 눌러 보세요. 그래도 안 되면 `LogOutput.log`를 Issues에 올려 주세요.
- **사진이 안 나와요** → 그래픽 팩은 선택 사항이에요. 설치된 팩에서 사진을 찾고, 없으면 이름과 기록만 나와요.
- **'브라우저로 보기'가 안 열려요** → `LogOutput.log`에서 `review page` 줄을 찾아 Issues에 올려 주세요.
- **스킨을 쓰면 한글이 안 보여요** → `BepInEx\config`의 결산 설정 파일에서 `[Panel] Font = theme`로 바꿔 보세요.

## 📁 폴더 구성 (제작자용)

```
basic/                 기본판 소스와 설치 파일
ai/                    AI판 소스와 설치 파일
docs/images/           README 이미지
tools/                 배포 파일 만들기 스크립트
AI-가이드.md            AI판 연결·이용 안내
배포파일_만들기.cmd     두 판을 빌드해서 release/ 폴더에 배포 ZIP을 만듭니다
```

게임 파일(BepInEx interop, 게임 DLL)은 저장소에도 배포 ZIP에도 넣지 않아요.

## 라이선스

MIT. Football Manager는 Sports Interactive의 상표이며, 이 모드는 공식 제품이 아니에요.

## ⚖️ 안내 · Disclaimer

- **야고비는 무료 · 비공식 팬 메이드 도구예요.** Sports Interactive · SEGA, 어떤 리그 · 클럽 · 방송사와도 관련이 없고 승인받지 않았어요.
- 야고비에는 공식 로고나 상표가 들어 있지 않아요. 화면의 로고는 **사용자가 직접 받아 설치한 로고 팩**에서 오며, 권리는 각 권리자에게 있어요.
- 스코어보드 디자인은 중계 스타일에서 영감을 받은 **자체 디자인**이에요.
- **비상업적** 용도로 무료 배포돼요. **후원 · 기부 · 스폰서 · 유료 기능을 받지 않아요.** 팬으로서 만들고 있어요. 팬 채팅의 "후원"은 경기 분위기를 위한 가상 연출이고 실제 돈이 오가지 않아요.

- **Yagobi is a free, unofficial fan-made tool**, not affiliated with or endorsed by Sports Interactive, SEGA, or any league, club or broadcaster.
- It ships no official logos or trademarks. Logos shown come from **logo packs users download and install themselves** and belong to their respective owners.
- Scoreboard designs are **original works** inspired by broadcast styles.
- Distributed free for **non-commercial** use. **Yagobi accepts no donations, sponsorships or payments of any kind**; it is made purely by a fan. The "donations" in the fan chat are fictional flavor and involve no real money.
