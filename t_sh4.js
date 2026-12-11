// Tests for what the practice machine gained for Level 4 of the Linux course:
// arrays, getopts, trap and mktemp, errors sent to stderr, and the commands for looking after a machine.
// Run: node t_sh4.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-sh.js', 'utf8'), c);
let pass = 0, fail = 0;
function t(name, code, want, setup, world) {
  const r = c.LOOP_SH.run(code, { world: world || 'sh', setup: setup || '' });
  const got = r.runs.map(x => x.out).filter(x => x !== '').join('\n');
  if (got === want) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(got)); }
}
const script = (name, body) => 'cat > ' + name + " << 'EOF'\n" + body + '\nEOF\nchmod +x ' + name + '\n';

/* ── arrays ── */
t('array and its first item', 'fruit=(apple pear plum)\necho $fruit\necho ${fruit[1]}', 'apple\npear');
t('all items, and how many', 'fruit=(apple pear plum)\necho "${fruit[@]}"\necho ${#fruit[@]}', 'apple pear plum\n3');
t('quoted items stay whole', 'names=("Ada Lovelace" "Alan Turing")\nfor n in "${names[@]}"; do echo "[$n]"; done', '[Ada Lovelace]\n[Alan Turing]');
t('unquoted items split', 'names=("Ada Lovelace" "Alan Turing")\nfor n in ${names[@]}; do echo "[$n]"; done', '[Ada]\n[Lovelace]\n[Alan]\n[Turing]');
t('append', 'a=(one)\na+=(two three)\necho "${a[@]}" ${#a[@]}', 'one two three 3');
t('set one item', 'a=(x y z)\na[1]=Y\necho "${a[@]}"', 'x Y z');
t('index from a variable', 'a=(x y z)\ni=2\necho ${a[$i]} ${a[i]} ${a[-1]}', 'z z z');
t('empty array', 'a=()\necho ${#a[@]}', '0');
t('spaces inside brackets', 'a=( 1 2 3 )\necho ${#a[@]}', '3');
t('globs fill an array', 'files=(w/*.txt)\necho ${#files[@]} ${files[1]}', '2 w/b.txt', 'mkdir w\necho a > w/a.txt\necho b > w/b.txt');
t('length of one item', 'a=(apple)\necho ${#a[0]}', '5');
t('indices', 'a=(x y z)\necho ${!a[@]}', '0 1 2');
t('slice', 'a=(a b c d e)\necho "${a[@]:1:2}"\nprintf "%s\\n" "${a[@]:3}"', 'b c\nd\ne');
t('unset one item', 'a=(x y z)\nunset "a[1]"\necho "${a[@]}" ${#a[@]}', 'x z 2');
t('sum in a loop', 'nums=(4 8 15)\ntotal=0\nfor n in "${nums[@]}"; do total=$((total + n)); done\necho $total', '27');
t('arrays stay in their script', script('a.sh', 'a=(1 2)\necho ${#a[@]}') + 'a=(9 9 9)\n./a.sh\necho ${#a[@]}', '2\n3');
t('array from a command', 'lines=($(printf "a\\nb\\nc"))\necho ${#lines[@]}', '3');
t('array in an if', 'a=(x)\nif [ ${#a[@]} -gt 0 ]; then echo some; fi', 'some');
t('never closed', 'a=(x y\necho hi', "bash: the list for a is opened with ( and never closed with ). On this practice machine, keep it on one line\nhi");

