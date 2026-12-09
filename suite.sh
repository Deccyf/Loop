#!/bin/bash
# The checks run before a version is published. Run it in the background, and never build while it runs (a build rewrites test.html).
#   ./suite.sh LOG [lesson ids, comma separated: walked right and wrong in full]
# Without ids it walks every lesson right, and every third lesson wrong.
cd "$(dirname "$0")"
L="$1"; IDS="$2"; : > "$L"
if [ -n "$IDS" ]; then
  python3 walk.py - "=$IDS" right 2>&1 | grep -E '^(FAIL|PASS|console)' | tail -6 >> "$L"
  python3 walk.py - "=$IDS" wrong 2>&1 | grep -E '^(FAIL|PASS|console)' | tail -6 >> "$L"
  python3 walk.py - 0 9999 right 6 2>&1 | grep -E '^(FAIL|PASS|console)' | tail -6 >> "$L"
else
  python3 walk.py - 0 9999 right 2>&1 | grep -E '^(FAIL|PASS|console)' | tail -6 >> "$L"
  python3 walk.py - 0 9999 wrong 3 2>&1 | grep -E '^(FAIL|PASS|console)' | tail -6 >> "$L"
fi
python3 sweep.py axe 2>&1 | tail -2 | cut -c1-200 >> "$L"
python3 t_rebuild.py all 2>&1 | tail -2 | head -1 | cut -c1-120 >> "$L"
python3 sweep.py monkey 2>&1 | cut -c1-100 >> "$L"
python3 sweep.py store 2>&1 | tail -1 | cut -c1-100 >> "$L"
for t in e2e_sets.py e2e_opt.py pwa_test.py t_editor.py t_rebuild.py t_wrap.py t_blink.py t_yours.py t_hello.py t_help.py t_project.py; do o=$(python3 $t 2>&1); echo "$t: $(echo "$o" | grep -c '^PASS') pass, $(echo "$o" | grep -c '^FAIL') fail" >> "$L"; done
python3 t_back.py 2>&1 | tail -1 >> "$L"
python3 t_can.py 2>&1 | tail -1 >> "$L"
python3 walk.py file:///home/claude/app/test_csp1.html 0 9999 right 47 2>&1 | grep -E '^(FAIL|PASS|console)' | tail -6 >> "$L"
python3 walk.py file:///home/claude/app/test_csp2.html 0 9999 right 53 2>&1 | grep -E '^(FAIL|PASS|console)' | tail -6 >> "$L"
python3 layout.py 2>&1 | tail -8 | cut -c1-240 >> "$L"
for c in react next; do [ -f check-rx.py ] && echo "check-rx.py $c: $(python3 check-rx.py $c 2>&1 | tail -1 | cut -c1-160)" >> "$L"; done
[ -f check-py.py ] && echo "check-py.py ai: $(python3 check-py.py ai 2>&1 | tail -1 | cut -c1-160)" >> "$L"
[ -f check-py.py ] && echo "check-py.py ts: $(python3 check-py.py ts 2>&1 | tail -1 | cut -c1-160)" >> "$L"
[ -f check-py.py ] && echo "check-py.py lua: $(python3 check-py.py lua 2>&1 | tail -1 | cut -c1-160)" >> "$L"
for c in cases-*.json; do [ -f "$c" ] && echo "pycases.py $c: $(python3 pycases.py $c 2>&1 | tail -1 | cut -c1-120)" >> "$L"; done
for c in cfcases-*.json; do [ -f "$c" ] && echo "cfcases.js $c: $(node cfcases.js $c 2>&1 | tail -1 | cut -c1-120)" >> "$L"; done
for c in tsqlcases-*.json; do [ -f "$c" ] && echo "tsqlcases.js $c: $(node tsqlcases.js $c 2>&1 | tail -1 | cut -c1-120)" >> "$L"; done
for c in gitcases-*.json; do [ -f "$c" ] && echo "gitcases.js $c: $(node gitcases.js $c 2>&1 | tail -1 | cut -c1-120)" >> "$L"; done
for c in xlcases-*.json; do [ -f "$c" ] && echo "xlcases.js $c: $(node xlcases.js $c 2>&1 | tail -1 | cut -c1-120)" >> "$L"; done
for c in shcases-*.json; do [ -f "$c" ] && echo "shcases.js $c: $(node shcases.js $c 2>&1 | tail -1 | cut -c1-120)" >> "$L"; done
for c in pccases-*.json; do [ -f "$c" ] && echo "pctry.js $c: $(node pctry.js $c 2>&1 | tail -1 | cut -c1-120)" >> "$L"; done
for c in rxcases-*.json; do [ -f "$c" ] && echo "rxcases.py $c: $(python3 rxcases.py $c 2>&1 | tail -1 | cut -c1-120)" >> "$L"; done
for t in check-all.js t_logic.js t_sh.js t_sh2.js t_sh3.js t_sh4.js t_net4.js t_sec4.js t_linux5.js t_net5.js t_sec5.js t_pc4.js t_pc5.js t_cf5.js t_tsql5.js t_rs.js check-rs.js t_it.js check-it.js t_cw.js check-cw.js t_el.js check-el.js t_xl2.js t_xl4.js t_xl5.js t_git.js t_git4.js t_git5.js check-new.js check-git.js check-xl.js check-tsql.js check-cf.js check-blink.js check-spell.js check-choice.js; do [ -f "$t" ] && echo "$t: $(node $t 2>&1 | tail -1 | cut -c1-140)" >> "$L"; done
echo finished >> "$L"
