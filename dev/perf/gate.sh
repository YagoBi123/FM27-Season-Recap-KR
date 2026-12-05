#!/bin/bash
# 야고비 무게 점검 (한 줄 명령). 메이저 패치나 큰 묶음을 내기 전에 돌린다. FM 없이 클라우드/CI에서 돈다.
#   bash dev/perf/gate.sh                 # 마지막 공개 버전(release-notes/latest.txt) vs 지금 작업 트리
#   bash dev/perf/gate.sh v5.21.8 HEAD    # 아무 두 git ref
#   bash dev/perf/gate.sh --quick         # 빠르게(2회, 화면당 12초, 약 14분). 기본은 2회, 30초(약 25분)
#   bash dev/perf/gate.sh --nocases       # 마지막 '경우의 수 점검'(dev/checks/cases, 약 10분) 빼기
# 결과: <out>/report.md (통과/실패 표), result.json. 실패면 exit 1.
set -euo pipefail
R="$(cd "$(dirname "$0")/../.." && pwd)"; P="$R/dev/perf"
ROUNDS=2; SECS=30; OUTD=""; POS=(); CASES=1
while [ $# -gt 0 ]; do case "$1" in
  --quick) ROUNDS=2; SECS=12 ;;
  --rounds) ROUNDS="$2"; shift ;;
  --secs) SECS="$2"; shift ;;
  --out) OUTD="$2"; shift ;;
  --nocases) CASES=0 ;;
  *) POS+=("$1") ;;
esac; shift; done
BASE="${POS[0]:-$(cat "$R/release-notes/latest.txt" 2>/dev/null | tr -d '[:space:]')}"; HEAD="${POS[1]:-WORKTREE}"
[ -n "$BASE" ] || { echo "기준 버전을 못 찾음: bash dev/perf/gate.sh <base-ref> [head-ref]"; exit 2; }
OUTD="${OUTD:-${TMPDIR:-/tmp}/yagobi-gate/$(date +%m%d-%H%M)}"; mkdir -p "$OUTD"
W="$(mktemp -d "${TMPDIR:-/tmp}/ygw.XXXXXX")"

# playwright (cloud containers have it; CI installs it in the workflow)
if ! node -e "require('playwright')" 2>/dev/null; then
  echo "playwright 설치 중…"; (cd "$W" && npm init -y >/dev/null && npm i -s playwright@1 >/dev/null && npx playwright install --with-deps chromium >/dev/null)
  export NODE_PATH="$W/node_modules"
fi

tree() { # <ref|WORKTREE> <dir>
  mkdir -p "$2"
  if [ "$1" = WORKTREE ]; then cp -a "$R/ai/SeasonRecapAI/live/." "$2/"
  else git -C "$R" archive "$1" ai/SeasonRecapAI/live | tar -x -C "$2" --strip-components=3; fi
}
lbl() { if [ "$1" = WORKTREE ]; then echo "작업트리-$(git -C "$R" rev-parse --short HEAD)"; else echo "$1" | tr '/ ' '__'; fi; }
BL="$(lbl "$BASE")"; HL="$(lbl "$HEAD")"; [ "$BL" = "$HL" ] && HL="$HL-new"
tree "$BASE" "$W/base"; tree "$HEAD" "$W/head"
echo "기준: $BL ($(du -sk "$W/base" | cut -f1) KB) · 새 버전: $HL ($(du -sk "$W/head" | cut -f1) KB) · 반복 $ROUNDS · ${SECS}s → $OUTD"

PIDS=()
cleanup() { for p in "${PIDS[@]:-}"; do kill "$p" 2>/dev/null || true; done; }
trap cleanup EXIT
serve() { # <port> <live dir> <run dir>
  mkdir -p "$3"; : > "$3/applog.txt"; python3 "$P/mock/srv.py" "$1" "$2" "$3" >"$3/srv.log" 2>&1 & PIDS+=($!)
  for i in $(seq 1 30); do curl -s -o /dev/null "http://127.0.0.1:$1/api/version" && return 0; sleep 0.3; done; echo "연습 서버가 안 뜸 ($1)"; exit 2
}
serve 27181 "$W/base" "$W/run-base"; serve 27182 "$W/head" "$W/run-head"

echo "1) 실사용 크기 저장소 만들기 (기준 버전으로)"; node "$P/mkseed.js" 27181 "$W/run-base" "$W/seed.json"
for r in $(seq 1 "$ROUNDS"); do
  echo "2) 측정 $r/$ROUNDS: $BL"; : > "$W/run-base/applog.txt"; LIVE_DIR="$W/base" node "$P/measure.js" 27181 "$W/run-base" "$W/seed.json" "$OUTD/$BL.r$r.json" "$SECS"
  echo "   측정 $r/$ROUNDS: $HL"; : > "$W/run-head/applog.txt"; LIVE_DIR="$W/head" node "$P/measure.js" 27182 "$W/run-head" "$W/seed.json" "$OUTD/$HL.r$r.json" "$SECS"
done
echo "3) 비교"
set +e; python3 "$P/compare.py" "$OUTD" "$BL" "$HL"; RC=$?; set -e
if [ "$CASES" = 1 ]; then   # 경우의 수 점검: 경기·시즌·세이브·선수단·대회·코인·카드·업적·팝업·신문·이상한 데이터 (새 버전만)
  echo "4) 경우의 수 점검 (새 버전) → $OUTD/cases/report.md"
  set +e; node "$R/dev/checks/cases/cases.js" "$W/head" --out "$OUTD/cases" --port 27411 | grep -v '^✅'; CRC=${PIPESTATUS[0]}; set -e
  [ "$CRC" = 0 ] || { echo "경우의 수 점검 실패 ($CRC)"; RC=1; }
fi
rm -rf "$W"
exit $RC
