set -e
L=/home/claude/src_ai/SeasonRecapAI/live
cp /tmp/claude-0/scout/app.js.bak $L/app.js; cp /tmp/claude-0/scout/index.html.bak $L/index.html
cd $L && python3 /tmp/claude-0/scout/apply.py && node --check app.js && echo "funcs $(grep -c "^  function \|^    function " app.js)" && python3 /tmp/theme.py >/dev/null
for t in /home/claude/src/SeasonRecap/live /home/claude/work/livetest; do cp $L/app.js $L/app.css $L/index.html $t/; done
curl -s -o /dev/null -w "server %{http_code}\n" http://127.0.0.1:27027/ || (cd /home/claude/work/livetest && (setsid nohup python3 server.py 27027 season x >/tmp/srv.log 2>&1 &); sleep 2)
