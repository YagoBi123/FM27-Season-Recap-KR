#!/bin/bash
# 야고비 무게 점검 (한 줄 명령). 메이저 패치나 큰 묶음을 내기 전에 돌린다. FM 없이 클라우드/CI에서 돈다.
#   bash dev/perf/gate.sh                 # 마지막 공개 버전(release-notes/latest.txt) vs 지금 작업 트리
#   bash dev/perf/gate.sh v5.21.8 HEAD    # 아무 두 git ref
#   bash dev/perf/gate.sh --quick         # 빠르게(2회, 화면당 12초, 약 14분). 기본은 2회, 30초(약 25분)
# 결과: <out>/report.md (통과/실패 표), result.json. 실패면 exit 1.
set -euo pipefail
R="$(cd "$(dirname "$0")/../.." && pwd)"; P="$R/dev/perf"
# Standalone parser budget: works on the supplied AI-only tree, with no npm, git, or browser.
if [ "${1:-}" = --entries-only ]; then
  shift
  exec python3 -B "$P/entry_weight.py" "$@"
fi
ROUNDS=2; SECS=30; OUTD=""; POS=(); V6=""; LITE=""; NOSPLIT=""; MIGONLY=""; CASES=1
while [ $# -gt 0 ]; do case "$1" in
  --quick) ROUNDS=2; SECS=12 ;;
  --rounds) ROUNDS="$2"; shift ;;
  --secs) SECS="$2"; shift ;;
  --out) OUTD="$2"; shift ;;
  --v6) V6=1 ;;                 # 새 버전 쪽: 야고비 6 켜고(+ 6 미리보기 안내 끔) dev/v6/split.js 로 나눈 빌드로 잰다
  --lite) V6=1; LITE=1 ;;
  --nosplit) NOSPLIT=1 ;;       # --v6 와 같이: 나누지 않은 빌드로
  --mig-only) MIGONLY=1 ;;
  --nocases) CASES=0 ;;        # 마지막 '경우의 수 점검'(dev/checks/cases, 약 10분) 빼기      # --v6 와 같이: 무게 측정 없이 기록 이사 점검만 (약 10분)
  *) POS+=("$1") ;;
esac; shift; done
BASE="${POS[0]:-$(cat "$R/release-notes/latest.txt" 2>/dev/null | tr -d '[:space:]')}"; HEAD="${POS[1]:-WORKTREE}"
[ -n "$BASE" ] || { echo "기준 버전을 못 찾음: bash dev/perf/gate.sh <base-ref> [head-ref]"; exit 2; }
# ov-lean (Fable so1 FIX-2): overlay/mini windows boot from files generated out of app.js/app.css → they must match
for L in "$R/ai/SeasonRecapAI/live" "$R/basic/SeasonRecap/live"; do node "$R/dev/ov/build.cjs" "$L" --check >/dev/null || { echo "경량 오버레이 파일이 app.js/app.css와 다름: node dev/ov/build.cjs $L"; exit 1; }; done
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
  # slim-v1: measure what players get. A ref from before slim.cjs shipped its comments, so it is measured with them.
  if [ "$1" = WORKTREE ] || git -C "$R" cat-file -e "$1:dev/ov/slim.cjs" 2>/dev/null; then node "$R/dev/ov/slim.cjs" "$2"; fi
  # min-v1: the same for min.cjs (needs esbuild, see there)
  if [ "$1" = WORKTREE ] || git -C "$R" cat-file -e "$1:dev/ov/min.cjs" 2>/dev/null; then node "$R/dev/ov/min.cjs" "$2"; fi
}
lbl() { if [ "$1" = WORKTREE ]; then echo "작업트리-$(git -C "$R" rev-parse --short HEAD)"; else echo "$1" | tr '/ ' '__'; fi; }
BL="$(lbl "$BASE")"; HL="$(lbl "$HEAD")"; [ "$BL" = "$HL" ] && HL="$HL-new"
tree "$BASE" "$W/base"; tree "$HEAD" "$W/head"
HLS=""
if [ -n "$V6" ]; then
  [ -d "$R/dev/v6/node_modules" ] || (cd "$R/dev/v6" && npm i -s >/dev/null)
  [ -n "$NOSPLIT" ] || node "$R/dev/v6/split.js" "$W/head" | tail -1
  HLS='{"yagobi.v6":"1","yagobi.v6.tour":"1"'"${LITE:+,\"yagobi.layout\":\"lite\"}"'}'; HL="$HL-v6${LITE:+lite}${NOSPLIT:+-nosplit}"
