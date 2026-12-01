# After editing app.js (AI tree) or /tmp/post57.css: check syntax, rebuild app.css, copy to the basic tree and the practice server.
set -e
L=/home/claude/src_ai/SeasonRecapAI/live
cd $L && node --check app.js && echo "funcs $(grep -c "^  function \|^    function " app.js) bytes $(wc -c < app.js)" && python3 /tmp/theme.py >/dev/null
for t in /home/claude/src/SeasonRecap/live /home/claude/work/livetest; do cp $L/app.js $L/app.css $L/index.html $t/; done
curl -s -o /dev/null -w "server %{http_code}\n" http://127.0.0.1:27027/ || (cd /home/claude/work/livetest && (setsid nohup python3 server.py 27027 season x >/tmp/srv.log 2>&1 &); sleep 2; echo started)
