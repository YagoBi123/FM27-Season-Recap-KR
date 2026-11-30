cd /home/claude/work/livetest
for t in full edge5 ach many pre mp ach3 v52t cardtest; do echo "=== $t"; cp /tmp/live_keep.json live.json; timeout 300 python3 /tmp/$t.py 2>&1 | grep -v "^\s*-\|waiting\|retrying\|×\|^\s*\^\|File \"/usr" | tail -6; done
cp /tmp/live_keep.json live.json
echo "=== edge"; timeout 300 python3 edge.py 2>&1 | tail -6
echo "=== audit"; timeout 900 python3 /home/claude/work/checks/ui_audit.py 2>&1 | tail -25
cp /tmp/live_keep.json live.json
echo DONE
