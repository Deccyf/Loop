#!/bin/bash
# The checks run before a version is published. Run it in the background, and never build while it runs (a build rewrites test.html).
#   ./suite.sh LOG [lesson ids, comma separated: walked right and wrong in full]
# Every t_*.js and check-*.js in the folder is run, so a new test file needs no line here.
# Without ids it walks every lesson right, and every third lesson wrong. It runs in three rounds, each with several parts at once: the walks,
# then the tests, then the layout and the sweeps. Each part writes to LOG.parts/ as it goes (watch there); at the end
# LOG gets them all in a fixed order, then "finished".
cd "$(dirname "$0")"
export LOOP_URL="${LOOP_URL:-file://$PWD/test.html}"
L="$1"; IDS="$2"; P="$L.parts"; : > "$L"; rm -rf "$P"; mkdir -p "$P"
W() { python3 walk.py "$@" 2>&1 | grep -E '^(FAIL|PASS|console)' | tail -6; }
# 1. the walks, four at once (the last part runs to the end, however many lessons there are)
if [ -n "$IDS" ]; then
  W - "=$IDS" right > "$P/1" & W - "=$IDS" wrong > "$P/2" & W - 0 9999 right 6 > "$P/3" &
else
  W - 0 380 right > "$P/1" & W - 380 760 right > "$P/2" & W - 760 9999 right > "$P/3" & W - 0 9999 wrong 3 > "$P/4" &
fi
wait
# 2. the interface's own tests in two groups, and the engines' tests beside them. Some of these time things, so the machine isn't filled.
T() { for t in "$@"; do o=$(python3 $t 2>&1); echo "$t: $(echo "$o" | grep -c '^PASS') pass, $(echo "$o" | grep -c '^FAIL') fail"; echo "$o" | grep '^FAIL' | head -8 | cut -c1-240; done; }
( T e2e_sets.py e2e_opt.py pwa_test.py t_editor.py t_wrap.py t_blink.py t_sound.py t_help.py t_project.py t_sync.py t_screens.py ) > "$P/5" 2>&1 &
( T t_term.py t_rebuild.py t_yours.py t_hello.py
  python3 t_back.py 2>&1 | tail -1
  python3 t_can.py 2>&1 | tail -1 ) > "$P/6" 2>&1 &
( for c in react next; do [ -f check-rx.py ] && echo "check-rx.py $c: $(python3 check-rx.py $c 2>&1 | tail -1 | cut -c1-160)"; done
  for c in ai ts lua; do [ -f check-py.py ] && echo "check-py.py $c: $(python3 check-py.py $c 2>&1 | tail -1 | cut -c1-160)"; done
  for c in cases-*.json; do [ -f "$c" ] && echo "pycases.py $c: $(python3 pycases.py $c 2>&1 | tail -1 | cut -c1-120)"; done
  for c in cfcases-*.json; do [ -f "$c" ] && echo "cfcases.js $c: $(node cfcases.js $c 2>&1 | tail -1 | cut -c1-120)"; done
  for c in tsqlcases-*.json; do [ -f "$c" ] && echo "tsqlcases.js $c: $(node tsqlcases.js $c 2>&1 | tail -1 | cut -c1-120)"; done
  for c in gitcases-*.json; do [ -f "$c" ] && echo "gitcases.js $c: $(node gitcases.js $c 2>&1 | tail -1 | cut -c1-120)"; done
  for c in xlcases-*.json; do [ -f "$c" ] && echo "xlcases.js $c: $(node xlcases.js $c 2>&1 | tail -1 | cut -c1-120)"; done
  for c in shcases-*.json; do [ -f "$c" ] && echo "shcases.js $c: $(node shcases.js $c 2>&1 | tail -1 | cut -c1-120)"; done
  for c in pccases-*.json; do [ -f "$c" ] && echo "pctry.js $c: $(node pctry.js $c 2>&1 | tail -1 | cut -c1-120)"; done
  for c in rxcases-*.json; do [ -f "$c" ] && echo "rxcases.py $c: $(python3 rxcases.py $c 2>&1 | tail -1 | cut -c1-120)"; done
  for t in check-all.js $(ls t_*.js check-*.js | grep -vx check-all.js); do [ -f "$t" ] && echo "$t: $(node $t 2>&1 | tail -1 | cut -c1-140)"; done ) > "$P/7" 2>&1 &
wait
# 3. what mostly waits on a browser: the layout at each width, the sweeps, and the last walks
for w in 320 360 412; do ( echo "layout $w: $(python3 layout.py $w 2>&1 | tail -8 | cut -c1-240)" ) > "$P/8-$w" 2>&1 & done
( python3 sweep.py axe 2>&1 | tail -2 | cut -c1-200
  python3 sweep.py monkey 2>&1 | cut -c1-100
  python3 sweep.py store 2>&1 | tail -1 | cut -c1-100 ) > "$P/9-a" 2>&1 &
( python3 t_rebuild.py all 2>&1 | tail -2 | head -1 | cut -c1-120
  W "file://$PWD/test_csp1.html" 0 9999 right 47
  W "file://$PWD/test_csp2.html" 0 9999 right 53 ) > "$P/9-b" 2>&1 &
W - "^lx,nw,sc,g,rs,it,ps" right 5 script > "$P/9-c" 2>&1 &      # the terminal courses in the script view: every fifth lesson
wait
cat "$P"/* > "$L"; rm -rf "$P"
echo finished >> "$L"
