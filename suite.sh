#!/bin/bash
# The checks run before a version is published. Run it in the background, and never build while it runs (a build rewrites test.html).
#   ./suite.sh LOG [lesson ids, comma separated: walked right and wrong in full]
# Without ids it walks every lesson right, and every third lesson wrong. It runs as four browsers at once for the walks, then three groups at
# once for everything else, so it takes about an hour rather than several. Each part writes to LOG.parts/ as it goes (watch there); at the end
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
# 2. everything else, in three groups at once
( python3 sweep.py axe 2>&1 | tail -2 | cut -c1-200
  python3 t_rebuild.py all 2>&1 | tail -2 | head -1 | cut -c1-120
  python3 sweep.py monkey 2>&1 | cut -c1-100
  python3 sweep.py store 2>&1 | tail -1 | cut -c1-100
  python3 t_back.py 2>&1 | tail -1
  python3 t_can.py 2>&1 | tail -1
  W "file://$PWD/test_csp1.html" 0 9999 right 47
  W "file://$PWD/test_csp2.html" 0 9999 right 53 ) > "$P/5" 2>&1 &
( for t in e2e_sets.py e2e_opt.py pwa_test.py t_editor.py t_rebuild.py t_wrap.py t_blink.py t_yours.py t_hello.py t_help.py t_project.py; do o=$(python3 $t 2>&1); echo "$t: $(echo "$o" | grep -c '^PASS') pass, $(echo "$o" | grep -c '^FAIL') fail"; echo "$o" | grep '^FAIL' | head -3 | cut -c1-200; done
  python3 layout.py 2>&1 | tail -8 | cut -c1-240 ) > "$P/6" 2>&1 &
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
  for t in check-all.js t_logic.js t_sh.js t_sh2.js t_sh3.js t_sh4.js t_net4.js t_sec4.js t_linux5.js t_net5.js t_sec5.js t_pc4.js t_pc5.js t_cf5.js t_tsql5.js t_rs.js check-rs.js t_it.js check-it.js t_cw.js check-cw.js t_el.js check-el.js t_xl2.js t_xl4.js t_xl5.js t_git.js t_git4.js t_git5.js check-new.js check-git.js check-xl.js check-tsql.js check-cf.js check-blink.js check-spell.js check-choice.js; do [ -f "$t" ] && echo "$t: $(node $t 2>&1 | tail -1 | cut -c1-140)"; done ) > "$P/7" 2>&1 &
wait
cat "$P"/* > "$L"; rm -rf "$P"
echo finished >> "$L"
