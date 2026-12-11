// Tests for what the practice machine gained for Level 3 of the Linux course:
// functions, case, safer scripts, fuller ${ }, find's tests and actions, xargs, links, diff, PATH, aliases, jobs and services of your own.
// Run: node t_sh3.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-sh.js', 'utf8'), c);
let pass = 0, fail = 0;
function t(name, code, want, setup, world) {
  const r = c.LOOP_SH.run(code, { world: world || 'sh', setup: setup || '' });
  const got = r.runs.map(x => x.out).filter(x => x !== '').join('\n');
  if (got === want) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(got)); }
}
const script = (name, body) => 'cat > ' + name + " << 'EOF'\n" + body + '\nEOF\nchmod +x ' + name + '\n';

/* ── functions ── */
t('function on one line', 'greet() { echo "hi $1"; }\ngreet Ada', 'hi Ada');
t('function over lines', 'greet() {\n  echo "Hello, $1"\n}\ngreet Ada\ngreet Ben', 'Hello, Ada\nHello, Ben');
t('function keyword', 'function greet {\n  echo "hi $1"\n}\ngreet Cy', 'hi Cy');
t('arguments are the function’s own', script('a.sh', 'show() { echo "$# $1"; }\nshow x y z\necho "$# $1"') + './a.sh outer', '3 x\n1 outer');
t('local keeps a name inside', 'n=1\nf() { local n=5; echo $n; }\nf\necho $n', '5\n1');
t('without local it leaks', 'n=1\nf() { n=5; }\nf\necho $n', '5');
t('local outside a function', 'local x=1', 'bash: local: can only be used in a function');
t('return sets the exit code', 'f() { return 3; }\nf\necho $?', '3');
t('a function as a test', 'big() { [ "$1" -gt 100 ]; }\nif big 500; then echo big; else echo small; fi\nif big 5; then echo big; else echo small; fi', 'big\nsmall');
t('return stops the function', 'f() { echo one; return 0; echo two; }\nf', 'one');
t('output can be captured', 'double() { echo $(($1 * 2)); }\nn=$(double 21)\necho "got $n"', 'got 42');
t('"$@" keeps each argument whole', 'count() { local n=0; for a in "$@"; do n=$((n + 1)); done; echo $n; }\ncount a "b c" d', '3');
t('a function calls a function', 'inner() { echo "in $1"; }\nouter() { inner "$1"; inner again; }\nouter first', 'in first\nin again');
t('calling itself', 'down() { if [ "$1" -gt 0 ]; then echo $1; down $(($1 - 1)); fi; }\ndown 3', '3\n2\n1');
t('calling itself for ever is stopped', 'f() { f; }\nf', 'bash: f: the function keeps calling itself and was stopped');
t('output into a file', 'f() { echo line; }\nf > out.txt\ncat out.txt', 'line');
t('a function in a pipe', 'names() { echo b; echo a; }\nnames | sort', 'a\nb');
t('missing ; before }', 'f() { echo hi }\nf', 'bash: the function f is never closed. It needs a } on a line of its own, or after a ; on the same line');
t('functions end with the script', script('a.sh', 'helper() { echo inside; }\nhelper') + './a.sh\nhelper', 'inside\nhelper: command not found');
t('a group of commands', '{ echo a; echo b; } > g.txt\ncat g.txt', 'a\nb');