fi
echo "기준: $BL ($(du -sk "$W/base" | cut -f1) KB) · 새 버전: $HL ($(du -sk "$W/head" | cut -f1) KB) · 반복 $ROUNDS · ${SECS}s → $OUTD"

# 5) v5 → v6 기록 이사 점검 (--v6 만, jacob 12-05 "v6 넘어갈 때 기록 안전"): 같은 브라우저 프로필에서 기준 빌드 → 새 빌드 → 예전 메뉴로 →
#    기준 빌드로 되돌리기 → 새 빌드 다시. 실제 PC 모양 저장소(익명)는 프로젝트 폴더에 있을 때만 쓰고, 없으면 기준 빌드가 만든 합성 저장소로.
#    dev/checks/migrate/README.md. NOMIG=1 이면 건너뜀.
mig() {
  echo "5) v5 → v6 기록 이사 점검 (기준 $BL → 새 $HL)"
  local FX="${MIG_FIXTURE:-/mnt/project-files/yagobi/migrate/fixtures}" MA=() MRC
  [ -f "$FX/v5-store.json.gz" ] && MA=(--store "$FX/v5-store.json.gz" --live "$FX/live.json")
  node "$R/dev/checks/migrate/mig_test.js" "$W/base" "$W/head" "$OUTD/migrate" "${MA[@]}" | tail -4; MRC=${PIPESTATUS[0]}
  node "$R/dev/checks/migrate/pkid_test.js" "$W/head" 27199 | tail -1 | tee "$OUTD/migrate/pkid.txt"; [ "${PIPESTATUS[0]}" = 0 ] || MRC=1   # pk-id-v1: 창고에 들어간 다른 클럽 새 커리어
  { echo; echo "## v5 → v6 기록 이사 점검: $([ "$MRC" = 0 ] && echo '✅' || echo "❌ $OUTD/migrate/report.md")"; echo "- $(cat "$OUTD/migrate/pkid.txt" 2>/dev/null)"; } >> "$OUTD/report.md"
  [ "$MRC" = 0 ] || RC=1
}
if [ -n "$MIGONLY" ]; then RC=0; : > "$OUTD/report.md"; set +e; mig; rm -rf "$W"; cat "$OUTD/report.md"; exit $RC; fi

PIDS=()
cleanup() { for p in "${PIDS[@]:-}"; do kill "$p" 2>/dev/null || true; done; }
trap cleanup EXIT
serve() { # <port> <live dir> <run dir>
  mkdir -p "$3"; : > "$3/applog.txt"; python3 "$P/mock/srv.py" "$1" "$2" "$3" >"$3/srv.log" 2>&1 & PIDS+=($!)
  for i in $(seq 1 30); do curl -s -o /dev/null "http://127.0.0.1:$1/api/version" && return 0; sleep 0.3; done; echo "연습 서버가 안 뜸 ($1)"; exit 2
}
serve 27181 "$W/base" "$W/run-base"; serve 27182 "$W/head" "$W/run-head"

echo "1) 실사용 크기 저장소"; if [ -n "${YG_SEED:-}" ]; then cp "$YG_SEED" "$W/seed.json"; else node "$P/mkseed.js" 27181 "$W/run-base" "$W/seed.json"; fi
for r in $(seq 1 "$ROUNDS"); do
  echo "2) 측정 $r/$ROUNDS: $BL"; : > "$W/run-base/applog.txt"; LIVE_DIR="$W/base" node "$P/measure.js" 27181 "$W/run-base" "$W/seed.json" "$OUTD/$BL.r$r.json" "$SECS"
  echo "   측정 $r/$ROUNDS: $HL"; : > "$W/run-head/applog.txt"; GATE_LS="$HLS" LIVE_DIR="$W/head" node "$P/measure.js" 27182 "$W/run-head" "$W/seed.json" "$OUTD/$HL.r$r.json" "$SECS"
done
# B4: cold modules are measured once per build, outside the CPU measurement rounds.
echo "B4) 시작 파일·요청 비용"
HOST="$R/ai/SeasonRecapAI/src"
if [ "$HEAD" != WORKTREE ]; then
  mkdir -p "$W/entry-host"
  git -C "$R" archive "$HEAD" ai/SeasonRecapAI/src/SeasonReview/LiveServer.cs ai/SeasonRecapAI/src/Yagobi/Program.cs | tar -x -C "$W/entry-host"
  HOST="$W/entry-host/ai/SeasonRecapAI/src"
