#!/bin/bash
# copy the ideas-pack mods to the basic tree and the mock server folder
R=/home/user/repo; A=$R/ai/SeasonRecapAI/live; B=$R/basic/SeasonRecap/live
for f in find brief pledge xfer track; do [ -f $A/mod-$f.js ] && cp $A/mod-$f.js $B/ && node --check $A/mod-$f.js; done
cp $A/app.js $A/mod-*.js $A/index.html $A/app.css /home/claude/work/livetest/
cmp -s $A/app.js $B/app.js || echo "WARN app.js differs between trees"