/* ── case ── */
t('case picks the match', 'x=stop\ncase "$x" in\n  start) echo Starting ;;\n  stop) echo Stopping ;;\nesac', 'Stopping');
t('case with a choice of words', 'for x in stop halt go; do case "$x" in stop|halt) echo "$x: stopping";; *) echo "$x: unknown";; esac; done', 'stop: stopping\nhalt: stopping\ngo: unknown');
t('case falls to *', 'case "zzz" in\n  a) echo A ;;\n  *) echo other ;;\nesac', 'other');
t('case with no match does nothing', 'case "zzz" in\n  a) echo A ;;\nesac\necho "code $?"', 'code 0');
t('case patterns are wildcards', 'for f in a.txt b.log c; do case "$f" in *.txt) echo text;; *.log) echo log;; *) echo other;; esac; done', 'text\nlog\nother');
t('case with letters to choose from', 'for a in y Y n; do case "$a" in [yY]) echo yes;; *) echo no;; esac; done', 'yes\nyes\nno');
t('case stops at the first match', 'case "ab" in a*) echo first ;; *b) echo second ;; esac', 'first');
t('several commands in a choice', 'case x in\n  x)\n    echo one\n    echo two\n    ;;\nesac', 'one\ntwo');
t('an if inside a choice', 'case x in x) if [ -f notes.txt ]; then echo found; fi ;; esac', 'found');
t('case never closed', 'case x in\n  x) echo one ;;', "bash: syntax error: unexpected end of file, with no `esac'");
t('options loop with shift', script('o.sh', 'v=0\nwhile [ $# -gt 0 ]; do\n  case "$1" in\n    -v) v=1 ;;\n    -n) shift; name=$1 ;;\n    *) echo "extra: $1" ;;\n  esac\n  shift\ndone\necho "v=$v name=$name"') + './o.sh -v -n Ada more', 'extra: more\nv=1 name=Ada');
t('shift moves the arguments along', script('s.sh', 'echo "$1 $#"\nshift\necho "$1 $#"\nshift 2\necho "[$1] $#"') + './s.sh a b c', 'a 3\nb 2\n[] 0');

/* ── safer scripts ── */
t('set -e stops at the first failure', script('e.sh', 'set -e\necho one\nls nothing-here\necho two') + './e.sh\necho "code $?"', "one\nls: cannot access 'nothing-here': No such file or directory\ncode 2");
t('without it the script carries on', script('e.sh', 'echo one\nls nothing-here\necho two') + './e.sh', "one\nls: cannot access 'nothing-here': No such file or directory\ntwo");
t('set -e leaves an if alone', script('e.sh', 'set -e\nif [ -f nope ]; then echo yes; fi\necho after') + './e.sh', 'after');
t('set -e leaves || alone', script('e.sh', 'set -e\nls nope 2> /dev/null || echo "not there"\necho after') + './e.sh', 'not there\nafter');
t('set -e leaves && alone', script('e.sh', 'set -e\n[ -f nope ] && echo yes\necho after') + './e.sh', 'after');
t('set -u catches a misspelt name', script('u.sh', 'set -u\nname=Ada\necho "Hello $nmae"\necho after') + './u.sh', './u.sh: line 3: nmae: unbound variable');      // a script stops there, as bash's does
t('pipefail', 'false | true; echo $?\nset -o pipefail\nfalse | true; echo $?', '0\n1');
t('the usual first line', script('h.sh', 'set -euo pipefail\necho fine') + './h.sh', 'fine');
t('bash -x shows each command', script('x.sh', 'n=2\necho "n is $n"') + 'bash -x x.sh', "+ n=2\n+ echo 'n is 2'\nn is 2");
t('set -x inside a script', script('x.sh', 'echo quiet\nset -x\necho loud') + './x.sh', 'quiet\n+ echo loud\nloud');
t('a fallback value', 'echo "${name:-nobody}"\nname=Ada\necho "${name:-nobody}"', 'nobody\nAda');
t('a fallback for an argument', script('d.sh', 'dir=${1:-documents}\nls "$dir" | wc -l') + './d.sh\n./d.sh pictures', '3\n2');
t('stop with a message when missing', script('m.sh', 'file=${1:?give a file name}\necho "using $file"') + './m.sh\n./m.sh a.txt', './m.sh: line 1: 1: give a file name\nusing a.txt');
t('length', 'w=hello\necho ${#w}', '5');
t('trim an ending', 'f=report.txt\necho "${f%.txt}.bak"', 'report.bak');
t('trim a start', 'p=/var/log/app.log\necho "${p##*/}"', 'app.log');
t('longest and shortest', 'f=a.tar.gz\necho "${f%.*} ${f%%.*} ${f#*.} ${f##*.}"', 'a.tar a tar.gz gz');
t('swap text', 'f="my file name"\necho "${f// /_}"\necho "${f/ /_}"', 'my_file_name\nmy_file name');
t('capitals', 'n=ada\necho "${n^^}"', 'ADA');
t('a plain ${ } still works', 'n=5\necho "${n}th"', '5th');

