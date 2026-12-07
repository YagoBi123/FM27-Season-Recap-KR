#!/bin/bash
# Rebuilds the working layout the dev scripts expect, from this repository. Run from the repository root.
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p /home/claude/src_ai /home/claude/src /home/claude/work/livetest /home/claude/work/checks /home/claude/out /tmp/rc
cp -a "$R/ai/." /home/claude/src_ai/
cp -a "$R/basic/." /home/claude/src/
cp "$R"/dev/tmp/*.py "$R"/dev/tmp/*.sh "$R"/dev/tmp/app.css.pre57 "$R"/dev/tmp/post57.css "$R"/dev/tmp/live_keep.json /tmp/
cp "$R"/dev/tmp/rc/* /tmp/rc/
cp "$R"/dev/livetest/*.* /home/claude/work/livetest/
cp "$R"/dev/checks/*.py /home/claude/work/checks/
A=/home/claude/src_ai/SeasonRecapAI/live
cp $A/app.css $A/app.js $A/index.html $A/mod-*.js $A/v6-*.css /home/claude/work/livetest/   # cons: v6 화면 점검이 v6 CSS 없이 돌던 것
cp /tmp/live_keep.json /home/claude/work/livetest/live.json
python3 /tmp/theme.py >/dev/null && cmp -s $A/app.css "$R/ai/SeasonRecapAI/live/app.css" && echo "theme pipeline reproduces app.css: OK" || echo "WARNING: generated app.css differs from the repository copy"
(cd /home/claude/work/livetest && (setsid nohup python3 server.py 27027 season x >/tmp/srv.log 2>&1 &)); sleep 2
curl -s -o /dev/null -w "mock server: %{http_code}\n" http://127.0.0.1:27027/