/* ── getopts ── */
const OPTS = script('opts.sh', 'verbose=no\nout=report.txt\nwhile getopts "vo:" opt; do\n  case $opt in\n    v) verbose=yes ;;\n    o) out=$OPTARG ;;\n    \\?) echo "Usage: opts.sh [-v] [-o file] name..." >&2; exit 2 ;;\n  esac\ndone\nshift $((OPTIND - 1))\necho "verbose=$verbose out=$out rest=$*"');
t('no options', OPTS + './opts.sh a b', 'verbose=no out=report.txt rest=a b');
t('a flag and a value', OPTS + './opts.sh -v -o x.txt a', 'verbose=yes out=x.txt rest=a');
t('grouped, value joined on', OPTS + './opts.sh -vox.txt a', 'verbose=yes out=x.txt rest=a');
t('value straight after', OPTS + './opts.sh -o x.txt -v', 'verbose=yes out=x.txt rest=');
t('an unknown option', OPTS + './opts.sh -z a\necho "code $?"', './opts.sh: illegal option -- z\nUsage: opts.sh [-v] [-o file] name...\ncode 2');
t('a missing value', OPTS + './opts.sh -o', './opts.sh: option requires an argument -- o\nUsage: opts.sh [-v] [-o file] name...');
t('-- ends the options', OPTS + './opts.sh -v -- -o', 'verbose=yes out=report.txt rest=-o');
t('silent mode', script('s.sh', 'while getopts ":a:" o; do\n  case $o in\n    a) echo "a=$OPTARG" ;;\n    :) echo "-$OPTARG needs a value" ;;\n    \\?) echo "no such option: -$OPTARG" ;;\n  esac\ndone') + './s.sh -q -a', 'no such option: -q\n-a needs a value');
t('OPTIND starts at 1', 'echo $OPTIND', '1');

/* ── errors to stderr, and scripts whose errors are kept apart ── */
t('>&2 still shows', 'echo "Something went wrong" >&2', 'Something went wrong');
t('>&2 is hidden by 2>/dev/null', script('w.sh', 'echo "working"\necho "a warning" >&2') + './w.sh 2>/dev/null', 'working');
t('>&2 stays out of a file', script('w.sh', 'echo "working"\necho "a warning" >&2') + './w.sh > out.txt\ncat out.txt', 'a warning\nworking');
t('a script’s errors stay out of a pipe', script('w.sh', 'echo "one"\nls nothing-here\necho "two"') + './w.sh | wc -l', "ls: cannot access 'nothing-here': No such file or directory\n2");
t('2> catches a script’s errors', script('w.sh', 'echo "one"\nls nothing-here') + './w.sh 2> err.txt\ncat err.txt', "one\nls: cannot access 'nothing-here': No such file or directory");
t('order kept on screen', script('w.sh', 'echo "one"\nls nothing-here\necho "two"') + './w.sh', "one\nls: cannot access 'nothing-here': No such file or directory\ntwo");

/* ── trap and mktemp ── */
t('mktemp makes a file', 'tmp=$(mktemp)\necho "$tmp"\n[ -f "$tmp" ] && echo there', '/tmp/tmp.m6pJDJp6mL\nthere');
t('mktemp -d makes a folder', 'd=$(mktemp -d)\n[ -d "$d" ] && echo folder', 'folder');
t('mktemp with a pattern', 'mktemp /tmp/report.XXXX', '/tmp/report.m6pJ');
t('trap EXIT tidies up', script('t.sh', 'tmp=$(mktemp)\ntrap \'rm -f "$tmp"; echo "tidied"\' EXIT\necho "data" > "$tmp"\necho "working"') + './t.sh\nls /tmp | wc -l', 'working\ntidied\n0');
t('trap EXIT after a failure with set -e', script('t.sh', 'set -e\ntrap \'echo "cleaning up"\' EXIT\necho "start"\nfalse\necho "never"') + './t.sh\necho "code $?"', 'start\ncleaning up\ncode 1');
t('trap EXIT after exit 3', script('t.sh', 'trap \'echo bye\' EXIT\nexit 3') + './t.sh\necho "code $?"', 'bye\ncode 3');
t('trap ERR', script('t.sh', 'trap \'echo "a command failed"\' ERR\nls nothing\necho "carried on"') + './t.sh 2>/dev/null', 'a command failed\ncarried on');
t('trap ERR not in an if', script('t.sh', 'trap \'echo "failed"\' ERR\nif ls nothing 2>/dev/null; then echo y; fi\necho done') + './t.sh', 'done');
t('trap - forgets', script('t.sh', 'trap \'echo bye\' EXIT\ntrap - EXIT\necho hi') + './t.sh', 'hi');
t('trap -p lists', 'trap \'echo x\' EXIT\ntrap -p', "trap -- 'echo x' EXIT");
t('a bad signal', 'trap "echo x" NOPE', 'bash: trap: NOPE: invalid signal specification');