/* ── find ── */
const AGES = 'mkdir logs logs/old\necho a > logs/app.log\necho b > logs/db.log\necho c > logs/old/app.1.log\necho d > logs/old/app.2.log\necho n > logs/readme.txt\ntouch logs/empty.log\nsim age 30 logs/old/app.1.log\nsim age 12 logs/old/app.2.log\nsim age 2 logs/db.log\nsim age 1 logs/app.log logs/empty.log logs/readme.txt logs logs/old\nsim size 3M logs/app.log';
t('older than a week', 'find logs -name "*.log" -mtime +7', 'logs/old/app.1.log\nlogs/old/app.2.log', AGES);
t('changed in the last three days', 'find logs -type f -mtime -3', 'logs/app.log\nlogs/db.log\nlogs/empty.log\nlogs/readme.txt', AGES);
t('big files', 'find logs -size +1M', 'logs/app.log', AGES);
t('this folder only', 'find logs -maxdepth 1 -name "*.log"', 'logs/app.log\nlogs/db.log\nlogs/empty.log', AGES);
t('not', 'find logs -type f -not -name "*.log"', 'logs/readme.txt', AGES);
t('empty', 'find logs -type f -empty', 'logs/empty.log', AGES);
t('ls -l shows the age', 'ls -l logs/old', 'total 8\n-rw-r--r-- 1 sam sam 2 Nov  6 09:15 app.1.log\n-rw-r--r-- 1 sam sam 2 Nov 24 09:15 app.2.log', AGES);
t('ls -lh shows the size', 'ls -lh logs/app.log', '-rw-r--r-- 1 sam sam 3.0M Dec  5 09:15 logs/app.log', AGES);
t('-exec once for each', 'find logs -name "*.txt" -exec wc -l {} \\;', '1 logs/readme.txt', AGES);
t('-exec with every name at once', 'find logs/old -type f -exec ls {} +', 'logs/old/app.1.log\nlogs/old/app.2.log', AGES);
t('-exec changes things', 'find logs -name "*.log" -mtime +7 -exec rm {} \\;\nfind logs/old', 'logs/old', AGES);
t('-exec without its ending', 'find logs -name "*.log" -exec rm {}', "find: missing argument to `-exec'. The command ends with \\; (or + to hand over every name at once), like this: -exec rm {} \\;", AGES);
t('-delete', 'find logs -name "*.log" -mtime +7 -delete\nfind logs -type f | wc -l', '4', AGES);
t('-delete leaves a full folder', 'find logs -name old -delete', "find: cannot delete 'logs/old': Directory not empty", AGES);
t('-print with -exec', 'find logs -name "*.txt" -print -exec echo found {} \\;', 'logs/readme.txt\nfound logs/readme.txt', AGES);
t('touch makes a file new again', 'touch logs/old/app.1.log\nfind logs -mtime +7', 'logs/old/app.2.log', AGES);
t('writing makes a file new again', 'echo more >> logs/old/app.1.log\nfind logs -mtime +7', 'logs/old/app.2.log', AGES);

/* ── xargs ── */
t('xargs hands names to a command', 'ls *.txt | xargs wc -l', ' 3 notes.txt\n 3 todo.txt\n 6 total');
t('xargs one at a time', 'ls *.txt | xargs -n 1 echo file:', 'file: notes.txt\nfile: todo.txt');
t('xargs with a placeholder', 'ls *.txt | xargs -I {} cp {} {}.bak\nls -1 *.bak', 'notes.txt.bak\ntodo.txt.bak');
t('find into xargs', 'find documents -name "*.txt" | xargs grep -l Jo', 'documents/letter.txt');
t('xargs with nothing does nothing', 'find . -name "*.zzz" | xargs rm\necho "code $?"', 'code 0');

