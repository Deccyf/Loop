// Tests that the practice machine prints what the real tools print, for the things the fact-check of the Linux course found
// different (December 2026). Each was compared with GNU coreutils 9.4, bash 5.2, tree 2.1.1 and systemd 255, as on Ubuntu 24.04.
// Run: node t_sh5.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-sh.js', 'utf8'), c);
let pass = 0, fail = 0;
function t(name, code, want, setup) {
  const r = c.LOOP_SH.run(code, { world: 'sh', setup: setup || '' });
  const got = r.runs.map(x => x.out).filter(x => x !== '').join('\n');
  if (got === want) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(got)); }
}
const script = (name, body) => 'cat > ' + name + " << 'EOF'\n" + body + '\nEOF\nchmod +x ' + name + '\n';

/* ── head and tail ── */
t('head: a missing file', 'head -n 5 report.txt', "head: cannot open 'report.txt' for reading: No such file or directory");
t('tail: a missing file', 'tail nofile', "tail: cannot open 'nofile' for reading: No such file or directory");
t('head: a folder', 'head documents', "head: error reading 'documents': Is a directory");
t('head: two files get headings', 'head -n 1 notes.txt todo.txt', '==> notes.txt <==\nBuy milk\n\n==> todo.txt <==\nwater the plants');
t('tail: carries on past a missing file', 'tail -n 1 nofile notes.txt', "tail: cannot open 'nofile' for reading: No such file or directory\n==> notes.txt <==\nFix the bike");
t('head: one file, no heading', 'head -n 1 notes.txt', 'Buy milk');

/* ── wc ── */
t('wc: carries on past a missing file', 'wc -l my notes.txt', 'wc: my: No such file or directory\n 3 notes.txt\n 3 total');
t('wc: one count of one file is not padded', 'wc -l notes.txt', '3 notes.txt');
t('wc: as wide as the total size has digits', 'wc notes.txt', ' 3  9 45 notes.txt');
t('wc: two files', 'wc -l notes.txt todo.txt', ' 3 notes.txt\n 3 todo.txt\n 6 total');
t('wc: from a pipe, seven wide', 'cat notes.txt | wc', '      3       9      45');
t('wc: one count from a pipe', 'cat notes.txt | wc -l', '3');
t('wc -l counts line endings', 'printf "a\\nb" | wc -l', '1');

/* ── sort, less and more ── */
t('sort: a missing file', 'sort nofile', 'sort: cannot read: nofile: No such file or directory');
t('sort: a folder', 'sort documents', 'sort: read failed: documents: Is a directory');
t('less: a missing file', 'less nofile', 'nofile: No such file or directory');
t('less: a folder', 'less documents', 'documents is a directory');
t('more: a missing file', 'more nofile', 'more: cannot open nofile: No such file or directory');

/* ── ls -l: links and the total ── */
t('ls -l: a folder with a folder inside has 3 links', 'ls -ld projects', 'drwxr-xr-x 3 sam sam 4096 Nov 28 09:15 projects');
t('ls -l: total counts blocks of disk', 'ls -l documents | head -1', 'total 12');
t('ls -la: . and .. count too, and .. is the folder above', 'ls -la documents | head -3', 'total 20\ndrwxr-xr-x 2 sam sam 4096 Nov 28 09:15 .\ndrwxr-xr-x 6 sam sam 4096 Nov 28 09:15 ..');
t('ls -l: an empty file takes no blocks', 'mkdir e\ntouch e/a\nls -l e | head -1', 'total 0');

/* ── du, df and tree ── */
t('du -sh: a small file takes a block of 4K', 'du -sh notes.txt documents', '4.0K\tnotes.txt\n16K\tdocuments');
t('du: every folder inside, then the total', 'du projects', '12\tprojects/site\n20\tprojects');
t('du -a: files too', 'du -a projects/site', '4\tprojects/site/index.html\n4\tprojects/site/style.css\n12\tprojects/site');
t('du -c: a grand total', 'du -sc documents pictures', '16\tdocuments\n12\tpictures\n28\ttotal');
t('df -h: one decimal below 10', "df -h / | awk 'NR == 2 {print $4}'", '9.0G', 'sim disk 91');
t('tree: counts the folder it starts from', 'sudo apt install tree > /dev/null\ntree projects | tail -1', '2 directories, 3 files');
t('tree: an empty folder', 'sudo apt install tree > /dev/null\nmkdir z\ntree z | tail -1', '0 directories, 0 files');