/* ── looking after a machine ── */
t('sort -h', 'printf "1.2M big\\n512 small\\n4.0K mid\\n" | sort -h', '512 small\n4.0K mid\n1.2M big');
t('sort -rh', 'printf "1.2M big\\n512 small\\n4.0K mid\\n" | sort -rh', '1.2M big\n4.0K mid\n512 small');
t('sort -h with a name after', 'printf "49\\ttodo.txt\\n8.1K\\tprojects\\n" | sort -rh', '8.1K\tprojects\n49\ttodo.txt');
t('df as it was', 'df -h', 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        98G   41G   52G  45% /\ntmpfs           3.9G     0  3.9G   0% /tmp');
t('df for one disk', 'df -h /', 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/sda1        98G   41G   52G  45% /');
t('a disk filled up', "df -h / | awk 'NR == 2 {print $5}'", '92%', 'sim disk 92');
t('no failed services', 'systemctl --failed', '  UNIT LOAD ACTIVE SUB DESCRIPTION\n\n0 loaded units listed.');
t('a failed service', 'systemctl --failed\nsystemctl is-active backup', '  UNIT           LOAD   ACTIVE SUB    DESCRIPTION\n\u25cf backup.service loaded failed failed Back up the documents\n\nLegend: LOAD   \u2192 Reflects whether the unit definition was properly loaded.\n        ACTIVE \u2192 The high-level unit activation state, i.e. generalization of SUB.\n        SUB    \u2192 The low-level unit activation state, values depend on unit type.\n\n1 loaded units listed.\nfailed', 'sim failed backup');
t('failed, for a script', 'systemctl --failed --plain --no-legend', 'backup.service loaded failed failed Back up the documents', 'sim failed backup');
t('its log', 'journalctl -u backup | tail -1', "Dec 06 06:00:03 loop systemd[1]: backup.service: Failed with result 'exit-code'.", 'sim failed backup');
t('its status', 'systemctl status backup | head -1', '× backup.service - Back up the documents', 'sim failed backup');
t('sed -i.bak', 'echo "old" > f.txt\nsed -i.bak "s/old/new/" f.txt\ncat f.txt f.txt.bak', 'new\nold');
t('man for getopts', 'man getopts | head -1', 'getopts: read a script’s options one at a time, in a while loop');

/* ── $( ) is a shell of its own; sed dividers with a backslash ── */
t('set -e is not set off inside an echo', script('e.sh', 'set -e\necho "got: $(false)"\necho "still here"') + './e.sh', 'got: \nstill here');
t('set -e stops at an assignment that fails', script('e.sh', 'set -euo pipefail\nx=$(cat nothing.txt | wc -l)\necho "never"') + './e.sh\necho "code $?"', 'cat: nothing.txt: No such file or directory\ncode 1');
t('an assignment takes the exit code', 'x=$(false)\necho $?\ny=$(true)\necho $?', '1\n0');
t('exit inside $( ) ends only that', script('e.sh', 'x=$(exit 3)\necho "after, $?"') + './e.sh', 'after, 3');
t('an escaped divider in sed', "echo 2026-12-06 | sed -E 's/^([0-9]{4})-([0-9]{2})-([0-9]{2})/\\3\\/\\2\\/\\1/'", '06/12/2026');
t('an escaped divider in the pattern', "echo 'a/b' | sed 's/\\//-/'", 'a-b');

console.log(pass + ' passed, ' + fail + ' failed');