/* ── links ── */
t('a link reads as its target', 'ln -s notes.txt n2\nhead -1 n2', 'Buy milk');
t('ls -l shows where it points', 'ln -s notes.txt n2\nls -l n2', 'lrwxrwxrwx 1 sam sam 9 Dec  6 10:30 n2 -> notes.txt');
t('writing through a link', 'ln -s notes.txt n2\necho more >> n2\ntail -1 notes.txt', 'more');
t('removing a link leaves the file', 'ln -s notes.txt n2\nrm n2\nls -1 *.txt', 'notes.txt\ntodo.txt');
t('removing the file leaves the link dangling', 'ln -s notes.txt n2\nrm notes.txt\ncat n2', 'cat: n2: No such file or directory');
t('a link to a folder', 'ln -s documents docs\nls -1 docs', 'budget.csv\nletter.txt\nreport.txt');
t('cd through a link', 'ln -s documents docs\ncd docs\npwd\nls | wc -l', '/home/sam/docs\n3');
t('rm on a link to a folder removes only the link', 'ln -s documents docs\nrm docs\nls documents | wc -l', '3');
t('readlink', 'ln -s documents/report.txt r\nreadlink r', 'documents/report.txt');
t('a link already there', 'ln -s notes.txt n2\nln -s todo.txt n2', "ln: failed to create symbolic link 'n2': File exists");
t('swap a link with -sfn', 'mkdir -p rel/v1 rel/v2\necho one > rel/v1/app\necho two > rel/v2/app\nln -s rel/v1 current\ncat current/app\nln -sfn rel/v2 current\ncat current/app', 'one\ntwo');
t('find links', 'ln -s notes.txt n2\nfind . -maxdepth 1 -type l', './n2');
t('links round in a circle', 'ln -s b a\nln -s a b\ncat a', 'cat: a: Too many levels of symbolic links');
t('a hard link is the same file', 'ln notes.txt same\necho more >> same\ntail -1 notes.txt\nrm notes.txt\ntail -1 same', 'more\nmore');
t('cp -r keeps a link a link', 'mkdir d\nln -s ../notes.txt d/n\ncp -r d e\nls -l e', 'total 0\nlrwxrwxrwx 1 sam sam 12 Dec  6 10:30 n -> ../notes.txt');
t('mv moves the link itself', 'ln -s notes.txt n2\nmv n2 n3\nreadlink n3\nls notes.txt', 'notes.txt\nnotes.txt');

/* ── diff ── */
const TWO = "printf 'a\\nb\\nc\\n' > one\nprintf 'a\\nB\\nc\\nd\\n' > two";
t('diff', 'diff one two\necho "code $?"', '2c2\n< b\n---\n> B\n3a4\n> d\ncode 1', TWO);
t('diff -u', 'diff -u one two', '--- one\t2026-11-28 09:15:00.000000000 +0000\n+++ two\t2026-11-28 09:15:00.000000000 +0000\n@@ -1,3 +1,4 @@\n a\n-b\n+B\n c\n+d', TWO);
t('diff -q', 'diff -q one two', 'Files one and two differ', TWO);
t('diff of the same', 'diff one one\necho "code $?"', 'code 0', TWO);
t('diff with a line gone', 'diff two one', '2c2\n< B\n---\n> b\n4d3\n< d', TWO);
t('diff as a test', 'if diff -q one two > /dev/null; then echo same; else echo changed; fi', 'changed', TWO);

