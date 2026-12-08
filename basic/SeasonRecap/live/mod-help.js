/* Yagobi — ❓ 도움말 (mod-help.js), loaded by app.js only when the ❓ button, 설정 › 정보 · 도구 › 자주 묻는 질문,
   the ? 단축키 window or the waiting screen asks for it. Nothing here runs at start.
   The questions come from docs/faq/faq.json (tools/faq.py writes them into this file and into FAQ.md), so the
   app and GitHub say the same thing. Answers describe the released version only; each says from which version.
   One window (no new pop-ups): search box, room chips, folded answers, buttons that open the screen that fixes it. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  /*FAQ-DATA*/
  var FAQ = {"latest":"5.25.6","cats":[["start","🚀","설치 · 업데이트"],["use","🖱️","화면 · 사용법"],["ai","🤖","AI"],["data","💾","기록 · 삭제"],["fix","🩺","문제 해결"]],"items":[{"id":"delete","cat":"data","top":true,"since":"5.25.3","q":"야고비를 지우고 싶어요","kw":"삭제 제거 언인스톨 uninstall 지우기 없애기","a":["**FM27을 먼저 끄고** 두 가지 중 하나를 고르면 돼요. 어느 쪽이든 FM27 게임 · 세이브 · 다른 모드 · 로고 팩은 그대로 남아요. BepInEx는 다른 모드가 안 쓰면 같이 지우고, 쓰면 로그 창만 꺼요.","- **📦 기록 남기고 지우기** (추천): 프로그램과 모드만 지워요. 다시 깔면 기록 · Y코인 · 카드가 그대로 이어져요.","- **🧹 싹 다 지우기**: 야고비가 만든 파일을 전부 지워요. 되돌릴 수 없어요.","1. **야고비 안에서**: 왼쪽 아래 🔧 도구 → **🗑️ 야고비 삭제** (화면 맨 아래 줄에도 있어요)","2. **Windows에서**: 설정 → 앱 → 설치된 앱 → **Yagobi · 야고비 (FM27)** 옆 ⋯ → 제거","목록에 없으면 [[not-in-apps]]"],"act":[["del","🗑️ 야고비 삭제 열기"]]},{"id":"not-in-apps","cat":"data","since":"5.25.3","q":"Windows 앱 목록에 야고비가 안 보여요","kw":"앱 목록 설정 앱 안보여요 안보이네요 zip 압축 제어판 프로그램 추가 제거","a":["ZIP 파일로 직접 설치하면 v5.25.2까지는 Windows 앱 목록에 올라가지 않았어요. **v5.25.3부터는 ZIP으로 깔아도 목록에 보여요.**","1. 야고비를 최신 버전으로 한 번 업데이트하면 목록에 생겨요.","2. 업데이트 없이 지우려면 야고비 안의 🔧 도구 → 🗑️ 야고비 삭제를 쓰세요. ZIP 설치도 지울 수 있어요.","3. 야고비가 아예 안 켜지면 FM27을 끄고 FM27 폴더의 `BepInEx\\plugins\\SeasonRecapKR` · `SeasonRecapAI` 폴더, `%LOCALAPPDATA%\\Programs\\Yagobi` 폴더, 바탕화면 Yagobi 아이콘을 지우면 끝이에요. 다른 모드를 안 쓰면 FM27 폴더의 `winhttp.dll` · `doorstop_config.ini` · `.doorstop_version` 파일과 `BepInEx` · `dotnet` 폴더도 지우세요. 다른 모드를 쓰면 이것들은 남겨 두세요."],"act":[["del","🗑️ 야고비 삭제 열기"]]},{"id":"update","cat":"start","top":true,"since":"5.25.6","q":"업데이트는 어떻게 해요? 지금 몇 버전이에요?","kw":"업데이트 새 버전 최신 버전 확인 옛날 구버전 패치 버전 몇","a":["지금 최신은 **v{latest}**예요. 내 버전은 야고비 위쪽 줄의 버전 표시나 화면 맨 아래 줄에서 볼 수 있어요.","**v5.25.6부터는 자동 업데이트**예요. 새 버전을 조용히 받아 두었다가, FM27이 꺼진 상태로 야고비를 다음에 켤 때 설치해요. 문제가 생기면 예전 버전으로 되돌려요. 끄려면 ⚙️ 설정 → **FM과 함께 → 자동 업데이트**에서 꺼요.","1. 바로 하려면 위쪽 버전 표시가 **v… → v…**로 바뀌어 있을 때 눌러서 설치해요.","2. 또는 시작 메뉴 **야고비 설치·관리** → **업데이트**","3. 아주 옛날 버전이라 둘 다 안 되면 GitHub Releases에서 `Yagobi-Setup-vX.exe`를 받아 실행하세요. 기록 · Y코인 · 세이브는 그대로예요."],"act":[["update","⬆ 지금 업데이트 확인"]]},{"id":"install-stuck","cat":"start","since":"5.25.3","q":"설치가 중간에 멈춰요","kw":"설치 멈춤 안됨 오류 에러 BepInEx 준비 진행 안 됨 SDK 다운로드 느림 libraryfolders 외장 드라이브","a":["- **처음 설치**면 FM27이 한 번 저절로 켜져요(1~3분). **메인 메뉴가 나오면 FM27을 꺼 주세요.** 꺼야 설치가 이어져요.","- 처음 한 번은 모드를 만드는 도구(.NET SDK, 약 300MB)를 받아서 몇 분 걸릴 수 있어요.","- 「모드 로더 BepInEx 준비」에서 멈추면: 예전에 Steam 라이브러리로 쓰던 외장 드라이브가 빠져 있을 때 생기던 문제예요. **v5.25.3에서 고쳤어요.** 최신 `Yagobi-Setup`으로 다시 해 주세요.","- 그래도 멈추면 「야고비 설치·관리」의 **문제 보고**를 눌러 나온 내용을 GitHub 이슈에 붙여 주세요."]},{"id":"smartscreen","cat":"start","since":"","q":"설치할 때 「Windows의 PC 보호」 창이 떠요","kw":"pc 보호 smartscreen 스마트스크린 경고 바이러스 백신 인증서 실행 안 됨","a":["**추가 정보 → 실행**을 누르면 돼요. 개인이 만든 무료 프로그램이라 유료 서명 인증서가 없어서 나오는 안내예요.","백신이 막으면 GitHub Releases에서 받은 파일인지 확인한 뒤 예외로 넣어 주세요."]},{"id":"move","cat":"use","top":true,"since":"5.25.6","q":"경기 화면 위 채팅 · 패널을 옮기고 싶어요","kw":"위치 옮기기 이동 채팅창 팬 채팅 패널 오버레이 자막 비서 끌기 드래그 가려요 ctrl+shift+y alt ✥ 되돌리기 처음 위치","a":["1. 경기 중 FM 화면 위 **팬 채팅 오른쪽 위 ✥ 버튼**을 눌러요.","2. 팬 채팅 · 비서 자막 · 골 연출이 **점선 상자**로 떠요. 끌어서 원하는 자리에 놓아요.","3. **모두 완료**를 누르면 저장돼요.","- ⚙️ 설정 → ⚽ 경기 중 화면 → **경기 중 창 위치 정하기**도 똑같아요. 원래 자리로 돌리려면 같은 곳의 **처음 위치로 되돌리기**.","- 단축키 **Ctrl+Shift+Y**, 패널 하나만 옮기는 **Alt+끌기**도 그대로 돼요. 잠깐 다 숨기기는 **Ctrl+Shift+H**."],"act":[["set:match","⚙️ 경기 중 화면 설정 열기"],["keys","⌨️ 단축키 보기"]]},{"id":"sound","cat":"use","top":true,"since":"5.25.6","q":"소리를 끄고 싶어요","kw":"소리 효과음 음소거 시끄러워 알림음 골 소리 사운드 끄기 mute","a":["야고비 위쪽 줄의 **🔊 / 🔇 소리** 버튼 하나로 알림음 · Y코인 알림 · 골 소리 · 스킨 소리를 **한 번에** 꺼요. 🔇이면 다 꺼진 상태예요.","종류별로 끄려면 ⚙️ 설정 → **팝업 · 알림 → 🔊 소리**에서 알림음만, 골 · 스킨 소리만 골라 꺼요.","경기 중 관중 소리 같은 FM 자체 소리는 FM27의 설정에서 바꿔요."]},{"id":"where-window","cat":"use","since":"","q":"야고비 창이 안 보여요 · 어떻게 켜요?","kw":"창 안보임 사라짐 켜기 실행 아이콘 트레이 시계 옆 닫기 x 끄기 자동 실행","a":["- 바탕화면이나 시작 메뉴의 **Yagobi** 아이콘으로 켜요.","- 창의 ✕를 누르면 꺼지지 않고 **시계 옆 아이콘**으로 숨어서 기록을 계속 모아요. 그 아이콘을 누르면 다시 열려요. 완전히 끄려면 아이콘 오른쪽 클릭 → Yagobi 끝내기.","- ⚙️ 설정 → 🔗 FM과 함께 → **FM 켜면 야고비도 켜기**를 켜 두면 FM27을 켤 때 같이 열려요."],"act":[["set:fm","⚙️ FM과 함께 설정 열기"]]},{"id":"connect","cat":"fix","top":true,"since":"","q":"「FM27에 연결하고 있어요」에서 안 넘어가요","kw":"연결 안됨 기다리고 있어요 세이브 인식 대기 화면 무한 로딩 안 넘어감 연결 중","a":["1. FM27에서 커리어를 불러오고, 감독이 **구단을 맡고 있는지** 봐요. 무직이면 읽을 시즌이 없어요.","2. 경기 중이거나 날짜가 넘어가는 중이면 잠깐 기다려요. 게임이 한가할 때 읽어요.","3. 예전에 깐 시즌 결산 모드가 남아 있으면 화면에 그 파일 위치가 나와요. 그 파일을 지우거나 설치 파일을 다시 실행하면 꺼져요.","4. 그래도 그대로면 대기 화면의 **🐞 오류 신고**를 눌러 GitHub 양식으로 보내 주세요."],"act":[["feedback","🐞 오류 신고"]]},{"id":"overlap","cat":"fix","since":"","q":"이름 · 글자가 겹치거나 잘려 보여요","kw":"겹침 겹쳐 잘림 짤림 깨짐 이름 글자 카드 깨져 채팅 잘려 버튼 안보여 최소화 최대화","a":["대부분 **예전 버전에서 고친 문제**예요. 먼저 최신 v{latest}로 업데이트해 주세요.","- 선수 카드가 겹쳐 보임: v5.19.2에서 고침","- 팬 채팅 글이 잘림: v5.21.5에서 고침","- 위쪽 줄 ─ ☐ ✕ 버튼이 안 보임: v5.24.1에서 고침","최신인데도 그렇다면 ⚙️ 설정 → 🎨 화면 → **글자 크기**를 한 단계 줄여 보고, 🐞 피드백으로 화면을 보내 주세요. 지금 화면이 같이 찍혀요."],"act":[["update","⬆ 업데이트 확인"],["set:look","🎨 글자 크기 바꾸기"]]},{"id":"fps","cat":"fix","since":"","q":"경기 중에 게임이 끊겨요 (프레임 드랍)","kw":"끊김 렉 프레임 fps 드랍 느려 버벅 성능 가볍게 무거워 플러그인 모드 BepInEx 원인","a":["1. ⚙️ 설정 → ⚡ **경기 중 성능** → **🪶 가벼움**을 골라요.","2. 원인을 찾고 싶으면 같은 곳의 **경기 중 Live 전체**를 꺼 봐요. 그래도 똑같이 끊기면 야고비 때문이 아니에요.","3. 야고비가 FM 안에서 쓰는 시간은 한 프레임에 0.2 ms도 안 돼요. 테스트에서 다른 플러그인을 모두 끄고 야고비만 남기면 큰 경기장에서도 117 fps가 나왔어요. 다른 BepInEx 플러그인을 쓴다면 하나씩 꺼 보며 어느 것이 무거운지 확인해 보세요.","- FM 3D 그래픽 품질 한 단계 낮추기, Steam 오버레이 · Xbox Game Bar 끄기도 도움이 돼요.","⚡ 경기 중 성능 칸은 FM27이 켜져 있고 야고비와 연결됐을 때 보여요."],"act":[["set:perf","⚡ 경기 중 성능 열기"]]},{"id":"blank","cat":"fix","since":"","q":"야고비 화면이 하얗거나 비어 있어요","kw":"흰 화면 빈 화면 안 나와 adguard 애드가드 광고 차단 백신 검은 화면 로딩","a":["- **AdGuard** 같은 트래픽 필터 프로그램이 화면 파일을 막을 수 있어요. 필터링에서 `Yagobi.exe`와 `msedgewebview2.exe`를 빼 주세요.","- 25초가 지나도 안 뜨면 화면에 **다시 불러오기 · 기록 묶음 만들기** 버튼이 나와요. 기록 묶음을 GitHub 이슈에 올려 주세요."]},{"id":"ctrlf6","cat":"fix","since":"","q":"게임 안에서 Ctrl+F6을 눌러도 결산 창이 안 열려요","kw":"ctrl+f6 결산 창 게임 안 안열려 단축키 시즌 결산","a":["- FM의 **구단 관리 화면(메인 화면)**에서 눌러 보세요.","- 키를 바꿨을 수 있어요. 야고비 창에서 **?**를 누르면 지금 키가 보여요.","- ⚙️ 설정 → 🔗 FM과 함께 → **게임 안 결산 창**이 꺼져 있으면 야고비 창의 기록 화면에서만 봐요."],"act":[["keys","⌨️ 단축키 보기"]]},{"id":"skin-font","cat":"fix","since":"","q":"스킨을 쓰면 게임 안 결산 창 한글이 안 보여요","kw":"스킨 한글 깨짐 글꼴 폰트 네모 grok font","a":["FM27 폴더 `BepInEx\\config\\fm27.seasonrecap.ko.cfg`(AI판은 `fm27.seasonrecap.ko.ai.cfg`)를 메모장으로 열어 `[Panel]` 아래 `Font = system`으로 바꾸고 FM27을 다시 켜요. 최신 버전은 처음부터 `system`이에요."]},{"id":"ai-free","cat":"ai","top":true,"since":"","q":"AI를 무료로 쓰고 싶어요 (Gemini 키 · Ollama)","kw":"ai 무료 공짜 gemini 제미나이 api 키 ollama 올라마 lm studio 로컬 연결 설정 chatgpt claude","a":["AI 글은 **AI판**에서 써요. 기본판이면 「야고비 설치·관리」 → **판 바꾸기**로 바꿔요(기록은 그대로). AI가 없어도 야고비의 다른 기능은 똑같이 다 돼요.","**방법 1. Gemini 무료 API 키** (가장 쉬워요)","1. 구글 계정으로 Google AI Studio(`aistudio.google.com/apikey`)에 들어가 **API 키 만들기**","2. 야고비 ⚙️ 설정 → 🤖 AI · 단축키 → **AI 고르기** → **Gemini (API 키)** 칸에 붙여넣고 시험해요.","무료 한도(하루 · 분당 요청 수)가 있어요. 한도를 넘으면 그날은 기본 글이 나와요.","**방법 2. 내 PC에서 돌리는 AI** (인터넷 · 키 없이)","- **Ollama**나 **LM Studio**를 깔고 모델을 하나 받은 뒤, AI 고르기에서 그 칸을 골라요. 무료지만 PC 사양(그래픽 카드 메모리)을 많이 써요.","Gemini CLI의 구글 로그인 방식은 지금 막혀 있어서 API 키를 추천해요."],"act":[["ai","🤖 AI 고르기 열기"]]},{"id":"gamepass","cat":"start","since":"","q":"게임패스(Xbox 앱) FM27에서도 돼요?","kw":"게임패스 game pass xbox 엑박 마이크로소프트 스토어 xboxgames content","a":["공식으로 확인한 건 **Steam판**이에요. 게임패스판은 설치할 때 **게임 폴더를 직접 고르면** 쓰는 분들이 있어요.","1. 설치 화면에서 게임 폴더를 못 찾으면 폴더 고르기를 눌러요.","2. `X:\\XboxGames\\Football Manager 27\\Content` (`fm.exe`가 있는 폴더, X는 설치한 드라이브)를 골라요.","안 되면 🐞 피드백이나 GitHub 이슈로 알려 주세요. 게임패스 지원을 다듬는 데 큰 도움이 돼요."]},{"id":"save-safe","cat":"data","top":true,"since":"6.0.0","q":"야고비가 내 세이브를 망가뜨리지 않나요? 치트 아닌가요?","kw":"세이브 안전 망가 깨짐 손상 치트 핵 불법 밴 에디터 능력치 수정 쓰기 읽기 건드려 메모리 업데이트 27.2","a":["**선수 능력치 · 잠재력 · 돈 · 경기 결과는 바꾸지 않아요. 메모리 수정도 안 해요.** FM 세이브 파일도 열거나 고치지 않고, 기록은 야고비 저장소에 따로 써요.","- 기본 상태에서는 **화면에 보이는 값만** 읽어요. 숨은 CA/PA는 설정에서 직접 켰을 때만 보여요 (기본 꺼짐).","- **FM에 대신 눌러 주는 것**: 계속 진행 · 일시정지, 그리고 실험 기능을 켰을 때의 훈련 ⚡ 적용 · 교체. 전부 감독이 FM에서 직접 할 수 있는 일이에요.","- **FM이 업데이트되면**: 야고비가 쓰는 부분을 먼저 확인하고, 그동안은 위쪽에 ⏸️ **기록 잠시 멈춤**이 떠요. 화면은 그대로 보이고 기록 · Y코인은 확인이 끝나면 한꺼번에 저장돼요.","기록이 걱정되면 [[records]]"]},{"id":"records","cat":"data","top":true,"since":"","q":"기록은 어디에 저장돼요? 다른 PC로 옮길 수 있어요?","kw":"기록 저장 위치 어디 백업 복원 다른 pc 옮기기 이사 y코인 카드 업적 날아감 사라짐 세이브","a":["야고비 기록(Y코인 · 카드 · 업적 · 기록실)은 **이 PC의 야고비 저장소**(`%LOCALAPPDATA%\\Yagobi`)에 있어요. 업데이트해도 그대로예요.","- **자동 백업**: 세이브마다 새 시즌이 되면 `문서\\Sports Interactive\\Football Manager 27\\야고비 백업`에 한 벌씩 저장돼요.","- **시즌 결산 파일**: `문서\\Sports Interactive\\Football Manager 27\\SeasonReviews-KO`","- **다른 PC로**: 🔧 도구 → **💾 기록 백업**에서 파일 하나로 내보내고, 새 PC 야고비에서 그 파일로 되살려요.","FM 세이브 파일 자체는 야고비가 건드리지 않아요."],"act":[["backup","💾 기록 백업 열기"]]},{"id":"report","cat":"fix","since":"5.25.6","q":"버그나 불편한 점을 알리고 싶어요","kw":"제보 버그 신고 피드백 문의 질문 건의 제안 이슈 github 로그","a":["야고비 위쪽 **🐞 오류 신고**를 누르면 기록 파일(zip)을 `문서\\야고비 오류 신고`에 만들고, 내용이 채워진 GitHub 신고 양식을 열어요. 사용자 이름 · PC 이름 · 키 같은 개인 정보는 가려요.","양식에 몇 줄 적고 그 zip을 끌어다 붙이면 끝이에요. FM코리아 댓글에 올려 주셔도 돼요.","FM이 안 켜지거나 튕길 때는 FM 없이 뜨는 야고비 화면의 **🐞 오류 신고**로 똑같이 만들 수 있어요."],"act":[["feedback","🐞 오류 신고"]]},{"id":"replay","cat":"use","since":"6.0.0","q":"명경기를 FM에서 다시 볼 수 있어요?","kw":"다시보기 리플레이 하이라이트 명경기 저장 경기 영상 replay","a":["야고비는 경기 영상을 저장하지 않아요. 다시 보기는 **FM이 저장해 둔 경기만** 돼요.","- FM은 경기 하이라이트를 **저장한 경기**만 나중에 다시 보여 줘요. 남기고 싶은 경기는 경기가 끝난 직후 FM 화면에서 하이라이트를 저장해 두세요.","- 저장한 하이라이트는 FM 안의 그 경기 화면(일정 · 결과에서 경기를 눌렀을 때)에서 열 수 있어요.","- 야고비 **클럽하우스 › 신문 › 징크스 · 명경기**에서 그 경기에 ✏️ 내 메모를 남겨 두면 어떤 경기였는지 잊지 않아요. 메모는 기록 백업에 같이 들어가요."]},{"id":"photos","cat":"fix","since":"","q":"선수 사진 · 구단 로고가 안 나와요","kw":"사진 얼굴 로고 그래픽 팩 안나와 엠블럼 facepack logo","a":["야고비에는 사진과 로고가 들어 있지 않아요. **내 PC에 깐 그래픽 팩**(얼굴 · 로고)에서 찾아 보여 줘요. 팩이 없으면 이름과 기록만 나와요.","- 로고 팩은 보통 `문서\\Sports Interactive\\Football Manager 27\\graphics\\logos`에서 자동으로 읽어요.","- 다른 곳에 깔았으면 「야고비 설치·관리」 설치 화면에서 로고 폴더를 고를 수 있어요."]}]};
  /*END-FAQ-DATA*/
  var FAQ_URL = 'https://github.com/YagoBi123/FM27-Season-Recap-KR/blob/main/FAQ.md';
  var H = { ov: null, cat: 'all', q: '', open: null };

  function css() {
    if (document.getElementById('hp-css')) return;
    var s = document.createElement('style'); s.id = 'hp-css';
    s.textContent = ''
      + '.hp-box{width:min(820px,100%);height:min(780px,calc(100vh - 40px));padding:22px 24px 18px;display:flex;flex-direction:column;gap:12px;overflow:hidden}.hp-list{flex:1}'
      + '.hp-hd{display:flex;flex-direction:column;gap:2px;padding-right:44px}.hp-hd h2{margin:0;font-size:20px;color:var(--ink)}'
      + '.hp-hd small{color:var(--muted);font-size:12px}.hp-kick{color:rgba(var(--acc-rgb),1);font-size:12px;font-weight:800;letter-spacing:.02em}'
      + '.hp-q{display:flex;align-items:center;gap:8px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:var(--soft)}'
      + '.hp-q:focus-within{border-color:rgba(var(--acc-rgb),.8)}.hp-q i{font-style:normal}'
      + '.hp-q input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:inherit;font-size:14px}'
      + '.hp-cats{display:flex;flex-wrap:wrap;gap:6px}.hp-cats button{padding:5px 11px;border-radius:999px;border:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}'
      + '.hp-cats button.on{color:var(--ink);border-color:rgba(var(--acc-rgb),.8);background:rgba(var(--acc-rgb),.14)}'
      + '.hp-list{overflow:auto;display:flex;flex-direction:column;gap:6px;padding-right:4px;min-height:120px}'
      + '.hp-it{border:1px solid var(--line);border-radius:10px;background:var(--soft)}.hp-it[open]{border-color:rgba(var(--acc-rgb),.55)}'
      + '.hp-it summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:10px 12px;color:var(--ink);font-weight:700;font-size:14px}'
      + '.hp-it summary::-webkit-details-marker{display:none}.hp-it summary::after{content:"›";margin-left:auto;color:var(--muted);transition:transform .15s}.hp-it[open] summary::after{transform:rotate(90deg)}'
      + '.hp-it summary em{font-style:normal;font-size:11px;font-weight:700;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:1px 7px;white-space:nowrap}'
      + '.hp-a{padding:0 14px 12px 14px;color:var(--ink);font-size:13.5px;line-height:1.6;max-width:72ch}.hp-a p{margin:6px 0}.hp-a ol,.hp-a ul{margin:6px 0;padding-left:20px}.hp-a li{margin:3px 0}'
      + '.hp-a code{font-size:12px;padding:1px 5px;border-radius:5px;background:rgba(var(--uin24r, 127, 127, 127), .16);overflow-wrap:anywhere}'
      + '.hp-acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.hp-acts button{padding:6px 11px;border-radius:8px;border:1px solid rgba(var(--acc-rgb),.7);background:rgba(var(--acc-rgb),.12);color:var(--ink);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}'
      + '.hp-acts button:hover{background:rgba(var(--acc-rgb),.26)}.hp-ver{color:var(--muted);font-size:11.5px;margin-top:6px}'
      + '.hp-ref{color:rgba(var(--acc-rgb),1);font-weight:700;text-decoration:underline}.hp-none{color:var(--muted);font-size:13px;padding:14px 4px}.hp-old{color:var(--ink);font-weight:700}.hp-old button{margin-left:6px;padding:2px 9px;border-radius:999px;border:1px solid rgba(var(--acc-rgb),.8);background:rgba(var(--acc-rgb),.14);color:var(--ink);font:inherit;font-size:11.5px;cursor:pointer}'
      + '.hp-ft{display:flex;flex-wrap:wrap;align-items:center;gap:8px;border-top:1px solid var(--line);padding-top:10px;color:var(--muted);font-size:12.5px}'
      + '.hp-ft button{padding:5px 10px;border-radius:8px;border:1px solid var(--line);background:transparent;color:var(--ink);font:inherit;font-size:12.5px;cursor:pointer}.hp-ft .hp-sp{margin-left:auto}';
    document.head.appendChild(s);
  }
  function inl(t) {
    return esc(t).replace(/\{latest\}/g, esc(FAQ.latest)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[\[([a-z0-9-]+)\]\]/g, function (x, id) { var it = FAQ.items.filter(function (y) { return y.id === id; })[0]; return it ? '<a href="#" class="hp-ref" data-hpgo="' + id + '">→ ' + esc(it.q) + '</a>' : ''; });
  }
  // answer lines: "1. " numbered, "- " bullet, anything else a paragraph
  function body(lines) {
    var h = '', list = '';
    var close = function () { if (list) { h += '</' + list + '>'; list = ''; } };
    lines.forEach(function (l) {
      var m = /^(\d+)\.\s+(.*)$/.exec(l), b = /^-\s+(.*)$/.exec(l), want = m ? 'ol' : b ? 'ul' : '';
      if (want !== list) { close(); if (want) { h += '<' + want + '>'; list = want; } }
      h += want ? '<li>' + inl(m ? m[2] : b[1]) + '</li>' : '<p>' + inl(l) + '</p>';
    });
    close(); return h;
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ''); }
  function hay(it) { return it._h || (it._h = norm(it.q + ' ' + it.kw + ' ' + it.a.join(' '))); }
  function shown() {
    var toks = H.q.toLowerCase().split(/\s+/).filter(Boolean).map(norm);
    var L = FAQ.items.filter(function (it) {
      if (!toks.length && H.cat !== 'all' && it.cat !== H.cat) return false;
      return toks.every(function (t) { return hay(it).indexOf(t) >= 0; });
    });
    if (!toks.length && H.cat === 'all') L = L.filter(function (x) { return x.top; }).concat(L.filter(function (x) { return !x.top; }));
    return L;
  }
  function draw() {
    var ov = H.ov; if (!ov) return;
    var cats = [['all', '⭐', '자주 묻는 것']].concat(FAQ.cats);
    ov.querySelector('.hp-cats').innerHTML = cats.map(function (c) { return '<button type="button" data-hpcat="' + c[0] + '" class="' + (H.cat === c[0] && !H.q ? 'on' : '') + '">' + c[1] + ' ' + esc(c[2]) + '</button>'; }).join('');
    var L = shown();
    ov.querySelector('.hp-list').innerHTML = L.length ? L.map(function (it) {
      return '<details class="hp-it" data-hpid="' + it.id + '"' + (H.open === it.id || (H.q && L.length === 1) ? ' open' : '') + '><summary>' + esc(it.q) + (it.since ? '<em>v' + esc(it.since) + '부터</em>' : '') + '</summary><div class="hp-a">' + body(it.a)
        + (it.act && it.act.length ? '<div class="hp-acts">' + it.act.map(function (a) { return '<button type="button" data-hpact="' + a[0] + '"' + (a[0] === 'ai' ? ' data-aisetup=""' : '') + '>' + esc(a[1]) + '</button>'; }).join('') + '</div>' : '')
        + '<div class="hp-ver">최신 v' + esc(FAQ.latest) + ' 기준' + (it.since ? ' · v' + esc(it.since) + '부터 이렇게 돼요' : '') + '</div></div></details>';
    }).join('') : '<p class="hp-none">찾는 답이 없어요. 다른 말로 찾아보거나 아래 🐞 피드백으로 물어봐 주세요.</p>';
    if (H.open) { var o = ov.querySelector('[data-hpid="' + H.open + '"]'); if (o && o.scrollIntoView) o.scrollIntoView({ block: 'nearest' }); }
  }
  function older(a, b) { var x = String(a).split('.'), y = String(b).split('.'); for (var i = 0; i < 3; i++) { var p = +x[i] || 0, q = +y[i] || 0; if (p !== q) return p < q; } return false; }
  function ver() { try { var d = Y.data && Y.data() || {}, v = d.mod && (d.mod.version || d.mod); return typeof v === 'string' ? v : ''; } catch (e) { return ''; } }
  function close() { if (!H.ov) return; H.ov.remove(); H.ov = null; document.removeEventListener('keydown', onKey, true); }
  function onKey(e) { if (e.key === 'Escape' && H.ov) { e.preventDefault(); e.stopPropagation(); if (H.q) { H.q = ''; H.ov.querySelector('.hp-q input').value = ''; draw(); } else close(); } }
  function click(id) { var b = document.getElementById(id); if (b) { b.click(); return true; } return false; }
  function act(k) {
    if (k === 'ai') { close(); return; }   // the page-wide [data-aisetup] listener opens AI 고르기
    close();
    if (k === 'del') { if (!click('delBtn')) click('footDel'); }
    else if (k === 'update') click('verPill');
    else if (k === 'feedback') click('fbBtn');
    else if (k === 'backup') click('backupBtn');
    else if (k === 'keys') { if (Y.openKeys) Y.openKeys(); }
    else if (k.indexOf('set:') === 0 && Y.openSettings) Y.openSettings(k.slice(4));
  }
  function open(topic) {
    css(); close();
    H.cat = 'all'; H.q = ''; H.open = topic && FAQ.items.some(function (x) { return x.id === topic; }) ? topic : null;
    var v = ver();
    var ov = Y.el('<div class="tw-ov hp-ov"><div class="tw-box hp-box" role="dialog" aria-label="도움말"><button type="button" class="tw-x" aria-label="닫기">✕</button>'
      + '<div class="hp-hd"><span class="hp-kick">❓ 도움말</span><h2>자주 묻는 질문</h2><small>최신 v' + esc(FAQ.latest) + ' 기준' + (v ? ' · 지금 쓰는 버전 v' + esc(v) : '') + (v && older(v, FAQ.latest) ? ' <span class="hp-old">· 업데이트하면 고쳐진 문제가 많아요<button type="button" data-hpact="update">⬆ 업데이트</button></span>' : '') + '</small></div>'
      + '<label class="hp-q"><i>🔎</i><input type="search" placeholder="궁금한 것 찾기 · 삭제, 소리, 채팅 옮기기, AI…" autocomplete="off"></label>'
      + '<div class="hp-cats"></div><div class="hp-list"></div>'
      + '<div class="hp-ft"><span>답이 없으면</span><button type="button" data-hpact="feedback">🐞 피드백으로 물어보기</button><button type="button" class="hp-sp" data-hpgh="1">GitHub에서 보기 ↗</button></div></div></div>').firstChild;
    document.body.appendChild(ov); H.ov = ov;
    var q = ov.querySelector('.hp-q input');
    q.oninput = function () { H.q = q.value.trim(); H.open = null; draw(); };
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.tw-x')) return close();
      var c = e.target.closest('[data-hpcat]'); if (c) { H.cat = c.getAttribute('data-hpcat'); H.q = ''; q.value = ''; H.open = null; return draw(); }
      var g = e.target.closest('[data-hpgo]'); if (g) { e.preventDefault(); H.q = ''; q.value = ''; H.cat = 'all'; H.open = g.getAttribute('data-hpgo'); return draw(); }
      var a = e.target.closest('[data-hpact]'); if (a) return act(a.getAttribute('data-hpact'));
      if (e.target.closest('[data-hpgh]')) window.open(FAQ_URL + (H.open ? '#' + H.open : ''), '_blank');
    });
    ov.addEventListener('toggle', function (e) { var d = e.target; if (d && d.open && d.getAttribute) H.open = d.getAttribute('data-hpid'); }, true);
    document.addEventListener('keydown', onKey, true);
    draw();
    if (!H.open) setTimeout(function () { try { q.focus(); } catch (e) { } }, 30);
  }
  Y.mods.help = { open: open, close: close, items: function () { return FAQ.items; } };
})();