fi
python3 -B "$P/entry_weight.py" --live "$W/head" --host "$HOST" --record --out "$OUTD/$HL.parser.json"
node "$P/entry_probe.cjs" 27181 "$W/run-base" "$W/seed.json" "$OUTD/$BL.entry.json"
GATE_LS="$HLS" node "$P/entry_probe.cjs" 27182 "$W/run-head" "$W/seed.json" "$OUTD/$HL.entry.json"
echo "3) 비교"
set +e; YG_REQUIRE_ENTRIES=1 python3 -B "$P/compare.py" "$OUTD" "$BL" "$HL"; RC=$?
# 4) 포메이션 그림 점검 (jacob 12-05 "포메이션 관련은 항상 더블체크"): 새 버전 서버로 dev/checks/formations.py --quick
echo "4) 포메이션 그림 점검 (새 버전)"
PY="${YG_PYTHON:-python3}"
if "$PY" -c 'import playwright, PIL' 2>/dev/null; then
  V6="$V6" LITE="$LITE" "$PY" "$R/dev/checks/formations.py" --quick --jobs 3 --url "http://127.0.0.1:27182/" --out "$OUTD/formations" | tail -12; FRC=${PIPESTATUS[0]}
  { echo; echo "## 포메이션 그림 점검: $([ "$FRC" = 0 ] && echo '✅ 0' || echo "❌ $OUTD/formations/report.md")"; } >> "$OUTD/report.md"
  [ "$FRC" = 0 ] || RC=1
else   # not run is not a pass: say so in the report, but do not call it a drawing error either
  echo "   건너뜀: 파이썬 playwright나 PIL 없음 (python3 -m venv <dir> && <dir>/bin/pip install playwright pillow, 그다음 YG_PYTHON=<dir>/bin/python)"
  { echo; echo "## 포메이션 그림 점검: ⚠ 안 돌림 (파이썬 playwright나 PIL 없음)"; } >> "$OUTD/report.md"
fi
# 5) 같은 이름 함수 두 번 (fn-dup-v1, 12-11): 두 번째가 첫 번째를 덮어써서 조용히 깨짐 (장부 'false', 매치 노트 오류)
python3 "$R/dev/checks/fndup.py" "$W/head" > "$OUTD/fndup.txt"; DRC=$?
{ echo; echo "## 같은 이름 함수 점검: $([ "$DRC" = 0 ] && echo '✅ 0' || echo "❌ $OUTD/fndup.txt")"; } >> "$OUTD/report.md"
[ "$DRC" = 0 ] || RC=1
# 6) 저장공간 가득 (full-storage-v1): localStorage 가 꽉 찬 채로 새 버전을 켜도 기록이 남고 자리가 나는지. 7) 큰 커리어 (big-career-v1): 새 일이 없을 때 앨범과 경기 기록을 통째로 다시 읽고 쓰지 않는지
node "$P/full_storage.cjs" 27182 "$W/run-head" "$W/seed.json" > "$OUTD/full-storage.txt" 2>&1; SRC=$?
LIVE_DIR="$W/head" node "$R/dev/checks/cases/big_career_test.js" > "$OUTD/big-career.txt" 2>&1; BRC=$?
{ echo; echo "## 저장공간 가득 시험: $([ "$SRC" = 0 ] && echo '✅' || echo "❌ $OUTD/full-storage.txt")"; echo; echo "## 큰 커리어 시험: $([ "$BRC" = 0 ] && echo '✅' || echo "❌ $OUTD/big-career.txt")"; } >> "$OUTD/report.md"
[ "$SRC" = 0 ] && [ "$BRC" = 0 ] || RC=1
[ -n "$V6" ] && [ -z "${NOMIG:-}" ] && mig
if [ "$CASES" = 1 ]; then   # 5) 경우의 수 점검: 경기·시즌·세이브·선수단·대회·코인·카드·업적·팝업·신문·이상한 데이터 (새 버전만)
  echo "5) 경우의 수 점검 (새 버전) → $OUTD/cases/report.md"
  node "$R/dev/checks/cases/cases.js" "$W/head" --out "$OUTD/cases" --port 27411 | grep -v '^✅'; CRC=${PIPESTATUS[0]}
  { echo; echo "## 경우의 수 점검: $([ "$CRC" = 0 ] && echo '✅ 0' || echo "❌ $OUTD/cases/report.md")"; } >> "$OUTD/report.md"
  [ "$CRC" = 0 ] || RC=1
fi
set -e
rm -rf "$W"
exit $RC