/* ── mktemp ── */
t('mktemp: for its maker alone', 'tmp=$(mktemp)\nls -l "$tmp"', '-rw------- 1 sam sam 0 Dec  6 10:30 /tmp/tmp.m6pJDJp6mL');
t('mktemp -d: a private folder', 'd=$(mktemp -d)\nls -ld "$d" | cut -c1-10', 'drwx------');

/* ── jobs and ps ── */
t('jobs: + for the newest, - for the one before', 'sleep 300 &\nsleep 600 &\nsleep 900 &\njobs', '[1] 2301\n[2] 2308\n[3] 2315\n[1]   Running                 sleep 300 &\n[2]-  Running                 sleep 600 &\n[3]+  Running                 sleep 900 &');
t('kill: the job before the newest is marked -', 'sleep 300 &\nsleep 600 &\nkill %1', '[1] 2301\n[2] 2308\n[1]-  Terminated              sleep 300');
t('ps: names without their arguments, and ps itself', 'sleep 300 &\nps', '[1] 2301\n    PID TTY          TIME CMD\n   1201 pts/0    00:00:00 bash\n   2301 pts/0    00:00:00 sleep\n   2468 pts/0    00:00:00 ps');

/* ── bash -x, and a script’s own errors ── */
t('bash -x: ++ inside $( ), and quotes round a word with spaces', script('c.sh', 'n=$(echo a b | wc -w)\necho "got $n"') + 'bash -x c.sh', "++ echo a b\n++ wc -w\n+ n=2\n+ echo 'got 2'\ngot 2");
t('bash -x: a value with spaces', script('v.sh', 'msg="two words"') + 'bash -x v.sh', "+ msg='two words'");
t('a script’s error names the script and the line', script('s.sh', 'echo one\ncd /nowhere\nnosuch') + './s.sh', 'one\n./s.sh: line 2: cd: /nowhere: No such file or directory\n./s.sh: line 3: nosuch: command not found');
t('set -u: an argument that wasn’t given stops the script', script('u.sh', 'set -u\necho "got $1"\necho after') + 'bash u.sh\necho "code $?"', 'u.sh: line 2: $1: unbound variable\ncode 1');
t('set -u: typed at the prompt, it carries on', 'set -u\necho $nope\necho here', 'bash: nope: unbound variable\nhere');

/* ── diff -u ── */
t('diff -u: each name has its time beside it', 'printf "a\\n" > x\nprintf "b\\n" > y\ndiff -u x y | head -2', '--- x\t2026-12-06 10:30:00.000000000 +0000\n+++ y\t2026-12-06 10:30:00.000000000 +0000');

/* ── systemd ── */
t('list-units: the real columns', 'systemctl list-units --type=service | head -2', '  UNIT         LOAD   ACTIVE SUB     DESCRIPTION\n  cron.service loaded active running Regular background program processing daemon');
t('list-units: stopped services left out without --all', 'sudo systemctl stop cups\nsystemctl list-units | grep -c cups\nsystemctl list-units --all | grep -c cups', '0\n1');
t('--failed: a dot in front of a failed unit', 'systemctl --failed | sed -n 2p', '● backup.service loaded failed failed Back up the documents', 'sim failed backup');
t('--failed: the names, as a script would want them', "systemctl --failed | grep -oE '[a-z-]+\\.service'", 'backup.service\nmailer.service', 'sim failed backup\nsim failed mailer');
t('--failed --plain --no-legend', 'systemctl --failed --plain --no-legend', 'backup.service loaded failed failed Back up the documents', 'sim failed backup');
t('status: the unit file and its preset', 'systemctl status ssh | head -2', '● ssh.service - OpenBSD Secure Shell server\n     Loaded: loaded (/usr/lib/systemd/system/ssh.service; enabled; preset: enabled)');
t('journalctl: the day with a nought', 'journalctl -u ssh -n 1', 'Dec 06 09:40:13 loop sshd[1840]: pam_unix(sshd:session): session closed for user sam');
t('ExecStart: a bare name of a system program works', "printf '[Service]\\nExecStart=python3 -m http.server 8000\\n' | sudo tee /etc/systemd/system/w.service > /dev/null\nsudo systemctl daemon-reload\nsudo systemctl start w\nsystemctl is-active w", 'active');

/* ── ssh-keygen ── */
t('ssh-keygen: a public key the size of a real one', 'ssh-keygen -t ed25519 > /dev/null\nwc -c < .ssh/id_ed25519.pub', '90');

console.log(pass + ' passed, ' + fail + ' failed');