/* ── PATH, aliases, source ── */
const TOOL = "mkdir bin\nprintf '#!/bin/bash\\necho \"hello from my tool\"\\n' > bin/hello\nchmod +x bin/hello";
t('not on PATH yet', 'hello', 'hello: command not found', TOOL);
t('on PATH', 'export PATH="$HOME/bin:$PATH"\nhello\nwhich hello', 'hello from my tool\n/home/sam/bin/hello', TOOL);
t('it must be runnable', 'chmod -x bin/hello\nexport PATH="$HOME/bin:$PATH"\nhello', 'hello: command not found', TOOL);
t('alias', "alias count='wc -l'\ncount notes.txt", '3 notes.txt');
t('alias lists', "alias la='ls -a'\nalias", "alias la='ls -a'");
t('unalias', "alias la='ls -a'\nunalias la\nla", 'la: command not found');
t('source loads a file into this shell', "echo 'greet() { echo \"hi $1\"; }' > lib.sh\nsource lib.sh\ngreet Sam", 'hi Sam');
t('running it instead does not', "echo 'greet() { echo \"hi $1\"; }' > lib.sh\nbash lib.sh\ngreet Sam", 'greet: command not found');
t('the dot is source', "echo 'x=5' > v.sh\n. v.sh\necho $x", '5');
t('.bashrc', 'source ~/.bashrc\ntype ll', "ll is aliased to `ls -l'");
t('type', 'f() { echo; }\ntype f ls cd', 'f is a function\nls is /usr/bin/ls\ncd is a shell builtin');

/* ── jobs and signals ── */
t('a job in the background', 'sleep 300 &\njobs', '[1] 2301\n[1]+  Running                 sleep 300 &');
t('stop a job by its number', 'sleep 300 &\nkill %1\njobs', '[1] 2301\n[1]+  Terminated              sleep 300');
t('kill -9', 'sleep 300 &\nkill -9 %1', '[1] 2301\n[1]+  Killed                  sleep 300');
t('kill by name of signal', 'sleep 300 &\nkill -TERM 2301\nps | grep -c sleep', '[1] 2301\n[1]+  Terminated              sleep 300\n0');
t('two jobs', 'sleep 100 &\nsleep 200 &\njobs', '[1] 2301\n[2] 2308\n[1]-  Running                 sleep 100 &\n[2]+  Running                 sleep 200 &');
t('wait', 'sleep 5 &\nwait\njobs', '[1] 2301\n[1]+  Done                    sleep 5');
t('nohup', 'nohup sleep 500 &\nls nohup.out', "[1] 2301\nnohup: ignoring input and appending output to 'nohup.out'\nnohup.out");
t('no such job', 'kill %3', 'bash: kill: %3: no such job');

/* ── a service of your own ── */
const UNIT = "mkdir site\necho '<h1>Mine</h1>' > site/index.html\nprintf '[Unit]\\nDescription=My site\\n\\n[Service]\\nExecStart=/usr/bin/python3 -m http.server 8080\\nWorkingDirectory=/home/sam/site\\nRestart=always\\n\\n[Install]\\nWantedBy=multi-user.target\\n' > /etc/systemd/system/site.service";
t('systemd has not read the file yet', 'sudo systemctl start site', 'Unit site.service could not be found.\nThere’s a file for it, but systemd hasn’t read it yet: sudo systemctl daemon-reload', UNIT);
t('reload, start, serve', 'sudo systemctl daemon-reload\nsudo systemctl enable --now site\nsystemctl is-active site\nsystemctl is-enabled site\ncurl -s localhost:8080', 'active\nenabled\n<h1>Mine</h1>', UNIT);
t('it listens', 'sudo systemctl daemon-reload\nsudo systemctl start site\nss -tln | grep -c 8080', '1', UNIT);
t('Restart=always brings it back', 'sudo systemctl daemon-reload\nsudo systemctl start site\nsudo kill 3434\nsystemctl is-active site\njournalctl -u site | grep -c "Scheduled restart"', 'active\n1', UNIT);
t('stopping it', 'sudo systemctl daemon-reload\nsudo systemctl start site\nsudo systemctl stop site\ncurl -s localhost:8080\necho "code $?"', 'code 7', UNIT);
t('a bare program name is found in the system’s own folders', "printf '[Service]\\nExecStart=python3 app.py\\n' | sudo tee /etc/systemd/system/ok.service > /dev/null\nsudo systemctl daemon-reload\nsudo systemctl start ok\nsystemctl is-active ok", 'active');
t('a path that is neither a name nor absolute', "printf '[Service]\\nExecStart=./app.py\\n' | sudo tee /etc/systemd/system/bad.service > /dev/null\nsudo systemctl daemon-reload\nsudo systemctl start bad\njournalctl -u bad | head -1", 'Job for bad.service failed because the control process exited with error code.\nSee "systemctl status bad.service" and "journalctl -u bad" for details.\nDec 06 10:30:00 loop systemd[1]: bad.service: Neither a valid executable name nor an absolute path: ./app.py');
t('a bare name that isn’t anywhere', "printf '[Service]\\nExecStart=report.sh\\n' | sudo tee /etc/systemd/system/rep.service > /dev/null\nsudo systemctl daemon-reload\nsudo systemctl start rep 2>/dev/null\njournalctl -u rep | head -1", 'Dec 06 10:30:00 loop systemd[1]: rep.service: Failed to locate executable report.sh: No such file or directory');
t('enable needs an [Install] section', "printf '[Service]\\nExecStart=/usr/bin/sleep 600\\n' | sudo tee /etc/systemd/system/nap.service > /dev/null\nsudo systemctl daemon-reload\nsudo systemctl enable nap", 'The unit files have no installation config (WantedBy=, RequiredBy=, Also=).\nAdd an [Install] section with WantedBy=multi-user.target, then reload.');
t('a script of your own as a service', "printf '#!/bin/bash\\necho run\\n' > job.sh\nchmod +x job.sh\nprintf '[Service]\\nExecStart=/home/sam/job.sh\\n' | sudo tee /etc/systemd/system/job.service > /dev/null\nsudo systemctl daemon-reload\nsudo systemctl start job\nsystemctl is-active job", 'active');

