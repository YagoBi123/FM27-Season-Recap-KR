#!/bin/bash
# Before every commit: copies the working trees and the CSS sources back into the repository.
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"
cp -a /home/claude/src_ai/. "$R/ai/"; cp -a /home/claude/src/. "$R/basic/"
cp /tmp/post57.css /tmp/app.css.pre57 /tmp/theme.py /tmp/runall.sh "$R/dev/tmp/"
cp /tmp/rc/*.py "$R/dev/tmp/rc/" 2>/dev/null || true
echo synced
