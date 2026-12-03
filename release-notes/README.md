# 패치 노트 · 릴리스 설명

패치 노트의 원본은 **`changelog.json` 하나**예요. 여기서 앱 안 🆕 패치 노트, GitHub 릴리스 본문, 커뮤니티 글이 모두 만들어져요.
손으로 `vX.Y.Z.md`나 app.js의 패치 노트를 쓰지 않아요.

## 1. 고친 PR마다: 조각 파일 하나 (모든 스레드)

```
python3 tools/notes.py add fix "골 팝업이 두 번 뜨던 문제" --icon 🎉 --pr 55 --text "경기 중 골 팝업이 가끔 두 번 뜨던 문제를 고쳤어요."
```

`release-notes/next/` 에 파일이 하나 생겨요. 직접 만들어도 돼요.

```
---
type: fix        # new 새 기능 · better 개선 · fix 수정
icon: 🎉         # 이모지 하나 (없으면 종류 아이콘)
title: 골 팝업이 두 번 뜨던 문제   # 32자 이내, 사용자가 보는 말로
pr: 55           # 선택
issue: 32        # 선택 (GitHub 이슈 제보)
only: ai         # 선택 (AI판에만 있는 것)
---
경기 중 골 팝업이 가끔 두 번 뜨던 문제를 고쳤어요.   ← 140자 이내, 한두 문장
```

- 파일마다 따로라 여러 스레드가 동시에 넣어도 충돌이 안 나요.
- 사용자 눈에 안 보이는 변경(테스트, 내부 정리)은 조각을 안 넣어요.
- PR 검사(`notes-check`)가 형식을 확인해요.

## 2. 버전을 낼 때: `cut` 한 번 (릴리스 스레드)

```
python3 tools/notes.py list                 # 들어갈 조각 보기
python3 tools/notes.py cut 5.19.7           # 제목은 자동(앞 3개), --title "..." 로 바꿔도 돼요
```

`cut` 이 하는 일:
- 조각을 모아 `changelog.json` 맨 위에 새 버전으로 넣고 조각 파일을 지워요.
- 버전 번호: 두 `SeasonReview.csproj`, 두 `시작하기.txt`.
- 앱 데이터: `ai|basic/.../live/mod-notes.js` (표시 사이 한 줄).
- `vX.Y.Z.md` · `vX.Y.Z.title.txt` (GitHub 릴리스 본문 · 제목, 지난 패치는 접어서), `community/vX.Y.Z.txt` (커뮤니티 글).
- **공개된 버전만 남겨요**: `latest.txt`보다 높은데 Latest가 안 된 버전(예: v5.19.1)은 새 버전에 접어 넣어요.

그다음은 지금과 같아요: 커밋 → main으로 PR → 머지되면 `release.yml`이 Pre-release → `latest.txt` PR로 Latest.

대규모 업데이트는 `cut 5.20.0 --major --title "..." --intro "..."`. 큰 카드(그림 카드)는 `changelog.json`의 그 버전에 `cards`를 손으로 넣고 `python3 tools/notes.py build`. 대규모 본문을 손으로 쓴 `v5.20.0.md`가 있으면 덮어쓰지 않아요.

## 3. 고친 뒤

- `changelog.json` 을 손으로 고쳤으면 `python3 tools/notes.py build` (앱 데이터) · `python3 tools/notes.py md 5.19.7 --force` (릴리스 본문).
- `python3 tools/notes.py check` 가 PR에서 자동으로 돌아요.

## 앱 안에서

- 업데이트 뒤 처음 켜면 **지난번 본 버전 이후 바뀐 것**을 한 화면에: 버전 여러 개를 한 번에, 🆕 새 기능 · ✨ 개선 · 🛠️ 수정으로 나눠 개수 배지와 함께.
- **전체 기록** 탭: 공개된 버전 목록(왼쪽)과 그 버전의 변경(오른쪽), 종류 필터.
- 위쪽 🆕 패치 노트 버튼에 안 본 버전 수 배지. 앱은 자기 버전보다 새 것은 보여 주지 않아요.

## 파일

- `changelog.json` — 원본 (공개된 버전만)
- `next/*.md` — 다음 버전에 들어갈 조각
- `vX.Y.Z.md`, `vX.Y.Z.title.txt` — 만들어진 릴리스 본문 · 제목 (이게 main에 올라가면 `release.yml`이 Pre-release를 만들어요)
- `community/vX.Y.Z.txt` — 커뮤니티 글
- `_disclaimer.md` — 모든 릴리스 본문 끝에 붙는 안내
- `latest.txt` — Latest로 올릴 버전 (`promote.yml`)