/* ── the old behaviour is unchanged ── */
t('tail from a line', 'tail -n +2 notes.txt', 'Call Jo about Saturday\nFix the bike');
t('tail the last lines', 'tail -n 1 notes.txt\ntail -2 notes.txt | head -1', 'Fix the bike\nCall Jo about Saturday');
t('head all but the last', 'head -n -1 notes.txt', 'Buy milk\nCall Jo about Saturday');
t('grep -x matches whole lines', "printf '6\\n36\\n6\\n1\\n' | grep -vxc 6", '2');
t('ssh hands options on to the far command', 'ssh sam@nas.home ls -l backups | head -1', 'photos-2026-11.tar.gz', 'ssh-keygen -q\nssh-copy-id sam@nas.home');
t('is-active prints its answer and sets the exit code', 'systemctl is-active ssh; echo $?\nsudo systemctl stop cups\nsystemctl is-active cups; echo $?\nsystemctl is-active cups > /dev/null || echo stopped\nsystemctl is-active --quiet ssh && echo running', 'active\n0\ninactive\n3\nstopped\nrunning');
t('a firewall rule that names the caller', 'sudo ufw allow from 192.168.1.0/24 to any port 8080\nsudo ufw enable\nsudo ufw status | tail -1\nsudo ufw delete allow from 192.168.1.0/24 to any port 8080\nsudo ufw status', 'Rules updated\nFirewall is active and enabled on system startup\n8080          ALLOW       192.168.1.0/24\nRule deleted\nStatus: active');
t('checksums checked against a list', 'sha256sum notes.txt todo.txt > sums.txt\nsha256sum -c sums.txt\necho x >> notes.txt\nsha256sum -c sums.txt 2> /dev/null | grep FAILED\nsha256sum -c sums.txt > /dev/null 2>&1; echo $?', 'notes.txt: OK\ntodo.txt: OK\nnotes.txt: FAILED\n1');
t('the checksum warning comes last on the screen', 'sha256sum notes.txt > sums.txt\necho x >> notes.txt\nsha256sum -c sums.txt', 'notes.txt: FAILED\nsha256sum: WARNING: 1 computed checksum did NOT match');
t('grep takes patterns from a file', "printf 'loop.example\\nshop.example\\n' > scope.txt\nprintf 'shop.example\\npay.example\\nloop.example.evil.test\\n' > t.txt\ngrep -xf scope.txt t.txt\ngrep -vxf scope.txt t.txt\ngrep -cf scope.txt t.txt", 'shop.example\npay.example\nloop.example.evil.test\n2');
t('a certificate, read with curl -v', 'curl -vI https://loop.example 2>&1 | grep "subject\\|verify"', '*  subject: CN=loop.example\n*  SSL certificate verify ok.', '', 'sec');
t('an expired certificate stops curl', 'curl -sSI https://news.example; echo "code $?"\ncurl -ksI https://news.example | head -1', 'curl: (60) SSL certificate problem: certificate has expired\ncode 60\nHTTP/2 200', 'sim cert news.example expired', 'sec');
t('the other machine knocks on a port', 'ssh sam@nas.home nc -zv 192.168.1.42 22\nssh sam@nas.home nc -zv 192.168.1.42 8080\nsudo ufw enable > /dev/null\nssh sam@nas.home nc -zv 192.168.1.42 22', 'Connection to 192.168.1.42 22 port [tcp/ssh] succeeded!\nnc: connect to 192.168.1.42 port 8080 (tcp) failed: Connection refused\nnc: connect to 192.168.1.42 port 22 (tcp) timed out: Operation now in progress', 'ssh-keygen -q\nssh-copy-id sam@nas.home', 'net');
t('a route of your own', 'ping -c 1 10.8.0.5 | tail -1\nsudo ip route add 10.8.0.0/24 via 192.168.1.30\nip route get 10.8.0.5\nping -c 1 10.8.0.5 | grep -c "1 received"', '1 packets transmitted, 0 received, 100% packet loss, time 0ms\n10.8.0.5 via 192.168.1.30 dev wlan0 src 192.168.1.42\n1', 'sim net 10.8.0.0/24 via 192.168.1.30\nsim addhost cam.shed 10.8.0.5', 'net');
t('tcpdump replays and filters', "printf '# packet capture\\n10:00:00.1 IP 192.168.1.42.5000 > 192.168.1.1.53: 1+ A? a.example. (30)\\n10:00:00.2 IP 192.168.1.42.5001 > 203.0.113.10.443: Flags [S], seq 1, length 0\\n' > c.pcap\ntcpdump -n -r c.pcap port 53 | wc -l\ntcpdump -n -r c.pcap tcp and dst host 203.0.113.10 | awk '{print $5}'\ntcpdump -n -r c.pcap not udp -c 1 | wc -l", '1\n203.0.113.10.443:\n1', '', 'net');
t('dig asks DNS, whatever the hosts file says', 'ping -c 1 news.example | head -1\ndig +short news.example', 'PING news.example (192.0.2.99) 56(84) bytes of data.\n198.51.100.25', 'echo "192.0.2.99 news.example" >> /etc/hosts', 'net');
t('a semicolon list still works', 'echo a; echo b', 'a\nb');
t('& in the middle of a line', 'sleep 1 & echo hi', 'bash: on this practice machine an & goes at the very end of the line');
t('a bracket in an argument is not a case label', 'echo "(one)" two)', '(one) two)');
t('} as an argument', 'echo }', '}');
/* ── nothing the manual lists may go missing (traceroute and host once did, when a neighbouring command was rewritten) ── */
(() => {
  const run = code => c.LOOP_SH.run(code, { world: 'net' }).runs.map(x => x.out).join('\n');
  const names = run('help').split('\n').slice(1, -1).join(' ').split(/\s+/).filter(Boolean);
  const gone = names.filter(n => n !== 'sudo' && n !== 'bash' && n !== 'sh').filter(n => /not found|No manual entry/.test(run('man ' + n)) || /not found/.test(run('sudo apt install tree cowsay htop net-tools jq wireguard-tools > /dev/null\ntype ' + n)));
  if (names.length > 60 && !gone.length) pass++; else { fail++; console.log('FAIL the manual lists commands that do not exist: ' + gone.join(' ') + ' (' + names.length + ' listed)'); }
  ['traceroute loop.example', 'tracepath loop.example', 'host loop.example'].forEach(cmd => { if (/not found/.test(run(cmd))) { fail++; console.log('FAIL ' + cmd); } else pass++; });
})();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
