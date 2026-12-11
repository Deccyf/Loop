// Tests for what the practice machine gained for Level 5 of the Linux course: timers and one-shot jobs, drop-in files, restart limits,
// systemctl list-timers, cat and show, systemd-analyze calendar, journalctl's --since, --until, -g, -k and -o cat, umask, set-group-ID
// folders, access lists (setfacl, getfacl, ls -l's +), sudo -u and -l, sudo rules checked by visudo, stat -c, install, free, top -b,
// ps -o, nice and renice, and the scenes sim load, memory, procmem, nice and oom. Run: node t_linux5.js
const vm = require('vm'), fs = require('fs'); const c = { console }; vm.createContext(c);
vm.runInContext(fs.readFileSync(__dirname + '/sim-sh.js', 'utf8'), c);
let pass = 0, fail = 0;
const out = (code, setup) => c.LOOP_SH.run(code, { world: 'sh', setup: setup || '' });
function t(name, code, want, setup) {                 // everything the commands print, exactly
  const r = out(code, setup), got = r.runs.map(x => x.out).filter(x => x !== '').join('\n');
  if (got === want) pass++; else { fail++; console.log('FAIL ' + name + '\n  want: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(got)); }
}
function has(name, code, bit, setup) {               // what's shown includes this
  const r = out(code, setup), got = r.runs.map(x => x.out).join('\n');
  if (got.indexOf(bit) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want to see: ' + JSON.stringify(bit) + '\n  got:  ' + JSON.stringify(got)); }
}
function not(name, code, bit, setup) {               // what's shown leaves this out
  const r = out(code, setup), got = r.runs.map(x => x.out).join('\n');
  if (got.indexOf(bit) < 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  did not want: ' + JSON.stringify(bit) + '\n  got:  ' + JSON.stringify(got)); }
}
function e(name, code, want, setup) {                 // what goes to the error stream
  const r = out(code, setup);
  if (String(r.err || '').indexOf(want) >= 0) pass++; else { fail++; console.log('FAIL ' + name + '\n  want an error with: ' + JSON.stringify(want) + '\n  got:  ' + JSON.stringify(r.err)); }
}
function ok(name, code, setup) {                      // runs without an error
  const r = out(code, setup);
  if (!r.err) pass++; else { fail++; console.log('FAIL ' + name + ': an error: ' + JSON.stringify(r.err)); }
}
function k(name, step, code, okay, msg) {             // a task's judge
  const r = c.LOOP_SH.check(step, code, 'sh');
  if (r.ok === okay && (!msg || String(r.msg || '').indexOf(msg) >= 0)) pass++; else { fail++; console.log('FAIL judge ' + name + ': ' + JSON.stringify({ ok: r.ok, msg: r.msg, kind: r.kind })); }
}
const U = '/etc/systemd/system';
const JOB = `printf '#!/bin/bash\\necho "ran in $(pwd) as $(whoami)"\\n' > /usr/local/bin/job.sh\nchmod 755 /usr/local/bin/job.sh\nprintf '[Unit]\\nDescription=A job\\n\\n[Service]\\nType=oneshot\\nExecStart=/usr/local/bin/job.sh\\n' > ${U}/job.service\nsystemctl daemon-reload`;
const TIMER = `printf '[Unit]\\nDescription=Its clock\\n\\n[Timer]\\nOnCalendar=Mon..Fri 08:15\\n\\n[Install]\\nWantedBy=timers.target\\n' > ${U}/job.timer\nsystemctl daemon-reload`;
const SITE = `printf '[Unit]\\nDescription=Site\\n\\n[Service]\\nExecStart=/usr/bin/python3 -m http.server 8080\\nRestart=on-failure\\n\\n[Install]\\nWantedBy=multi-user.target\\n' > ${U}/site.service\nsystemctl daemon-reload\nsystemctl enable --now site`;

/* ── calendar times, as systemd-analyze writes them ── */
t('calendar: weekdays', 'systemd-analyze calendar "Mon..Fri 08:15"', '  Original form: Mon..Fri 08:15\nNormalized form: Mon..Fri *-*-* 08:15:00\n    Next elapse: Mon 2026-12-07 08:15:00 GMT\n       (in UTC): Mon 2026-12-07 08:15:00 UTC\n       From now: 21h left');
has('calendar: daily is midnight', 'systemd-analyze calendar daily', 'Normalized form: *-*-* 00:00:00\n    Next elapse: Mon 2026-12-07 00:00:00 GMT');
has('calendar: every 15 minutes', 'systemd-analyze calendar "*:0/15"', 'Normalized form: *-*-* *:00/15:00\n    Next elapse: Sun 2026-12-06 10:45:00 GMT');
has('calendar: weekend', 'systemd-analyze calendar "Sat,Sun 09:00"', 'Next elapse: Sat 2026-12-12 09:00:00 GMT');
has('calendar: three days in a row become a range', 'systemd-analyze calendar "Mon,Tue,Wed 09:00"', 'Normalized form: Mon..Wed *-*-* 09:00:00');
has('calendar: monthly, weeks away', 'systemd-analyze calendar monthly', 'From now: 3 weeks 4 days left');
not('calendar: no Original line when it is already normal', 'systemd-analyze calendar "*-*-* 02:00:00"', 'Original form');
e('calendar: a misspelt day', 'systemd-analyze calendar "Mon..Fry 08:15"', "Failed to parse calendar specification 'Mon..Fry 08:15': Invalid argument");
/* ── timers ── */
has('list-timers: the system’s own', 'systemctl list-timers', 'Sun 2026-12-06 18:41:09 GMT   8h Sun 2026-12-06 10:02:17 GMT 27min ago apt-daily.timer');
has('list-timers: count and hint', 'systemctl list-timers', '\n3 timers listed.\nPass --all to see loaded but inactive timers, too.');
t('list-timers: a new timer, by name', 'sudo systemctl enable --now job.timer\nsystemctl list-timers job', 'NEXT                        LEFT LAST PASSED UNIT      ACTIVATES\nMon 2026-12-07 08:15:00 GMT  21h -         - job.timer job.service\n\n1 timers listed.\nPass --all to see loaded but inactive timers, too.', JOB + '\n' + TIMER);
t('list-timers --all shows one that is not started', 'systemctl list-timers --all job', 'NEXT LEFT LAST PASSED UNIT      ACTIVATES\n-       - -         - job.timer job.service\n\n1 timers listed.', JOB + '\n' + TIMER);
t('timer: status', 'sudo systemctl enable --now job.timer\nsystemctl status job.timer', '● job.timer - Its clock\n     Loaded: loaded (/etc/systemd/system/job.timer; enabled)\n     Active: active (waiting)\n    Trigger: Mon 2026-12-07 08:15:00 GMT; 21h left\n   Triggers: ○ job.service', JOB + '\n' + TIMER);
t('timer: is-enabled and is-active', 'sudo systemctl enable --now job.timer\nsystemctl is-enabled job.timer\nsystemctl is-active job.timer', 'enabled\nactive', JOB + '\n' + TIMER);
e('timer: no [Install], no enable', 'sudo systemctl enable job.timer', 'WantedBy=timers.target', JOB + `\nprintf '[Timer]\\nOnCalendar=daily\\n' > ${U}/job.timer\nsystemctl daemon-reload`);
e('timer: not read before daemon-reload', 'sudo systemctl start job.timer', 'systemd hasn’t read it yet', JOB + `\nprintf '[Timer]\\nOnCalendar=daily\\n' > ${U}/job.timer`);
not('list-units leaves timers out', 'sudo systemctl enable --now job.timer\nsystemctl list-units', 'job.timer', JOB + '\n' + TIMER);
/* ── one-shot jobs ── */
t('oneshot: runs as root, in /, and logs', 'sudo systemctl start job.service\njournalctl -u job -o cat', 'Starting job.service - A job...\nran in / as root\njob.service: Deactivated successfully.\nFinished job.service - A job.', JOB);
has('oneshot: output tagged with the program', 'sudo systemctl start job.service\njournalctl -u job', 'loop job.sh[', JOB);
has('oneshot: inactive afterwards', 'sudo systemctl start job.service\nsystemctl status job', 'Active: inactive (dead)', JOB);
e('oneshot: a failing job fails the start', 'sudo systemctl start job.service', 'Job for job.service failed because the control process exited with error code.', JOB + `\nprintf '#!/bin/bash\\nexit 2\\n' > /usr/local/bin/job.sh`);
has('oneshot: the exit code is named', 'sudo systemctl start job.service\njournalctl -u job', 'status=2/INVALIDARGUMENT', JOB + `\nprintf '#!/bin/bash\\nexit 2\\n' > /usr/local/bin/job.sh`);
t('oneshot: User= and Environment=', 'sudo systemctl start job.service\njournalctl -u job -g ran -o cat', 'ran as kim with K=7', `useradd -m kim\nprintf '#!/bin/bash\\necho "ran as $(whoami) with K=$K"\\n' > /usr/local/bin/job.sh\nchmod 755 /usr/local/bin/job.sh\nprintf '[Service]\\nType=oneshot\\nUser=kim\\nEnvironment=K=7\\nExecStart=/usr/local/bin/job.sh\\n' > ${U}/job.service\nsystemctl daemon-reload`);
t('oneshot: EnvironmentFile=', 'sudo systemctl start job.service\njournalctl -u job -g ran -o cat', 'ran as root with K=9', `printf 'K=9\\n' > /etc/job.env\nprintf '#!/bin/bash\\necho "ran as $(whoami) with K=$K"\\n' > /usr/local/bin/job.sh\nchmod 755 /usr/local/bin/job.sh\nprintf '[Service]\\nType=oneshot\\nEnvironmentFile=/etc/job.env\\nExecStart=/usr/local/bin/job.sh\\n' > ${U}/job.service\nsystemctl daemon-reload`);
e('oneshot: a missing EnvironmentFile=', 'sudo systemctl start job.service', 'failed because of unavailable resources', `printf '[Service]\\nType=oneshot\\nEnvironmentFile=/etc/none.env\\nExecStart=/usr/bin/true\\n' > ${U}/job.service\nsystemctl daemon-reload`);
/* ── drop-ins, show and cat ── */
t('show: no limit is infinity', 'systemctl show site -p MemoryMax', 'MemoryMax=infinity', SITE);
t('show: a drop-in, once reloaded', `sudo mkdir ${U}/site.service.d\nprintf '[Service]\\nMemoryMax=200M\\nCPUQuota=50%%\\n' | sudo tee ${U}/site.service.d/l.conf > /dev/null\nsystemctl show site -p MemoryMax\nsudo systemctl daemon-reload\nsystemctl show site -p MemoryMax\nsystemctl show site --property=CPUQuotaPerSecUSec --value`, 'MemoryMax=infinity\nMemoryMax=209715200\n500ms', SITE);
t('show: -P is property and value', 'systemctl show -P Restart site', 'on-failure', SITE);
t('show: RestartUSec default', 'systemctl show site -p RestartUSec', 'RestartUSec=100ms', SITE);
t('cat: unit then drop-in', `sudo mkdir ${U}/site.service.d\nprintf '[Service]\\nNice=5\\n' | sudo tee ${U}/site.service.d/n.conf > /dev/null\nsudo systemctl daemon-reload\nsystemctl cat site | grep "^#"`, `# ${U}/site.service\n# ${U}/site.service.d/n.conf`, SITE);
e('cat: no such unit', 'systemctl cat nothing', 'No files found for nothing.service.');
e('edit: no editor here', 'sudo systemctl edit site', 'there isn’t one on this practice machine', SITE);
/* ── restarts ── */
t('restart: kill -9 brings it back', 'sudo kill -9 3434\nsystemctl show site -p NRestarts\nsystemctl is-active site', 'NRestarts=1\nactive', SITE);
t('restart: a plain kill is a clean stop for on-failure', 'sudo kill 3434\nsystemctl is-active site', 'inactive', SITE);
t('restart: three a minute, then it gives up', `sudo mkdir ${U}/site.service.d\nprintf '[Unit]\\nStartLimitBurst=3\\nStartLimitIntervalSec=60\\n[Service]\\nRestartSec=5\\n' | sudo tee ${U}/site.service.d/l.conf > /dev/null\nsudo systemctl daemon-reload\nsudo kill -9 3434\nsudo kill -9 3435\nsudo kill -9 3436\nsystemctl is-active site\nsystemctl status site | tail -1`, 'failed\n     Active: failed (Result: start-limit-hit)', SITE);
has('restart: start-limit-hit in the journal', `sudo mkdir ${U}/site.service.d\nprintf '[Unit]\\nStartLimitBurst=2\\n' | sudo tee ${U}/site.service.d/l.conf > /dev/null\nsudo systemctl daemon-reload\nsudo kill -9 3434\nsudo kill -9 3435\njournalctl -u site -n 3`, 'site.service: Start request repeated too quickly.', SITE);
/* ── journalctl ── */
t('journalctl: since and until', 'journalctl --since 10:00 --until 10:06 -o cat', 'Started Daily apt download activities.\nwlan0: associated\n<info> device (wlan0): state change: connected');
t('journalctl: -g, case-insensitive when lower case', 'journalctl -g "cleanup" -o cat', 'Starting Cleanup of Temporary Directories...\nFinished Cleanup of Temporary Directories.');
t('journalctl: -g with a capital is exact', 'journalctl -g "CLEANUP"', '-- No entries --');
t('journalctl: -k is the kernel', 'journalctl -k', 'Dec 06 10:05:40 loop kernel: wlan0: associated');
e('journalctl: a bad time', 'journalctl --since soon', 'Failed to parse timestamp: soon');
t('journalctl: an hour ago', 'journalctl --since "1 hour ago" --until 10:00 -o cat', 'pam_unix(sshd:session): session closed for user sam\n(root) CMD (run-parts /etc/cron.hourly)');
/* ── umask ── */
t('umask: the default', 'umask\numask -S', '0022\nu=rwx,g=rx,o=rx');
t('umask: 077 makes new things private', 'umask 077\ntouch a\nmkdir b\nls -ld a b', '-rw------- 1 sam sam    0 Dec  6 10:30 a\ndrwx------ 2 sam sam 4096 Dec  6 10:30 b');
t('umask: symbolic', 'umask u=rwx,g=rx,o=\numask', '0027');
e('umask: out of range', 'umask 999', 'bash: umask: 999: octal number out of range');
t('umask: a script’s own stays in the script', `printf '#!/bin/bash\\numask 077\\n' > u.sh\nchmod +x u.sh\n./u.sh\numask`, '0022');
/* ── set-group-ID folders and sudo -u ── */
const TEAM = 'groupadd editors\nuseradd -m kim\nusermod -aG editors kim\nmkdir /srv/team\nchgrp editors /srv/team';
t('setgid: ls shows s', 'sudo chmod 2775 /srv/team\nls -ld /srv/team', 'drwxrwsr-x 2 root editors 4096 Nov 28 09:15 /srv/team', TEAM);
t('setgid: new files take the folder’s group', 'sudo chmod 2775 /srv/team\nsudo -u kim touch /srv/team/a\nsudo -u kim mkdir /srv/team/d\nls -l /srv/team', 'total 4\n-rw-r--r-- 1 kim editors    0 Dec  6 10:30 a\ndrwxr-sr-x 2 kim editors 4096 Dec  6 10:30 d', TEAM);
t('sudo -u: whoami and id', 'sudo -u kim whoami\nsudo -u kim id', 'kim\nuid=1002(kim) gid=1002(kim) groups=1002(kim),1001(editors)', TEAM);
e('sudo -u: permissions are kim’s', 'sudo -u kim cat /etc/shadow', 'cat: /etc/shadow: Permission denied', TEAM);
e('sudo -u: unknown user', 'sudo -u nobody9 whoami', 'sudo: unknown user nobody9');
/* ── access lists ── */
t('acl: + in ls -l, mask in the group place', 'setfacl -m u:kim:rw notes.txt\nls -l notes.txt todo.txt', '-rw-rw-r--+ 1 sam sam 45 Nov 28 09:15 notes.txt\n-rw-r--r--  1 sam sam 49 Nov 28 09:15 todo.txt', TEAM);
t('acl: getfacl', 'setfacl -m u:kim:rw notes.txt\ngetfacl notes.txt', '# file: notes.txt\n# owner: sam\n# group: sam\nuser::rw-\nuser:kim:rw-\ngroup::r--\nmask::rw-\nother::r--\n', TEAM);
has('acl: chmod g-w narrows the mask', 'setfacl -m u:kim:rw notes.txt\nchmod g-w notes.txt\ngetfacl notes.txt', 'user:kim:rw-\t#effective:r--\ngroup::r--\nmask::r--', TEAM);
t('acl: -x keeps the mask, -b takes everything', 'setfacl -m u:kim:rw notes.txt\nsetfacl -x u:kim notes.txt\nls -l notes.txt\nsetfacl -b notes.txt\nls -l notes.txt', '-rw-r--r--+ 1 sam sam 45 Nov 28 09:15 notes.txt\n-rw-r--r-- 1 sam sam 45 Nov 28 09:15 notes.txt', TEAM);
has('acl: lets kim in', 'chmod 600 notes.txt\nsudo -u kim cat notes.txt\nsetfacl -m u:kim:r notes.txt\nsudo -u kim head -1 notes.txt', 'Buy milk', TEAM);
ok('acl: a group entry lets the group in', 'chmod 600 notes.txt\nsetfacl -m g:editors:r notes.txt\nsudo -u kim head -1 notes.txt', TEAM);
e('acl: an unknown user', 'setfacl -m u:nobody9:r notes.txt', 'setfacl: Option -m: Invalid argument near character 3', TEAM);
e('acl: only the owner may change it', 'setfacl -m u:kim:r /etc/hosts', 'setfacl: /etc/hosts: Operation not permitted', TEAM);
e('acl: a default needs a folder', 'setfacl -d -m u:kim:r notes.txt', 'setfacl: notes.txt: Only directories can have default ACLs', TEAM);
has('getfacl: leading / taken off, said on the side', 'getfacl /home/sam/notes.txt', "getfacl: Removing leading '/' from absolute path names");
has('getfacl -p keeps it', 'getfacl -p /home/sam/notes.txt', '# file: /home/sam/notes.txt');
has('getfacl: flags for set-group-ID', 'sudo chmod 2775 /srv/team\ngetfacl -p /srv/team', '# group: editors\n# flags: -s-\n', TEAM);
t('acl: a default reaches new files, past the umask', 'sudo chmod 2775 /srv/team\nsudo setfacl -d -m g:editors:rwX /srv/team\nsudo -u kim touch /srv/team/a\nls -l /srv/team\ngetfacl /srv/team/a 2>/dev/null | grep "^group:editors"', 'total 0\n-rw-rw-r--+ 1 kim editors 0 Dec  6 10:30 a\ngroup:editors:rwx\t#effective:rw-', TEAM);
has('acl: a new folder inherits the default as its own', 'sudo chmod 2775 /srv/team\nsudo setfacl -d -m g:editors:rwX /srv/team\nsudo -u kim mkdir /srv/team/d\ngetfacl -p /srv/team/d', 'default:group:editors:rwx\ndefault:mask::rwx', TEAM);
/* ── sudo rules and visudo ── */
const RULE = 'echo "%web ALL=(root) /usr/bin/systemctl reload nginx"';
const WEB = 'groupadd web\nuseradd -m kim\nusermod -aG web kim';
t('visudo -cf: fine', RULE + ' > r\nsudo visudo -cf r', 'r: parsed OK');
t('visudo -cf: a trailing comma', 'echo "%web ALL=(root) /usr/bin/whoami," > r\nsudo visudo -cf r', 'r:1:33: syntax error\n%web ALL=(root) /usr/bin/whoami,\n                                ^');
t('visudo -cf: no full path', 'echo "kim ALL=(root) NOPASSWD: whoami" > r\nsudo visudo -cf r', 'r:1:26: expected a fully-qualified path name\nkim ALL=(root) NOPASSWD: whoami\n                         ^~~~~~');
t('visudo -cf: a tag without its colon', 'echo "kim ALL=(root) NOPASSWD whoami" > r\nsudo visudo -cf r', 'r:1:25: syntax error\nkim ALL=(root) NOPASSWD whoami\n                        ^~~~~~');
t('visudo -c: everything', RULE + ' > r\nsudo install -m 440 r /etc/sudoers.d/web\nsudo visudo -c', '/etc/sudoers: parsed OK\n/etc/sudoers.d/README: parsed OK\n/etc/sudoers.d/web: parsed OK', WEB);
has('visudo -c: wrong permissions', RULE + ' > r\nsudo cp r /etc/sudoers.d/web\nsudo visudo -c', '/etc/sudoers.d/web: bad permissions, should be mode 0440', WEB);
e('visudo -c: needs root', 'visudo -c', 'visudo: unable to open /etc/sudoers: Permission denied');
e('visudo: no editor', 'sudo visudo', 'there’s no text editor on this practice machine');
t('sudo -l -U: a group rule', RULE + ' > r\nsudo install -m 440 r /etc/sudoers.d/web\nsudo -l -U kim | tail -1', '    (root) /usr/bin/systemctl reload nginx', WEB);
has('sudo -l: sam may do anything', 'sudo -l', 'User sam may run the following commands on loop:\n    (ALL : ALL) ALL');
t('sudo -l -U: nobody’s rule', 'sudo -l -U kim', 'User kim is not allowed to run sudo on loop.', WEB);
has('sudo -l -U: tags shown', 'echo "kim ALL=(root) NOPASSWD: /usr/bin/whoami" > r\nsudo install -m 440 r /etc/sudoers.d/kim\nsudo -l -U kim', '    (root) NOPASSWD: /usr/bin/whoami', WEB);
has('sudo: a broken rule is reported on every use', 'echo "%web ALL=(root) /usr/bin/whoami," > r\nsudo install -m 440 r /etc/sudoers.d/web\nsudo whoami', '/etc/sudoers.d/web:1:33: syntax error', WEB);
has('sudo: and the command still runs', 'echo "%web ALL=(root) /usr/bin/whoami," > r\nsudo install -m 440 r /etc/sudoers.d/web\nsudo whoami', 'root', WEB);
t('sudoers.d: files with a dot are skipped', 'echo "%web ALL=(root) /usr/bin/whoami," > r\nsudo install -m 440 r /etc/sudoers.d/web.bak\nsudo visudo -c', '/etc/sudoers: parsed OK\n/etc/sudoers.d/README: parsed OK', WEB);
e('sudo: a bad option', 'sudo -z whoami', "sudo: invalid option -- 'z'\nusage: sudo -h | -K | -k | -V");
/* ── stat and install ── */
t('stat -c', 'stat -c "%a %U %G %n" notes.txt /etc/shadow', '644 sam sam notes.txt\n640 root shadow /etc/shadow');
t('stat -c: kinds', 'touch e\nstat -c %F e notes.txt documents', 'regular empty file\nregular file\ndirectory');
t('stat -c: set-group-ID shows in %a', 'mkdir d\nchmod 2775 d\nstat -c "%a %A" d', '2775 drwxrwsr-x');
e('stat: missing file', 'stat -c %a nope', "stat: cannot statx 'nope': No such file or directory");
t('install: mode, owner, verbose', 'echo x > t.sh\nsudo install -v -m 750 t.sh /usr/local/bin/t\nstat -c "%a %U" /usr/local/bin/t', "'t.sh' -> '/usr/local/bin/t'\n750 root");
t('install: 755 by default', 'echo x > t.sh\nsudo install t.sh /usr/local/bin/\nstat -c "%a" /usr/local/bin/t.sh', '755');
e('install: not without root', 'echo x > t.sh\ninstall t.sh /usr/local/bin/t', "install: cannot create regular file '/usr/local/bin/t': Permission denied");
t('install -d: folders with a mode', 'sudo install -d -m 750 /srv/a/b\nstat -c "%a %U" /srv/a /srv/a/b', '755 root\n750 root');
t('install: found on the PATH from anywhere', 'printf \'#!/bin/bash\\necho hi\\n\' > t\nsudo install -m 755 t /usr/local/bin/hi\ncd /tmp\nhi\nwhich hi', 'hi\n/usr/local/bin/hi');
/* ── load, memory and priorities ── */
const BUSY = 'sim load 4.37 3.80 2.95\nsim memory 7851 6890 520 1650\nsim proc 2650 sam 97.5 /usr/bin/python3 /home/sam/train.py\nsim procmem 2650 61.4\nsim oom 2611 python3 09:41:07';
t('uptime: the scene’s load', 'uptime', ' 10:30:00 up 3 days,  2:14,  1 user,  load average: 4.37, 3.80, 2.95', BUSY);
t('nproc', 'nproc', '4');
t('free -h: every column', 'free -h', '               total        used        free      shared  buff/cache   available\nMem:           7.7Gi       2.1Gi       3.0Gi       212Mi       2.6Gi       5.6Gi\nSwap:          2.0Gi          0B       2.0Gi');
t('free -m: the scene', 'free -m', '               total        used        free      shared  buff/cache   available\nMem:            7851        6890         441         173         520         727\nSwap:           2047        1650         397', BUSY);
has('free: kibibytes by default', 'free', 'Mem:         8039112     2202010', '');
has('top -b -n 1: header', 'top -b -n 1', 'top - 10:30:00 up 3 days,  2:14,  1 user,  load average: 4.37, 3.80, 2.95\nTasks:   5 total,   1 running,   4 sleeping,   0 stopped,   0 zombie', BUSY);
has('top -b: memory in MiB', 'top -bn1', 'MiB Mem :   7851.0 total,    441.0 free,   6890.0 used,    520.0 buff/cache     \nMiB Swap:   2048.0 total,    398.0 free,   1650.0 used.    727.0 avail Mem \n', BUSY);
has('top -b: the busiest first, big sizes shrunk', 'top -bn1', '\n    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n   2650 sam       20   0 9883206   4.7g   2.1g R  97.5  61.4  12:41.07 python3\n', BUSY);
has('top on its own is as before', 'top', '(A real top keeps updating until you press q.)');
t('ps -eo with a sort', 'ps -eo pid,user,%mem,comm --sort=-%mem | head -3', '    PID USER     %MEM COMMAND\n   2650 sam      61.4 python3\n   1201 sam       0.4 bash', BUSY);
t('ps -o for one process', 'ps -o pid,ni,cmd -p 2650', '    PID  NI CMD\n   2650   0 /usr/bin/python3 /home/sam/train.py', BUSY);
t('ps -o: no heading with =', 'ps -o pid=,ni= -p 2650', '   2650   0', BUSY);
t('ps -p: the usual columns', 'ps -p 2650', '    PID TTY          TIME CMD\n   2650 ?        00:12:41 python3', BUSY);
has('ps aux is as before', 'ps aux', 'USER         PID %CPU %MEM COMMAND');
e('ps -o: an unknown column', 'ps -o pid,bogus', 'error: unknown user-defined format specifier "bogus"');
t('nice: a background job', `printf '#!/bin/bash\\nsleep 9\\n' > j.sh\nchmod +x j.sh\nnice -n 10 ./j.sh &\nps -o pid,ni,cmd`, '[1] 2301\n    PID  NI CMD\n   1201   0 bash\n   2301  10 ./j.sh\n   2468   0 ps -o pid,ni,cmd');
t('nice: on its own', 'nice', '0');
e('nice: less kind needs root', 'nice -n -5 true', 'nice: cannot set niceness: Permission denied');
t('renice: kinder is allowed', 'renice -n 15 -p 2650', '2650 (process ID) old priority 0, new priority 15', BUSY);
e('renice: back down needs root', 'renice -n 15 -p 2650\nrenice -n 5 -p 2650', 'renice: failed to set priority for 2650 (process ID): Permission denied', BUSY);
e('renice: someone else’s', 'renice -n 5 -p 412', 'renice: failed to set priority for 412 (process ID): Operation not permitted', BUSY);
t('renice: with sudo', 'sudo renice -n -5 -p 412', '412 (process ID) old priority 0, new priority -5');
e('renice: no such process', 'renice -n 1 -p 99999', 'renice: failed to get priority for 99999 (process ID): No such process');
has('top: niceness shows in PR and NI', 'top -bn1', '   2650 sam       30  10 ', BUSY + '\nsim nice 2650 10');
has('top: niced time is ni, not us', 'top -bn1', '%Cpu(s):  0.0 us,  0.4 sy, 24.4 ni,', BUSY + '\nsim nice 2650 10');
t('journalctl -k -g: the killer', 'journalctl -k -g "out of memory" | cut -c1-80', 'Dec 06 09:41:07 loop kernel: Out of memory: Killed process 2611 (python3) total-', BUSY);
/* ── judging ── */
const ACLTASK = { t: 'code', setup: 'useradd -m kim\nchmod 600 /home/sam/notes.txt', sol: 'setfacl -m u:kim:r notes.txt' };
k('acl judged: the same entry', ACLTASK, 'setfacl -m kim:r notes.txt', true);
k('acl judged: too much', ACLTASK, 'setfacl -m u:kim:rw notes.txt', false, 'permissions');
k('acl judged: a different person', { t: 'code', setup: 'useradd -m kim\nuseradd -m jo\nchmod 600 /home/sam/notes.txt', sol: 'setfacl -m u:kim:r notes.txt' }, 'setfacl -m u:jo:r notes.txt', false, 'access list');
k('acl judged: chmod is not the same', ACLTASK, 'chmod 644 notes.txt', false);
const GTASK = { t: 'code', setup: 'groupadd editors\nuseradd -m kim\nusermod -aG editors kim', sol: 'sudo mkdir /srv/s\nsudo chgrp editors /srv/s\nsudo chmod 2775 /srv/s\nsudo -u kim touch /srv/s/a' };
k('setgid judged: right', GTASK, 'sudo mkdir -m 2775 /srv/s\nsudo chgrp editors /srv/s\nsudo -u kim touch /srv/s/a', true);
k('setgid judged: the group left out', GTASK, 'sudo mkdir /srv/s\nsudo chmod 2775 /srv/s\nsudo -u kim touch /srv/s/a', false);
const TTASK = { t: 'code', setup: JOB + '\n' + TIMER, sol: 'sudo systemctl enable --now job.timer' };
k('timer judged: started and enabled', TTASK, 'sudo systemctl enable job.timer\nsudo systemctl start job.timer', true);
k('timer judged: only started', TTASK, 'sudo systemctl start job.timer', false, 'The timer `job.timer` should be enabled');

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
