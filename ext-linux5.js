/* Linux, Level 5, Expert (units 17 to 20): systemd further (timers in place of cron, drop-in files, restart rules and limits),
   who may do what (umask, set-group-ID folders, access lists, sudo rules checked with visudo), a busy machine (load against
   cores, what free and top really say, niceness), and a tool of your own installed properly (long options, help, settings in /etc,
   install into /usr/local). The practice machine gained timers, one-shot jobs, systemctl list-timers, cat and show, drop-ins,
   start limits, journalctl --since, --until, -g, -k and -o cat, umask, setfacl and getfacl, sudo -u and -l, visudo -c, stat -c,
   install, free with every column, top -b, ps -o, nice and renice, and the scenes sim load, memory, procmem, nice and oom. */
var L5_JOB = `mkdir -p /srv/backup
cat > /usr/local/bin/backup.sh << 'EOF'
#!/bin/bash
tar -czf /srv/backup/documents.tar.gz -C /home/sam documents
echo "Backed up $(ls /home/sam/documents | wc -l) files"
EOF
chmod 755 /usr/local/bin/backup.sh
cat > /etc/systemd/system/backup.service << 'EOF'
[Unit]
Description=Back up the documents

[Service]
Type=oneshot
ExecStart=/usr/local/bin/backup.sh
EOF
cat > /usr/local/bin/report.sh << 'EOF'
#!/bin/bash
echo "Errors so far: $(grep -c ERROR /var/log/app.log)"
EOF
chmod 755 /usr/local/bin/report.sh
cat > /etc/systemd/system/report.service << 'EOF'
[Unit]
Description=Morning report

[Service]
Type=oneshot
ExecStart=/usr/local/bin/report.sh
EOF
systemctl daemon-reload`;
var L5_TIMER = `cat > backup.timer << 'EOF'
[Unit]
Description=Back up the documents every night

[Timer]
OnCalendar=*-*-* 02:00:00
Persistent=true

[Install]
WantedBy=timers.target
EOF
sudo cp backup.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now backup.timer`;
var L5_SITE = `cat > /etc/systemd/system/site.service << 'EOF'
[Unit]
Description=The household site

[Service]
ExecStart=/usr/bin/python3 -m http.server 8080
WorkingDirectory=/home/sam/projects/site

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now site`;
var L5_DROP = `d=/etc/systemd/system/site.service.d
sudo mkdir -p $d`;

/* lx17l3: a morning report, run by systemd */
var L5_R1 = `cat > app-report << 'EOF'
#!/bin/bash
log=/var/log/app.log
echo "Errors: $(grep -c ERROR $log)"
echo "Warnings: $(grep -c WARN $log)"
EOF
sudo install -m 755 app-report /usr/local/bin/
cat > app-report.service << 'EOF'
[Unit]
Description=Count the app's errors

[Service]
Type=oneshot
ExecStart=/usr/local/bin/app-report
EOF
sudo cp app-report.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl start app-report.service
journalctl -u app-report -o cat`;
var L5_R2 = L5_R1 + `
cat > app-report.timer << 'EOF'
[Unit]
Description=Count the app's errors each morning

[Timer]
OnCalendar=*-*-* 06:00:00
Persistent=true

[Install]
WantedBy=timers.target
EOF
sudo cp app-report.timer /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now app-report.timer
systemctl list-timers app-report`;
var L5_R3 = L5_R2 + `
d=/etc/systemd/system/app-report.service.d
sudo mkdir -p $d
printf '[Service]\\nMemoryMax=50M\\nCPUQuota=20%%\\n' > limits.conf
sudo cp limits.conf $d/
sudo systemctl daemon-reload
systemctl show app-report -p MemoryMax
systemctl show app-report -p CPUQuotaPerSecUSec`;

/* lx18: a team, its folder, and its rules */
var L5_TEAM = `groupadd editors
useradd -m kim
useradd -m jo
usermod -aG editors kim
usermod -aG editors jo
chmod 600 /home/sam/documents/budget.csv`;
var L5_WEB = `groupadd web
useradd -m kim
useradd -m jo
useradd -m ana
usermod -aG web kim
usermod -aG web jo`;
var L5_T1 = `sudo mkdir /srv/site
sudo chgrp web /srv/site
sudo chmod 2775 /srv/site
echo "<h1>Our site</h1>" | sudo -u kim tee /srv/site/index.html
ls -ld /srv/site
ls -l /srv/site`;
var L5_T2 = L5_T1 + `
sudo setfacl -d -m g:web:rwX /srv/site
sudo setfacl -m u:ana:rX /srv/site
sudo setfacl -d -m u:ana:rX /srv/site
sudo -u jo touch /srv/site/about.html
getfacl -p /srv/site/about.html`;
var L5_T3 = L5_T2 + `
echo "%web ALL=(root) /usr/bin/systemctl reload nginx" > web.rule
sudo visudo -cf web.rule
sudo install -m 440 web.rule /etc/sudoers.d/web
sudo -l -U kim`;

/* lx19: a machine that's struggling */
var L5_BUSY = `sim load 4.37 3.80 2.95
sim memory 7851 6890 520 1650
sim proc 2650 sam 97.5 /usr/bin/python3 /home/sam/train.py
sim procmem 2650 61.4
sim proc 2702 root 88.0 /usr/bin/gzip -9 /srv/backup/old.tar
sim procmem 2702 0.2
sim proc 2731 sam 2.1 /usr/bin/firefox
sim procmem 2731 14.8
sim oom 2611 python3 09:41:07`;
var L5_ENC = `cat > encode.sh << 'EOF'
#!/bin/bash
sleep 600
EOF
chmod +x encode.sh`;
var L5_S1 = `cat > slow.sh << 'EOF'
#!/bin/bash
cores=$(nproc)
load=$(uptime | sed 's/.*load average: //' | cut -d, -f1)
if [ "\${load%.*}" -ge "$cores" ]; then
  echo "load $load on $cores cores: BUSY"
else
  echo "load $load on $cores cores: ok"
fi
EOF
chmod +x slow.sh
./slow.sh`;
var L5_S2 = L5_S1.replace(`fi\nEOF`, `fi
avail=$(free -m | awk '/^Mem:/ {print $7}')
if [ "$avail" -lt 1000 ]; then
  echo "memory $avail MiB available: LOW"
else
  echo "memory $avail MiB available: ok"
fi
EOF`);
var L5_S3 = `cat > slow.sh << 'EOF'
#!/bin/bash
problems=0
cores=$(nproc)
load=$(uptime | sed 's/.*load average: //' | cut -d, -f1)
if [ "\${load%.*}" -ge "$cores" ]; then
  echo "load $load on $cores cores: BUSY"
  problems=$((problems + 1))
else
  echo "load $load on $cores cores: ok"
fi
avail=$(free -m | awk '/^Mem:/ {print $7}')
if [ "$avail" -lt 1000 ]; then
  echo "memory $avail MiB available: LOW"
  problems=$((problems + 1))
else
  echo "memory $avail MiB available: ok"
fi
if [ "$problems" -gt 0 ]; then
  ps -eo pid,user,%cpu,%mem,comm --sort=-%cpu | head -4
  exit 1
fi
EOF
chmod +x slow.sh
./slow.sh`;

/* lx20: tidy, a tool of your own */
var L5_DL = `mkdir downloads
echo "(an old installer)" > downloads/setup-old.exe
echo "(last year's photos)" > downloads/photos-2025.zip
echo "(this week's notes)" > downloads/notes.pdf
echo "(yesterday's ticket)" > downloads/ticket.pdf
sim age 90 downloads/setup-old.exe
sim age 45 downloads/photos-2025.zip
sim age 5 downloads/notes.pdf
sim age 1 downloads/ticket.pdf`;
var L5_ARGS = `cat > args.sh << 'EOF'
#!/bin/bash
keep=30
dry=no
while [ $# -gt 0 ]; do
  case "$1" in
    -n|--dry-run) dry=yes ;;
    -k|--keep) keep=$2; shift ;;
    --keep=*) keep=\${1#*=} ;;
    *) break ;;
  esac
  shift
done
echo "keep=$keep dry=$dry folder=\${1:-downloads}"
EOF
chmod +x args.sh`;
var L5_HELP = `usage() {
  cat << 'END'
Usage: tidy [OPTION]... [FOLDER]
Remove files older than a number of days.

  -k, --keep DAYS  keep newer files (default 30)
  -n, --dry-run    say what would go, remove nothing
  -h, --help       show this help and exit
END
}`;
var L5_D1 = `cat > tidy.sh << 'EOF'
#!/bin/bash
${L5_HELP}
keep=30
dry=no
while [ $# -gt 0 ]; do
  case "$1" in
    -n|--dry-run) dry=yes ;;
    -k|--keep) keep=$2; shift ;;
    --keep=*) keep=\${1#*=} ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "tidy: unknown option: $1" >&2
        echo "Try 'tidy --help'." >&2
        exit 2 ;;
    *) break ;;
  esac
  shift
done
folder=\${1:-downloads}
for f in $(find "$folder" -type f -mtime +"$keep"); do
  if [ "$dry" = yes ]; then
    echo "would remove $f"
  else
    rm "$f"
    echo "removed $f"
  fi
done
EOF
chmod +x tidy.sh
./tidy.sh --dry-run`;
var L5_D2 = L5_D1.replace(`keep=30\ndry=no\n`, `keep=30
conf=/etc/tidy.conf
if [ -f "$conf" ]; then
  if [ "$(stat -c %U "$conf")" != root ]; then
    echo "tidy: $conf must belong to root" >&2
    exit 1
  fi
  . "$conf"
fi
dry=no
`).replace(`chmod +x tidy.sh\n./tidy.sh --dry-run`, `chmod +x tidy.sh
echo "keep=3" > tidy.conf
sudo cp tidy.conf /etc/tidy.conf
./tidy.sh --dry-run`);
var L5_D3 = L5_D2 + `
sudo install -m 755 tidy.sh /usr/local/bin/tidy
cd documents
tidy --help
which tidy`;

COURSE_LINUX.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'lx17', title: 'systemd, further',
    lessons: [
      {
        id: 'lx17l1', title: 'Timers instead of cron', blurb: 'A job, a clock, and the journal to say how it went',
        steps: [
          { t: 'learn', h: 'A job and a clock',
            md: 'cron runs commands on a schedule, and systemd can do the same with two small files: a service that says what to run, and a timer that says when.\n\nThe service here is ready. `Type=oneshot` means it runs to its end and stops, rather than staying up like a web server. `systemctl cat` shows a unit’s file.',
            setup: L5_JOB, code: `systemctl cat backup` },
          { t: 'learn', h: 'The timer',
            md: 'A timer with the same name as the service starts it. `OnCalendar=` says when: here, 02:00 every day. `WantedBy=timers.target` lets it be enabled, so that it comes back after a reboot.\n\n`enable --now` sets it going straight away as well. `systemctl list-timers` shows when it goes off next, and how long that is from now.',
            setup: L5_JOB, code: L5_TIMER + `\nsystemctl list-timers backup` },
          { t: 'choice', q: 'What does `Persistent=true` add to a timer?',
            opts: ['If the machine was off at the time, the job runs soon after it starts', 'The job keeps running after it finishes, until it’s stopped by hand', 'The timer comes back after a reboot, without being enabled', 'The job’s output is kept in a file, as well as in the journal'], a: 0,
            why: 'A laptop that’s off at 02:00 would miss a cron job altogether. With `Persistent=true`, systemd remembers the last run, and catches up at the next start.' },
          { t: 'learn', h: 'Saying when',
            md: '`OnCalendar=` takes a weekday, a date and a time, any of which can be left out: `Mon..Fri 08:15` is weekday mornings, and `*:0/15` is every 15 minutes. Words such as `daily` and `weekly` work too.\n\n`systemd-analyze calendar` checks one before you trust it. It shows the full form, and when it would next go off.',
            code: `systemd-analyze calendar "Mon..Fri 08:15"\nsystemd-analyze calendar "*:0/15"` },
          { t: 'blank', q: 'Check a time for 06:30 on Saturdays and Sundays', code: `systemd-analyze calendar "___ 06:30"`, gaps: ['Sat,Sun'],
            opts: ['Sat,Sun', 'Sat+Sun', 'Sat&Sun', 'weekend'],
            why: 'Weekdays are joined with commas, or given as a range with two dots, such as `Mon..Fri`. `Sat..Sun` would work as well.' },
          { t: 'learn', h: 'Did it run?',
            md: 'A timer’s job can be run by hand at any time, by starting its service. What the job prints goes to the journal, under the service’s name, between systemd’s own lines saying it started and finished.',
            setup: L5_JOB, code: `sudo systemctl start backup.service\njournalctl -u backup` },
          { t: 'choice', q: 'Which of these is a real advantage of a systemd timer over a cron job?',
            opts: ['Its output lands in the journal, under the job’s own name', 'It runs the same script more quickly than cron would run it', 'It needs no root, even for a job that belongs to the system', 'It goes on running its jobs while the machine is switched off'], a: 0,
            why: 'With cron, output is mailed or lost unless you send it somewhere. A timer’s job logs like any service, so `journalctl -u` answers “did it run, and what did it say?”' },
          { t: 'code', q: 'report.service is ready. Give it a timer, `report.timer`, that starts it at 07:30 on weekdays, Monday to Friday, and catches up if the machine was off. Load it, set it going now and at every boot, and list it with `systemctl list-timers report`.', starter: ``, setup: L5_JOB,
            hideGoal: true, verify: 'systemctl list-timers report; systemctl is-enabled report.timer; grep -ci "^persistent=true" /etc/systemd/system/report.timer; systemd-analyze calendar "$(sed -n "s/^OnCalendar=//p" /etc/systemd/system/report.timer)" | grep Normalized',
            must: [[/OnCalendar\s*=/, 'Say when with an `OnCalendar=` line, in a `[Timer]` section.']],
            nudge: 'Copy the backup timer’s shape: a `[Timer]` section with `OnCalendar=` and `Persistent=true`, and an `[Install]` section. Then copy it into /etc/systemd/system, and reload.',
            hint: 'Write report.timer with `OnCalendar=Mon..Fri 07:30`, `Persistent=true` and `WantedBy=timers.target`. Then `sudo cp report.timer /etc/systemd/system/`, `sudo systemctl daemon-reload`, `sudo systemctl enable --now report.timer` and `systemctl list-timers report`.',
            sol: `cat > report.timer << 'EOF'\n[Unit]\nDescription=Morning report on weekdays\n\n[Timer]\nOnCalendar=Mon..Fri 07:30\nPersistent=true\n\n[Install]\nWantedBy=timers.target\nEOF\nsudo cp report.timer /etc/systemd/system/\nsudo systemctl daemon-reload\nsudo systemctl enable --now report.timer\nsystemctl list-timers report` },
          { t: 'code', q: 'Run the backup now, without waiting for its timer. Then show the one line in the journal where the job says how many files it backed up, and nothing else.', starter: ``, setup: L5_JOB,
            alt: `echo "(minutes)" > /home/sam/documents/minutes.txt`, show: true,
            nudge: 'Start the service by hand. `journalctl -u backup` shows everything it logged, and `-g` keeps only the messages that match a pattern.',
            hint: '`sudo systemctl start backup.service`, then `journalctl -u backup -g "Backed up"`.',
            sol: `sudo systemctl start backup.service\njournalctl -u backup -g "Backed up"` },
          { t: 'fix', q: 'This timer loads, but it can’t be enabled, so it would be gone after a reboot. Fix the file so that `enable --now` works.', setup: L5_JOB,
            starter: `cat > backup.timer << 'EOF'\n[Unit]\nDescription=Back up the documents every night\n\n[Timer]\nOnCalendar=*-*-* 02:00:00\nPersistent=true\nEOF\nsudo cp backup.timer /etc/systemd/system/\nsudo systemctl daemon-reload\nsudo systemctl enable --now backup.timer`,
            verify: 'systemctl is-enabled backup.timer; systemctl is-active backup.timer',
            nudge: 'Read the message `enable` gives. Something the service files in Level 3 had is missing from this one.',
            hint: 'Add an `[Install]` section to the end of the file, with the line `WantedBy=timers.target`.',
            sol: L5_TIMER }
        ]
      },
      {
        id: 'lx17l2', title: 'Services that look after themselves', blurb: 'Drop-in files, restarts that know when to stop, and limits',
        steps: [
          { t: 'learn', h: 'Changing a unit without editing it',
            md: 'A unit that came with a package lives in /usr/lib/systemd/system, and the next update replaces it. So changes go in a drop-in file instead: a `.conf` file in a folder named after the unit, with `.d` on the end. Its settings win.\n\n`systemctl edit` writes one in a text editor. Here it’s written by hand, and `systemctl cat` shows the unit and its drop-ins together.',
            setup: L5_SITE, code: `printf '[Service]\\nRestart=on-failure\\nRestartSec=5\\n' > override.conf\n` + L5_DROP + `\nsudo cp override.conf $d/\nsudo systemctl daemon-reload\nsystemctl cat site` },
          { t: 'learn', h: 'Back after a crash',
            md: '`Restart=on-failure` brings a service back when it crashes, or is killed by force, five seconds later with `RestartSec=5`. `systemctl show` gives one setting as systemd sees it: `NRestarts` counts the restarts.\n\nA plain `kill` counts as a clean stop, so `on-failure` leaves the service stopped after one. `Restart=always` would bring it back even then.',
            setup: L5_SITE + `\nmkdir -p /etc/systemd/system/site.service.d\nprintf '[Service]\\nRestart=on-failure\\nRestartSec=5\\n' > /etc/systemd/system/site.service.d/override.conf\nsystemctl daemon-reload`,
            code: `ps aux | grep http.server\nsudo kill -9 3434\nsleep 6\nps aux | grep http.server\nsystemctl show site -p NRestarts` },
          { t: 'choice', q: 'A service has `Restart=on-failure`. Someone stops its program with a plain `sudo kill`. What does systemd do?',
            opts: ['Leaves it stopped: a plain kill counts as a clean stop', 'Starts it again five seconds later, as after a crash', 'Starts it again straight away, ignoring RestartSec', 'Marks it as failed, and refuses to start it again'], a: 0,
            why: 'A plain `kill` sends SIGTERM, the polite request to stop, so systemd treats it as intended. `kill -9`, or a real crash, is a failure, and gets a restart.' },
          { t: 'learn', h: 'Not for ever',
            md: 'A service that crashes every time it starts would be restarted endlessly. In the `[Unit]` section, `StartLimitBurst=3` and `StartLimitIntervalSec=60` allow three starts a minute, and then systemd gives up and marks it failed.\n\nThe journal says so, in so many words.',
            setup: L5_SITE + `\nmkdir -p /etc/systemd/system/site.service.d\nprintf '[Unit]\\nStartLimitBurst=3\\nStartLimitIntervalSec=60\\n\\n[Service]\\nRestart=on-failure\\nRestartSec=5\\n' > /etc/systemd/system/site.service.d/override.conf\nsystemctl daemon-reload`,
            code: `sudo kill -9 3434\nsudo kill -9 3435\nsudo kill -9 3436\njournalctl -u site -n 4\nsystemctl status site` },
          { t: 'learn', h: 'Limits on what it may use',
            md: '`MemoryMax=` caps a service’s memory, and `CPUQuota=50%` lets it use half of one processor at most. A runaway program then slows itself down, or is stopped, instead of taking the whole machine with it.\n\nNothing changes until `daemon-reload`. `systemctl show` gives the memory limit in bytes.',
            setup: L5_SITE, code: `printf '[Service]\\nMemoryMax=200M\\nCPUQuota=50%%\\n' > limits.conf\n` + L5_DROP + `\nsudo cp limits.conf $d/\nsystemctl show site -p MemoryMax\nsudo systemctl daemon-reload\nsystemctl show site -p MemoryMax\nsystemctl show site -p CPUQuotaPerSecUSec` },
          { t: 'blank', q: 'Show the memory limit systemd is using for site', setup: L5_SITE, code: `systemctl show site -p ___`, gaps: ['MemoryMax'],
            opts: ['MemoryMax', 'Memory', 'MemoryLimit', 'MaxMemory'],
            why: '`systemctl show` takes the setting’s own name. Without a limit, it says `MemoryMax=infinity`.' },
          { t: 'choice', q: 'Why put a change to nginx’s unit in a drop-in file, rather than editing /usr/lib/systemd/system/nginx.service?',
            opts: ['An update to nginx replaces that file, and your change with it', 'systemd reads drop-in files more quickly than it reads units', 'Files in /usr/lib can only be changed by turning systemd off', 'A unit edited in place stops nginx from being enabled at boot'], a: 0,
            why: 'The package owns its unit file. Your drop-in in /etc/systemd/system is yours, so it survives every update, and it shows exactly what you changed.' },
          { t: 'code', q: 'Give the site a memory limit of 100M, in a drop-in file in /etc/systemd/system/site.service.d. Make systemd read it, and show the limit with `systemctl show`.', starter: ``, setup: L5_SITE,
            hideGoal: true, verify: 'systemctl show site -p MemoryMax',
            must: [[/site\.service\.d/, 'Put the limit in a drop-in file, in site.service.d, rather than in site.service itself.']],
            nudge: 'The file needs a `[Service]` line above the setting. Then `daemon-reload`, or systemd goes on using what it read before.',
            hint: '`printf \'[Service]\\nMemoryMax=100M\\n\' > limits.conf`, then `d=/etc/systemd/system/site.service.d`, `sudo mkdir -p $d`, `sudo cp limits.conf $d/`, `sudo systemctl daemon-reload` and `systemctl show site -p MemoryMax`.',
            sol: `printf '[Service]\\nMemoryMax=100M\\n' > limits.conf\n` + L5_DROP + `\nsudo cp limits.conf $d/\nsudo systemctl daemon-reload\nsystemctl show site -p MemoryMax` },
          { t: 'code', q: 'Make the site come back on failure, 5 seconds after it stops, with a drop-in file. Then kill its program by force, and show how many times it has been restarted.', starter: ``, setup: L5_SITE,
            hideGoal: true, verify: 'systemctl show site -p NRestarts; systemctl show site -p Restart; systemctl show site -p RestartUSec; systemctl is-active site',
            must: [[/kill\s+-(9|KILL|SIGKILL)\b/, 'Stop it by force, with `kill -9`, so that it counts as a failure.']],
            nudge: 'Write the drop-in and reload first, or systemd won’t know about the new rule when the program dies. `ps aux` gives the program’s process ID.',
            hint: '`printf \'[Service]\\nRestart=on-failure\\nRestartSec=5\\n\' > override.conf`, copy it into site.service.d, `sudo systemctl daemon-reload`, then `sudo kill -9 3434` and `systemctl show site -p NRestarts`.',
            sol: `printf '[Service]\\nRestart=on-failure\\nRestartSec=5\\n' > override.conf\n` + L5_DROP + `\nsudo cp override.conf $d/\nsudo systemctl daemon-reload\nsudo kill -9 3434\nsystemctl show site -p NRestarts` },
          { t: 'fix', q: 'The limit is in the drop-in file, yet systemd still says `MemoryMax=infinity`. Fix it.', setup: L5_SITE,
            starter: `printf '[Service]\\nMemoryMax=200M\\n' > limits.conf\n` + L5_DROP + `\nsudo cp limits.conf $d/\nsystemctl show site -p MemoryMax`,
            verify: 'systemctl show site -p MemoryMax',
            nudge: 'systemd reads unit files, and their drop-ins, only when it’s told to.',
            hint: 'Add `sudo systemctl daemon-reload` before the last line.',
            sol: `printf '[Service]\\nMemoryMax=200M\\n' > limits.conf\n` + L5_DROP + `\nsudo cp limits.conf $d/\nsudo systemctl daemon-reload\nsystemctl show site -p MemoryMax` }
        ]
      },
      {
        id: 'lx17l3', title: 'Build: a morning report', blurb: 'Three stages: a job, its timer, and limits', build: true,
        steps: [
          { t: 'learn', h: 'From a script to a job systemd runs',
            md: 'The app on this machine writes its log to /var/log/app.log. This build turns a two-line count of its errors into a job that systemd runs every morning, with its output in the journal and a limit on what it may use.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            code: `cat /var/log/app.log` },
          { t: 'code', q: 'Stage 1. Write a script, `app-report`, that prints `Errors: N` and then `Warnings: N`, counting the lines of /var/log/app.log that contain ERROR and WARN. Install it in /usr/local/bin with `sudo install -m 755`. Give it a one-shot service, `app-report.service`, start it, and show what it logged with `journalctl -u app-report -o cat`.', starter: ``,
            hideGoal: true, verify: 'sudo systemctl start app-report.service; journalctl -u app-report -o cat -g "^(Errors|Warnings):" | tail -2', alt: `echo "2026-12-06 10:25:00 ERROR disk full" >> /var/log/app.log`,
            must: [[/Type\s*=\s*oneshot/, 'Make it a one-shot service, with `Type=oneshot`, since it runs and finishes.'], [/install\s+(-\w+\s+)*-m\s*0?755/, 'Put the script in place with `sudo install -m 755`.']],
            nudge: 'The script counts with `grep -c`. The service needs `Type=oneshot` and `ExecStart=` with the script’s full path, then `daemon-reload` and `start`.',
            hint: 'Script: `echo "Errors: $(grep -c ERROR $log)"` and the same for WARN. `sudo install -m 755 app-report /usr/local/bin/`. Service: `[Service]`, `Type=oneshot`, `ExecStart=/usr/local/bin/app-report`. Then copy it to /etc/systemd/system, `daemon-reload`, `start app-report.service`, and `journalctl -u app-report -o cat`.',
            sol: L5_R1 },
          { t: 'code', carry: true, q: 'Stage 2. Give it a timer, `app-report.timer`, that runs it every day at 06:00 and catches up if the machine was off. Enable it and start it in one go, and list it.',
            starter: L5_R1 + `\n`, hideGoal: true, verify: 'systemctl list-timers app-report; systemctl is-enabled app-report.timer; grep -ci "^persistent=true" /etc/systemd/system/app-report.timer',
            must: [[/OnCalendar\s*=/, 'Say when with `OnCalendar=`.'], [/enable\s+--now|--now\s+enable/, 'Enable it and start it in one go, with `enable --now`.']],
            nudge: 'Every day at six is `*-*-* 06:00:00`, or `06:00` on its own. The timer needs an `[Install]` section to be enabled.',
            hint: 'A timer file with `OnCalendar=*-*-* 06:00:00`, `Persistent=true` and `WantedBy=timers.target`, copied to /etc/systemd/system. Then `sudo systemctl daemon-reload`, `sudo systemctl enable --now app-report.timer` and `systemctl list-timers app-report`.',
            sol: L5_R2 },
          { t: 'code', carry: true, q: 'Stage 3. Keep it from ever hogging the machine. In a drop-in file for `app-report.service`, limit it to 50M of memory and 20% of one processor. Reload, and show both limits with `systemctl show`: `MemoryMax`, then `CPUQuotaPerSecUSec`.',
            starter: L5_R2 + `\n`, hideGoal: true, verify: 'systemctl show app-report -p MemoryMax; systemctl show app-report -p CPUQuotaPerSecUSec; systemctl cat app-report | grep -c "^# "',
            must: [[/app-report\.service\.d/, 'Put the limits in a drop-in file, in app-report.service.d.']],
            nudge: 'The settings are `MemoryMax=` and `CPUQuota=`, under `[Service]`. In `printf`, a percent sign is written `%%`.',
            hint: '`d=/etc/systemd/system/app-report.service.d`, `sudo mkdir -p $d`, a limits.conf with `[Service]`, `MemoryMax=50M` and `CPUQuota=20%`, copied into `$d`. Then `sudo systemctl daemon-reload` and the two `systemctl show` lines.',
            sol: L5_R3,
            why: 'A job, a clock and limits, each in its own small file, all visible with `systemctl cat` and `list-timers`. When something goes wrong at six in the morning, `journalctl -u app-report` will already know what happened.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'lx18', title: 'Who may do what',
    lessons: [
      {
        id: 'lx18l1', title: 'Permissions, further', blurb: 'umask, folders a team can share, and access lists',
        steps: [
          { t: 'learn', h: 'Where 644 comes from',
            md: 'A new file starts from `rw-rw-rw-` and a new folder from `rwxrwxrwx`. The umask takes permissions away: `0022` takes away writing for the group and for everyone else, which is why files arrive as 644 and folders as 755.\n\nMany systems give each user a group of their own and use `0002` instead. This machine uses `0022`.',
            code: `umask\ntouch new.txt\nmkdir newdir\nls -ld new.txt newdir` },
          { t: 'learn', h: 'Private from the start',
            md: '`umask 077` makes everything new private to you. A script that writes keys or passwords should set it before it writes anything, rather than tidying up with `chmod` afterwards, when for a moment the file was readable.\n\n`umask -S` shows what’s left, rather than what’s taken away.',
            code: `umask 077\necho "token=7f3a9c" > token.txt\nls -l token.txt\numask -S` },
          { t: 'choice', q: 'With `umask 027`, what permissions does a new file get?',
            opts: ['`-rw-r-----`', '`-rw-rw-r--`', '`-rwxr-x---`', '`-rw-------`'], a: 0,
            why: 'Start from `rw-rw-rw-`. 0 takes nothing from you, 2 takes writing from the group, and 7 takes everything from others. A folder would get `rwxr-x---`.' },
          { t: 'learn', h: 'A folder a team can share',
            md: 'The 2 in front of `2775` is the set-group-ID bit. On a folder, it makes every new file inside take the folder’s group, rather than its maker’s, so the whole team keeps access. `ls -l` shows it as an s.\n\nA new group membership counts from your next login, so kim, who is in the group already, makes the file. `sudo -u` runs one command as another user.',
            setup: L5_TEAM, code: `sudo mkdir /srv/team\nsudo chgrp editors /srv/team\nsudo chmod 2775 /srv/team\nls -ld /srv/team\nsudo -u kim touch /srv/team/plan.txt\nls -l /srv/team` },
          { t: 'learn', h: 'One more person: access lists',
            md: 'Owner, group and others aren’t always enough. An access list gives one more user, or group, their own permissions. `setfacl -m u:kim:r` lets kim read, `getfacl` shows the list, and `ls -l` marks the file with a +.\n\nThe mask caps what the extra entries may do, and `ls -l` shows it where the group’s permissions usually are.',
            setup: L5_TEAM, oops: true, code: `sudo -u kim cat documents/budget.csv\nsetfacl -m u:kim:r documents/budget.csv\nls -l documents/budget.csv\ngetfacl documents/budget.csv\nsudo -u kim cat documents/budget.csv` },
          { t: 'learn', h: 'Defaults for a folder',
            md: 'With `-d`, an entry goes on a folder as a default, which everything made inside it inherits. `rwX` means read and write, and open folders: a capital X gives the x only to folders, and to files that already have one.\n\nThe new file here is writable by the group, whatever the maker’s umask says. `setfacl -x` removes one entry, and `-b` all of them.',
            setup: L5_TEAM + `\nmkdir /srv/team\nchgrp editors /srv/team\nchmod 2775 /srv/team`, code: `sudo setfacl -d -m g:editors:rwX /srv/team\nsudo -u jo touch /srv/team/minutes.txt\ngetfacl /srv/team/minutes.txt` },
          { t: 'choice', q: '`ls -l` shows `drwxrwsr-x+`. What do the s and the + tell you?',
            opts: ['New files take its group, and it has an access list', 'It runs as its owner, and has been changed today', 'It’s shared over the network, and it’s read-only', 'It belongs to the sudo group, and is encrypted'], a: 0,
            why: 'An s in the group’s place is set-group-ID: on a folder, new files inherit its group. The + means there’s more to see with `getfacl`.' },
          { t: 'blank', q: 'Let the user jo read and write report.txt', code: `setfacl -m ___:jo:rw report.txt`, gaps: ['u'],
            opts: ['u', 'g', 'o', 'm'],
            why: '`u:` is a user, `g:` a group, and `m::` the mask. `o::` is everyone else, and takes no name.' },
          { t: 'code', q: 'documents/budget.csv is private to you. Let kim read it, and nobody else, without changing its owner or its group. Then prove it works by reading it as kim.', starter: ``, setup: L5_TEAM,
            alt: `echo "insurance,31" >> /home/sam/documents/budget.csv`, show: true, must: [[/sudo\s+-u\s*kim\b/, 'Prove it by reading the file as kim, with `sudo -u kim`.']],
            nudge: 'An access list entry for one user, with just r. Then `sudo -u kim` and the command to read it.',
            hint: '`setfacl -m u:kim:r documents/budget.csv`, then `sudo -u kim cat documents/budget.csv`.',
            sol: `setfacl -m u:kim:r documents/budget.csv\nsudo -u kim cat documents/budget.csv` },
          { t: 'code', q: 'Make a folder /srv/share for the group editors: owned by root, its group editors, and permissions 2775, so that new files inside take the group. Then make an empty file, hello.txt, in it as jo, and list the folder with `ls -l`.', starter: ``, setup: L5_TEAM,
            nudge: '`chgrp` sets the group. In 2775, the 2 is what makes new files inherit it.',
            hint: '`sudo mkdir /srv/share`, `sudo chgrp editors /srv/share`, `sudo chmod 2775 /srv/share`, `sudo -u jo touch /srv/share/hello.txt` and `ls -l /srv/share`.',
            sol: `sudo mkdir /srv/share\nsudo chgrp editors /srv/share\nsudo chmod 2775 /srv/share\nsudo -u jo touch /srv/share/hello.txt\nls -l /srv/share` },
          { t: 'fix', q: 'This script writes a key that everyone on the machine can read. Make every file it writes private to its owner from the start, with one line near the top of the script.',
            starter: `cat > keygen.sh << 'EOF'\n#!/bin/bash\necho "key=7f3a9c" > api.key\nEOF\nchmod +x keygen.sh\n./keygen.sh\nls -l api.key`,
            verify: 'rm -f api.key; ./keygen.sh; ls -l api.key',
            mustNot: [[/chmod\s+(0?600|u=rw|go-)/, 'Set the umask before the file is written, rather than changing it afterwards with `chmod`.']],
            nudge: 'The umask set inside a script lasts while the script runs.',
            hint: 'Put `umask 077` straight after `#!/bin/bash`.',
            sol: `cat > keygen.sh << 'EOF'\n#!/bin/bash\numask 077\necho "key=7f3a9c" > api.key\nEOF\nchmod +x keygen.sh\n./keygen.sh\nls -l api.key` }
        ]
      },
      {
        id: 'lx18l2', title: 'sudo, one rule at a time', blurb: 'Rules in /etc/sudoers.d, checked with visudo before they count',
        steps: [
          { t: 'learn', h: 'Who may use sudo',
            md: 'sudo’s rules live in /etc/sudoers, and in the files in /etc/sudoers.d. `sudo -l` shows what you may run. Sam is in the group sudo, and the line `%sudo ALL=(ALL:ALL) ALL` lets that group run anything, as anyone.\n\nThe % means a group. A line without one names a single user.',
            code: `sudo -l\nsudo grep "^%sudo" /etc/sudoers` },
          { t: 'learn', h: 'A rule of your own',
            md: 'A rule says who, on which machines, as whom, and what: `%web ALL=(root) /usr/bin/systemctl reload nginx` lets the group web reload nginx as root, and nothing more.\n\nWrite it in a file of your own, check it with `visudo -cf`, then put it in place with `install -m 440`: sudo’s files are read-only, even for root. `sudo -l -U` shows what someone else may run.',
            setup: L5_WEB, code: `echo "%web ALL=(root) /usr/bin/systemctl reload nginx" > web.rule\nsudo visudo -cf web.rule\nsudo install -m 440 web.rule /etc/sudoers.d/web\nsudo -l -U kim` },
          { t: 'learn', h: 'What visudo catches', oops: true,
            md: '`visudo -c` reads a file the way sudo will, and points at the first mistake: here a comma with nothing after it, and a command without its full path. Every command in a rule needs one, or anyone could put a program of the same name earlier in their PATH.',
            code: `echo "%web ALL=(root) /usr/bin/whoami," > a.rule\nsudo visudo -cf a.rule\necho "kim ALL=(root) NOPASSWD: whoami" > b.rule\nsudo visudo -cf b.rule` },
          { t: 'choice', q: 'Why check a rule with `visudo -cf` before it goes into /etc/sudoers.d?',
            opts: ['sudo complains about a broken file on every use, and ignores it', 'A file that hasn’t been checked is never read by sudo at all', 'visudo is what gives the file its permissions of 440', 'Checking makes the rule take effect without a new login'], a: 0,
            why: 'A broken rule fills every `sudo` with error messages, and the access it was meant to give is lost. A mistake in /etc/sudoers itself is worse. Checking first costs a second.' },
          { t: 'learn', h: 'Too generous by accident',
            md: 'A rule is only as narrow as its command. Allowing `/usr/bin/systemctl` with nothing after it lets someone stop any service. Allowing an editor, a shell or a tool that runs other commands, such as `vim`, `bash` or `find`, is the same as allowing everything, because each of them can start a shell as root.\n\nName the exact command, with its arguments.' },
          { t: 'choice', q: 'Which rule safely lets the web team pick up changes to nginx’s settings?',
            opts: ['`%web ALL=(root) /usr/bin/systemctl reload nginx`', '`%web ALL=(root) /usr/bin/systemctl`', '`%web ALL=(root) /usr/bin/vim /etc/nginx/nginx.conf`', '`%web ALL=(ALL) NOPASSWD: ALL`'], a: 0,
            why: 'The first allows exactly one command. The second could stop anything; vim can run a shell, so the third gives full root; and the last gives everything, without even a password.' },
          { t: 'blank', q: 'Check a file of rules before it goes in', setup: L5_WEB, code: `echo "%web ALL=(root) /usr/bin/whoami" > w.rule\nsudo visudo ___ w.rule`, gaps: ['-cf'],
            opts: ['-cf', '-l', '-e', '-s'],
            why: '`-c` checks rather than edits, and `-f` names the file. Without `-f`, `visudo -c` checks /etc/sudoers and everything it includes.' },
          { t: 'code', q: 'Let the group backup run /usr/local/bin/backup.sh as root, and nothing else. Write the rule in a file of your own, check it with `visudo`, put it in place as /etc/sudoers.d/backup with permissions 440, and list what jo may run.', starter: ``,
            setup: `groupadd backup\nuseradd -m jo\nusermod -aG backup jo\nprintf '#!/bin/bash\\necho done\\n' > /usr/local/bin/backup.sh\nchmod 755 /usr/local/bin/backup.sh`,
            hideGoal: true, verify: 'sudo -l -U jo | tail -1; stat -c "%a %U" /etc/sudoers.d/backup; sudo visudo -c | tail -1',
            must: [[/visudo\s+(-\w+\s+)*-c|visudo\s+-\w*c/, 'Check the rule with `visudo -cf` before it goes in.']],
            nudge: 'Who is `%backup`, the machines are `ALL`, and as whom is `(root)`. The command needs its full path.',
            hint: '`echo "%backup ALL=(root) /usr/local/bin/backup.sh" > backup.rule`, `sudo visudo -cf backup.rule`, `sudo install -m 440 backup.rule /etc/sudoers.d/backup`, `sudo -l -U jo`.',
            sol: `echo "%backup ALL=(root) /usr/local/bin/backup.sh" > backup.rule\nsudo visudo -cf backup.rule\nsudo install -m 440 backup.rule /etc/sudoers.d/backup\nsudo -l -U jo` },
          { t: 'fix', q: 'This rule went in without a check. Now every `sudo` complains, and kim still can’t reload nginx. Fix the rule, check it before it goes in again, and list what kim may run.', setup: L5_WEB,
            starter: `echo "%web ALL=(root) /usr/bin/systemctl reload nginx," > web.rule\nsudo install -m 440 web.rule /etc/sudoers.d/web\nsudo -l -U kim`,
            verify: 'sudo -l -U kim | tail -1; sudo visudo -c | tail -1',
            must: [[/visudo\s+(-\w+\s+)*-c|visudo\s+-\w*c/, 'Check the rule with `visudo -cf` before it goes in again.']],
            nudge: 'Read where visudo’s little arrow points. A list of commands can’t end with a comma.',
            hint: 'Take the comma off the end of the rule, then add `sudo visudo -cf web.rule` before the `install` line.',
            sol: `echo "%web ALL=(root) /usr/bin/systemctl reload nginx" > web.rule\nsudo visudo -cf web.rule\nsudo install -m 440 web.rule /etc/sudoers.d/web\nsudo -l -U kim` }
        ]
      },
      {
        id: 'lx18l3', title: 'Build: a team’s own corner', blurb: 'Three stages: a shared folder, access lists, and one sudo rule', build: true,
        steps: [
          { t: 'learn', h: 'Room for a team',
            md: 'kim and jo look after a small website together, and ana checks it now and then. This build gives them a folder where every file stays theirs to share, read-only access for ana, and permission to reload the web server, and nothing more.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: L5_WEB, code: `id kim\nid jo\nid ana` },
          { t: 'code', q: 'Stage 1. Make /srv/site, with the group web and permissions 2775. As kim, write `<h1>Our site</h1>` into /srv/site/index.html, using `tee`. Then show the folder with `ls -ld`, and what’s in it with `ls -l`.', starter: ``, setup: L5_WEB,
            hideGoal: true, verify: 'ls -ld /srv/site; ls -l /srv/site',
            nudge: 'A redirect would be done by your own shell, as sam. With `sudo -u kim tee`, kim writes the file.',
            hint: '`sudo mkdir /srv/site`, `sudo chgrp web /srv/site`, `sudo chmod 2775 /srv/site`, `echo "<h1>Our site</h1>" | sudo -u kim tee /srv/site/index.html`, then the two `ls` lines.',
            sol: L5_T1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a default entry so that the group web can always write new files in /srv/site, whatever anyone’s umask. Let ana read the folder and open it, now and for new files, without writing. Then, as jo, make about.html, and show its access list with `getfacl -p`.',
            starter: L5_T1 + `\n`, setup: L5_WEB, hideGoal: true, verify: 'getfacl -p /srv/site; getfacl -p /srv/site/about.html; sudo -u ana touch /srv/site/x.html',
            must: [[/setfacl\s+(-\w+\s+)*-d|setfacl\s.*\bd(efault)?:/, 'Use a default entry, with `setfacl -d`, so that new files inherit it.']],
            nudge: 'Three `setfacl` lines: a default for the group, an entry for ana on the folder now, and a default for ana. `rX` gives reading, and opening folders.',
            hint: '`sudo setfacl -d -m g:web:rwX /srv/site`, `sudo setfacl -m u:ana:rX /srv/site`, `sudo setfacl -d -m u:ana:rX /srv/site`, then `sudo -u jo touch /srv/site/about.html` and `getfacl -p /srv/site/about.html`.',
            sol: L5_T2 },
          { t: 'code', carry: true, q: 'Stage 3. Let the group web run `/usr/bin/systemctl reload nginx` as root, and nothing else. Check the rule before it goes in, install it as /etc/sudoers.d/web with permissions 440, and list what kim may run.',
            starter: L5_T2 + `\n`, setup: L5_WEB, hideGoal: true, verify: 'sudo -l -U kim | tail -1; sudo -l -U ana; stat -c "%a" /etc/sudoers.d/web; sudo visudo -c | tail -1',
            must: [[/visudo\s+(-\w+\s+)*-c|visudo\s+-\w*c/, 'Check the rule with `visudo -cf` before it goes in.']],
            nudge: 'The rule names the group with a %, and the command in full, with its arguments.',
            hint: '`echo "%web ALL=(root) /usr/bin/systemctl reload nginx" > web.rule`, `sudo visudo -cf web.rule`, `sudo install -m 440 web.rule /etc/sudoers.d/web` and `sudo -l -U kim`.',
            sol: L5_T3,
            why: 'Each person has exactly what their job needs: the team shares every file without anyone running `chmod`, ana can look and not touch, and the only power the team borrows from root is one command.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'lx19', title: 'A busy machine',
    lessons: [
      {
        id: 'lx19l1', title: 'Load and memory', blurb: 'What uptime, free and top really say',
        steps: [
          { t: 'learn', h: 'Load, against cores',
            md: 'The load average is how many programs were running, or waiting to run, averaged over the last 1, 5 and 15 minutes. On Linux it also counts programs stuck waiting for the disk.\n\nIt only means something next to the number of processors. With 4, a load of 4 is fully busy. 4.37 is a little more work than it can do, and the three numbers say it has been building up.',
            setup: L5_BUSY, code: `uptime\nnproc` },
          { t: 'choice', q: 'A machine with 4 processors shows load averages of 8.10, 7.95, 7.80. What does that tell you?',
            opts: ['About twice the work it can do, steadily, for at least 15 minutes', 'It’s using 8% of its processors, which is nothing to worry about', 'A sudden spike in the last minute, which is already dying away', 'Eight programs have crashed in the last quarter of an hour'], a: 0,
            why: 'Load is a count, not a percentage. 8 on 4 processors means, on average, four programs waiting their turn, and the three numbers are close, so it isn’t a passing spike.' },
          { t: 'learn', h: 'What free really says',
            md: '`free -h` splits memory into used, free and buff/cache. The cache is files Linux kept in memory because there was room, and it hands that back the moment a program needs it, so a small free figure is normal.\n\nThe column to watch is available. Swap in use usually means memory ran short at some point, and the disk stood in for it, slowly.',
            setup: L5_BUSY, code: `free -h` },
          { t: 'choice', q: 'free shows: free 431Mi, buff/cache 2.6Gi, available 2.9Gi, swap used 0B. Is the machine short of memory?',
            opts: ['No: most of the cache can be handed back when needed', 'Yes: only 431Mi is free, so programs will be refused', 'Yes: the cache is taking memory programs should have', 'No: swap is empty, so it has plenty of disk to spare'], a: 0,
            why: 'Available counts the free memory and the cache that can be given back. 2.9Gi is plenty, and no swap is being used.' },
          { t: 'learn', h: 'Who’s using it',
            md: '`top` keeps updating until you press q. `-b -n 1` prints one screenful instead, which can go down a pipe. Its header repeats the load, and splits the processors’ time: `us` for programs, `sy` for the system, `id` for idle, and `wa` for waiting on the disk.\n\n`ps -eo` lists every process with the columns you choose, and `--sort=-%mem` puts the biggest first.',
            setup: L5_BUSY, code: `top -b -n 1 | head -10\nps -eo pid,user,%mem,comm --sort=-%mem | head -4` },
          { t: 'learn', h: 'When memory runs out',
            md: 'If memory and swap both run out, the kernel’s out-of-memory killer stops a program to save the rest, usually the biggest. The program simply vanishes, and the reason is only in the kernel’s messages. `journalctl -k` shows those, and `-g` finds the line.',
            setup: L5_BUSY, code: `journalctl -k -g "out of memory"` },
          { t: 'blank', q: 'List the processes using the most memory first', setup: L5_BUSY, code: `ps -eo pid,%mem,comm --sort=___%mem | head -3`, gaps: ['-'],
            opts: ['-', '+', '!', '~'],
            why: 'A minus in front of a column sorts it from biggest to smallest. `+`, or nothing, sorts smallest first.' },
          { t: 'code', q: 'Show the three processes using the most memory, biggest first, with the columns pid, user, %mem and comm, and the heading line above them.', starter: ``, setup: L5_BUSY,
            alt: `sim procmem 2702 33.0`,
            nudge: '`ps -eo` with the four columns, `--sort=-%mem`, and `head`. The heading is a line too.',
            hint: '`ps -eo pid,user,%mem,comm --sort=-%mem | head -4`',
            sol: `ps -eo pid,user,%mem,comm --sort=-%mem | head -4` },
          { t: 'code', q: 'Print how much memory is available, in MiB, as a number on its own.', starter: ``, setup: L5_BUSY,
            alt: `sim memory 15702 4100 6200 0`,
            nudge: '`free -m` gives the figures in MiB. Available is the seventh column of the line starting `Mem:`.',
            hint: '`free -m | awk \'/^Mem:/ {print $7}\'`',
            sol: `free -m | awk '/^Mem:/ {print $7}'` },
          { t: 'code', q: 'A training job vanished at about 09:41. Show the kernel’s messages from between 09:40 and 09:45 that mention memory.', starter: ``, setup: L5_BUSY,
            alt: `sim oom 2655 node 09:43:30`,
            nudge: '`journalctl -k` is the kernel’s messages. `--since` and `--until` take a time, and `-g` a pattern.',
            hint: '`journalctl -k --since 09:40 --until 09:45 -g memory`',
            sol: `journalctl -k --since 09:40 --until 09:45 -g memory` }
        ]
      },
      {
        id: 'lx19l2', title: 'Who goes first', blurb: 'nice and renice: sharing the processor politely',
        steps: [
          { t: 'learn', h: 'Niceness',
            md: 'Every process has a niceness, from -20 to 19, and 0 by default. The higher it is, the more readily it lets others go first, so a long job at 19 hardly slows anything down.\n\n`ps -o` shows it in the NI column. `top` shows it too, beside PR, the priority the kernel works out from it.',
            setup: L5_BUSY, code: `ps -o pid,ni,%cpu,comm -p 2650\ntop -b -n 1 | sed -n '7,8p'` },
          { t: 'learn', h: 'Starting kind',
            md: '`nice -n 10` starts a program at niceness 10. Anyone may make their own programs kinder, so a long job can start that way, and nobody using the machine notices it.',
            setup: L5_ENC, code: `nice -n 10 ./encode.sh &\nps -o pid,ni,cmd` },
          { t: 'learn', h: 'Changing your mind',
            md: '`renice` changes a program that’s already running. You may raise your own programs’ niceness, but taking it back down, or touching other people’s, needs root.',
            setup: L5_BUSY, oops: true, code: `renice -n 15 -p 2650\nrenice -n 5 -p 2650\nsudo renice -n 5 -p 2650` },
          { t: 'choice', q: 'Sam’s job is running at niceness 10. Sam runs `renice -n 5` on it, without sudo. What happens?',
            opts: ['It’s refused: only root may make a program less kind', 'It works, because it’s Sam’s own program to change', 'It works, but only once the job has finished', 'The job is restarted at niceness 5 from the start'], a: 0,
            why: 'Lowering niceness is asking for more than your share, so it needs root. Otherwise anyone could put their own programs ahead of everybody else’s.' },
          { t: 'blank', q: 'Make process 2650 kinder', setup: L5_BUSY, code: `renice -n 15 ___ 2650`, gaps: ['-p'],
            opts: ['-p', '-n', '-u', '-g'],
            why: '`-p` says the numbers that follow are process IDs. `-u` would change every program a user runs.' },
          { t: 'learn', h: 'Kind by design',
            md: 'A service can be kind from the start: `Nice=10` in its `[Service]` section, beside limits such as `CPUQuota=`. Niceness only shares out spare time politely; a quota is a hard cap.',
            setup: L5_JOB + `\nmkdir -p /etc/systemd/system/backup.service.d\nprintf '[Service]\\nNice=10\\n' > /etc/systemd/system/backup.service.d/nice.conf\nsystemctl daemon-reload`, code: `systemctl cat backup\nsystemctl show backup -p Nice` },
          { t: 'code', q: 'The training job, process 2650, is hogging the processor. Make it as kind as it can be, niceness 19, and then show its pid, ni and comm with `ps`.', starter: ``, setup: L5_BUSY,
            must: [[/renice/, 'Change the running job with `renice`.']],
            nudge: '`renice -n` and the new value, then `-p` and the process ID. Raising your own program’s niceness needs no sudo.',
            hint: '`renice -n 19 -p 2650`, then `ps -o pid,ni,comm -p 2650`.',
            sol: `renice -n 19 -p 2650\nps -o pid,ni,comm -p 2650` },
          { t: 'code', q: 'Start ./encode.sh in the background at niceness 15. Then list your processes with the columns pid, ni and cmd.', starter: ``, setup: L5_ENC,
            show: true, must: [[/\bnice\b/, 'Start it with `nice`.']],
            nudge: '`nice -n 15` goes in front of the command, and `&` on the end.',
            hint: '`nice -n 15 ./encode.sh &`, then `ps -o pid,ni,cmd`.',
            sol: `nice -n 15 ./encode.sh &\nps -o pid,ni,cmd` },
          { t: 'fix', q: 'The training job was made kinder by mistake, and now it should go back to niceness 0. This is refused. Fix it, and show its pid, ni and comm.', setup: L5_BUSY + `\nsim nice 2650 10`,
            starter: `renice -n 0 -p 2650\nps -o pid,ni,comm -p 2650`, must: [[/sudo\s+renice/, 'Taking niceness back down needs `sudo`.']],
            nudge: 'Going from 10 down to 0 asks for more than a fair share.',
            hint: 'Put `sudo` in front of `renice`.',
            sol: `sudo renice -n 0 -p 2650\nps -o pid,ni,comm -p 2650` }
        ]
      },
      {
        id: 'lx19l3', title: 'Build: why is it slow?', blurb: 'Three stages: the load, the memory, and who to blame', build: true,
        steps: [
          { t: 'learn', h: 'An answer in one command',
            md: '“The machine is slow” has a few usual causes: too much work for the processors, too little memory, or one program taking everything. This build makes `slow.sh`, which checks each in turn, names the busiest programs when something is wrong, and ends with an exit code.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: L5_BUSY, code: `uptime\nfree -m` },
          { t: 'code', q: 'Stage 1. Write slow.sh. It reads the 1-minute load from `uptime` and the number of processors from `nproc`. If the whole-number part of the load is at least the number of processors, it prints `load 4.37 on 4 cores: BUSY`, and otherwise the same with `ok`, using the real figures. Make it runnable, and run it.', starter: ``, setup: L5_BUSY,
            hideGoal: true, verify: './slow.sh', alt: `sim load 0.42 0.61 0.80`,
            nudge: '`sed` can throw away everything up to `load average: `, and `cut -d, -f1` keeps the first number. Whole numbers only in `[ ]`: `${load%.*}` cuts off the decimal part.',
            hint: '`cores=$(nproc)`, `load=$(uptime | sed \'s/.*load average: //\' | cut -d, -f1)`, then `if [ "${load%.*}" -ge "$cores" ]; then echo "load $load on $cores cores: BUSY"; else echo "load $load on $cores cores: ok"; fi`.',
            sol: L5_S1 },
          { t: 'code', carry: true, q: 'Stage 2. Add the memory. Read the available memory in MiB from `free -m`, and print `memory 727 MiB available: LOW` if it’s under 1000, or the same with `ok`.',
            starter: L5_S1 + `\n`, setup: L5_BUSY, hideGoal: true, verify: './slow.sh', alt: `sim memory 15702 4100 6200 0`,
            nudge: 'Available is the seventh column of the `Mem:` line of `free -m`.',
            hint: '`avail=$(free -m | awk \'/^Mem:/ {print $7}\')`, then an `if` with `[ "$avail" -lt 1000 ]`.',
            sol: L5_S2 },
          { t: 'code', carry: true, q: 'Stage 3. Count the problems. If there were any, list the three busiest processes, by processor, with `ps -eo pid,user,%cpu,%mem,comm --sort=-%cpu` and its heading, and finish with exit code 1.',
            starter: L5_S2 + `\n`, setup: L5_BUSY, hideGoal: true, verify: './slow.sh; echo "code $?"', alt: `sim load 0.42 0.61 0.80\nsim memory 15702 4100 6200 0`,
            must: [[/--sort=-%cpu|--sort\s+-%cpu|--sort=-pcpu/, 'Sort the list by processor, busiest first, with `--sort=-%cpu`.'], [/\bexit\s+1\b/, 'Finish with `exit 1` when something was wrong.']],
            nudge: 'Start a `problems=0` count, add one wherever the script prints BUSY or LOW, and test it at the end.',
            hint: '`problems=$((problems + 1))` beside each warning. At the end: `if [ "$problems" -gt 0 ]; then ps -eo pid,user,%cpu,%mem,comm --sort=-%cpu | head -4; exit 1; fi`.',
            sol: L5_S3,
            why: 'Load against cores, memory that’s really available, and the names of the culprits: the three questions worth asking first, answered in a second. The exit code means a timer or a monitor can run it too.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'lx20', title: 'A tool of your own, installed',
    lessons: [
      {
        id: 'lx20l1', title: 'Options with long names', blurb: 'Long options, a help page, and the exit codes people expect',
        steps: [
          { t: 'learn', h: 'What people expect of a command',
            md: 'Real commands share habits. `-n` has a long twin, `--dry-run`, that’s easier to read in a script. `--help` explains the command and exits with 0. A mistake gets a short message on the error stream, a pointer to `--help`, and an exit code that isn’t 0, often 2.\n\ngetopts only reads short options, so long ones need a loop of your own, which this lesson builds.',
            setup: L5_DL, code: `ls -l downloads\nfind downloads -type f -mtime +30` },
          { t: 'learn', h: 'Reading long options',
            md: 'A `while` loop looks at `$1`, and `shift` moves the next argument along. An option with a value takes it from `$2`, and shifts once more. `--keep=7` arrives as one word, so `${1#*=}` keeps what comes after the =.\n\nThe first word that isn’t an option ends the loop, and what’s left are the other arguments.',
            setup: L5_DL, code: L5_ARGS + `\n./args.sh --dry-run --keep 7\n./args.sh --keep=14 photos\n./args.sh` },
          { t: 'choice', q: 'Why read the options with a `while` and `case` loop, rather than with getopts?',
            opts: ['getopts reads only short options, such as -k', 'getopts can’t give an option a value of its own', 'getopts only works in scripts that bash runs', 'A case loop reads the options more quickly'], a: 0,
            why: 'getopts handles `-k 7` and grouped flags such as `-nv`, but not `--keep`. Many scripts accept both, as this one does.' },
          { t: 'learn', h: 'A help page',
            md: 'A usage message in the house style of Linux tools: what to type, one line on what it does, then each option, short and long. Keep it in a function, print it with a here-document, and send it to the normal output for `--help`, so that it can be read with `less` or searched with `grep`.',
            code: L5_HELP + `\nusage` },
          { t: 'blank', q: 'Keep what comes after the = in `--keep=14`', code: `opt=--keep=14\necho "\${opt#___}"`, gaps: ['*='],
            opts: ['*=', '=*', '%=*', '#='],
            why: '`#` trims the shortest match from the front, and `*=` matches everything up to and including the first =. What’s left is 14.' },
          { t: 'code', q: 'Write `ver.sh`, which reads its options in a `while` and `case` loop. `-V` or `--version` prints `ver 1.2.0` and exits with 0. Any other option prints `ver: unknown option: OPTION` on the error stream and exits with 2. Make it runnable, and run it with `--version`.', starter: ``,
            hideGoal: true, verify: './ver.sh --version; echo "code $?"; ./ver.sh -V; ./ver.sh --nope; echo "code $?"; ./ver.sh --nope 2>/dev/null',
            must: [[/case\s/, 'Read the options with a `case`.'], [/>&2/, 'Send the message about an unknown option to the error stream with `>&2`.']],
            nudge: 'Two choices in the `case`: `-V|--version)` and `-*)`. Each ends with its `exit`.',
            hint: '`while [ $# -gt 0 ]; do case "$1" in -V|--version) echo "ver 1.2.0"; exit 0 ;; -*) echo "ver: unknown option: $1" >&2; exit 2 ;; esac; shift; done`.',
            sol: `cat > ver.sh << 'EOF'\n#!/bin/bash\nwhile [ $# -gt 0 ]; do\n  case "$1" in\n    -V|--version) echo "ver 1.2.0"; exit 0 ;;\n    -*) echo "ver: unknown option: $1" >&2\n        exit 2 ;;\n  esac\n  shift\ndone\nEOF\nchmod +x ver.sh\n./ver.sh --version` },
          { t: 'code', q: 'args.sh reads `--keep 7` and `--dry-run`. Run it so that it keeps 14 days, makes a dry run, and works on the folder photos, writing the number of days with an = sign.', starter: ``, setup: L5_DL + `\n` + L5_ARGS,
            must: [[/--keep=14/, 'Write the days as `--keep=14`.']],
            nudge: 'The options come first, in either order, and the folder last.',
            hint: '`./args.sh --keep=14 --dry-run photos`',
            sol: `./args.sh --keep=14 --dry-run photos` },
          { t: 'fix', q: 'This tool’s help goes to the error stream, so `./tidy.sh --help | grep keep` finds nothing, and its exit code says it failed. Make `--help` print to the normal output and exit with 0.', setup: L5_DL,
            starter: `cat > tidy.sh << 'EOF'\n#!/bin/bash\n${L5_HELP}\ncase "$1" in\n  -h|--help) usage >&2; exit 1 ;;\nesac\necho "tidying"\nEOF\nchmod +x tidy.sh\n./tidy.sh --help | grep keep`,
            verify: './tidy.sh --help | grep keep; ./tidy.sh -h > /dev/null; echo "code $?"',
            nudge: 'Asking for help isn’t a mistake. Only one line needs changing.',
            hint: 'Change that line to `-h|--help) usage; exit 0 ;;`.',
            sol: `cat > tidy.sh << 'EOF'\n#!/bin/bash\n${L5_HELP}\ncase "$1" in\n  -h|--help) usage; exit 0 ;;\nesac\necho "tidying"\nEOF\nchmod +x tidy.sh\n./tidy.sh --help | grep keep` }
        ]
      },
      {
        id: 'lx20l2', title: 'Installed properly', blurb: 'Settings in /etc, programs in /usr/local, and install',
        steps: [
          { t: 'learn', h: 'Defaults, settings, options',
            md: 'A tool that’s used every day takes its settings from three places, each overriding the one before: what’s written in the script, a settings file in /etc, and what’s typed on the command line.\n\nA settings file of `name=value` lines can be read with `.`, which runs it as part of the script.',
            code: `cat > tool.sh << 'EOF'\n#!/bin/bash\nkeep=30\nif [ -f tool.conf ]; then\n  . tool.conf\nfi\nkeep=\${1:-$keep}\necho "keep=$keep"\nEOF\nchmod +x tool.sh\n./tool.sh\necho "keep=7" > tool.conf\n./tool.sh\n./tool.sh 3` },
          { t: 'learn', h: 'A settings file is code',
            md: '`.` runs whatever is in the file. If someone else could write to it, they could make your tool, perhaps running as root, do anything. So a careful tool checks first: settings in /etc should belong to root, and nobody else may write to them.\n\n`stat -c` prints just the facts you ask for: `%U` the owner and `%a` the permissions as a number.',
            code: `echo "keep=7" > tidy.conf\nsudo cp tidy.conf /etc/tidy.conf\nstat -c "%U %a" /etc/tidy.conf\nstat -c "%U %a %n" /etc/passwd notes.txt` },
          { t: 'choice', q: 'A tool run by root reads /etc/tool.conf with `.`. The file belongs to sam. Why is that a problem?',
            opts: ['Sam could add any command, and root would run it', 'root can’t read a file that belongs to somebody else', 'The `.` command only reads files that belong to root', 'Settings files are ignored unless they end in .rc'], a: 0,
            why: 'Reading the file is running it. A line such as `rm -rf /srv` in it would run as root, so a settings file must be no easier to change than the tool itself.' },
          { t: 'learn', h: 'Where things go',
            md: 'apt looks after /usr/bin, and may replace anything there. Your own programs go in /usr/local/bin, which is on everyone’s PATH and which apt never touches. Settings go in /etc.\n\n`install` copies a file into place and sets its permissions in one step: `-m 755` for a program, `-m 644` for settings.',
            setup: L5_DL, code: `echo 'echo "tidy, from anywhere"' > tidy.sh\nsudo install -m 755 tidy.sh /usr/local/bin/tidy\nls -l /usr/local/bin\ncd documents\ntidy\nwhich tidy` },
          { t: 'choice', q: 'Why install your own tool in /usr/local/bin, rather than in /usr/bin?',
            opts: ['apt manages /usr/bin, and may overwrite what’s there', 'Programs in /usr/bin can only be run by root', 'Only /usr/local/bin is on the PATH of every user', 'Programs in /usr/bin have to be compiled, not scripts'], a: 0,
            why: 'Keeping your own programs apart means an update never clobbers them, and you can see at a glance what you added. /usr/bin is on the PATH too.' },
          { t: 'blank', q: 'Put the tool in place, runnable by everyone', code: `echo 'echo hi' > hi.sh\nsudo install -m ___ hi.sh /usr/local/bin/hi\nhi`, gaps: ['755'],
            opts: ['755', '644', '600', '777'],
            why: '755 lets everyone run it and only root change it. 644 couldn’t be run, and 777 would let anyone rewrite it.' },
          { t: 'code', q: 'Install `hello.sh` as a command called `hello` in /usr/local/bin, runnable by everyone. Then go into the documents folder and run `hello` by its name alone.', starter: ``,
            setup: `printf '#!/bin/bash\\necho "Hello from $(pwd)"\\n' > /home/sam/hello.sh`,
            show: true, must: [[/install\s/, 'Copy it into place with `install`.']],
            nudge: '`install -m` and the permissions, then the file and where it goes. /usr/local/bin belongs to root.',
            hint: '`sudo install -m 755 hello.sh /usr/local/bin/hello`, `cd documents`, `hello`.',
            sol: `sudo install -m 755 hello.sh /usr/local/bin/hello\ncd documents\nhello` },
          { t: 'code', q: 'Put a settings file in place as /etc/backup.conf, containing the line `keep=14`, owned by root with permissions 644, using `install`. Then show its owner and permissions with `stat -c "%U %a"`.', starter: ``,
            hideGoal: true, verify: 'stat -c "%U %a" /etc/backup.conf; cat /etc/backup.conf',
            must: [[/install\s+(-\w+\s+)*-m\s*0?644/, 'Put it in place with `sudo install -m 644`.']],
            nudge: 'Write the line into a file of your own first, then install it.',
            hint: '`echo "keep=14" > backup.conf`, `sudo install -m 644 backup.conf /etc/backup.conf`, `stat -c "%U %a" /etc/backup.conf`.',
            sol: `echo "keep=14" > backup.conf\nsudo install -m 644 backup.conf /etc/backup.conf\nstat -c "%U %a" /etc/backup.conf` },
          { t: 'fix', q: 'This check is meant to refuse a settings file that doesn’t belong to root, yet it passes a file that sam owns. Fix the test.',
            starter: `echo "keep=7" > /home/sam/tidy.conf\ncat > check.sh << 'EOF'\n#!/bin/bash\nif [ "$(stat -c %a "$1")" != root ]; then\n  echo "refused: $1" >&2\n  exit 1\nfi\necho "ok: $1"\nEOF\nchmod +x check.sh\n./check.sh /home/sam/tidy.conf`,
            verify: './check.sh /home/sam/tidy.conf; echo "code $?"; ./check.sh /etc/passwd; echo "code $?"', oops: true,
            nudge: 'Compare what `stat` prints with what the test expects. One letter is wrong.',
            hint: '`%a` gives the permissions, such as 644. The owner’s name is `%U`.',
            sol: `echo "keep=7" > /home/sam/tidy.conf\ncat > check.sh << 'EOF'\n#!/bin/bash\nif [ "$(stat -c %U "$1")" != root ]; then\n  echo "refused: $1" >&2\n  exit 1\nfi\necho "ok: $1"\nEOF\nchmod +x check.sh\n./check.sh /home/sam/tidy.conf` }
        ]
      },
      {
        id: 'lx20l3', title: 'Build: tidy, a tool for everyone', blurb: 'Three stages: options and help, settings, and installing it', build: true,
        steps: [
          { t: 'learn', h: 'A tool worth sharing',
            md: 'The downloads folder fills up with things nobody needs. This build makes `tidy`, which removes files older than a number of days, with a dry run to see first, a help page, settings in /etc, and a proper place on the machine.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: L5_DL, code: `ls -l downloads` },
          { t: 'code', q: 'Stage 1. Write tidy.sh. It reads its options in a `while` and `case` loop: `-k` or `--keep` DAYS (also `--keep=DAYS`), 30 if not given; `-n` or `--dry-run`; `-h` or `--help`, which prints the usage function from the lesson before and exits with 0; and any other option, which prints `tidy: unknown option: OPTION` and `Try \'tidy --help\'.` on the error stream and exits with 2. Then, for each file in the folder (downloads if none is given) older than the days to keep, it prints `would remove FILE` on a dry run, or removes it and prints `removed FILE`. Run it with `--dry-run`.', starter: ``, setup: L5_DL,
            hideGoal: true, verify: './tidy.sh --dry-run; ./tidy.sh --keep=3 -n; ./tidy.sh -k 50 -n downloads; ./tidy.sh --help | head -1; ./tidy.sh --what; echo "code $?"; ./tidy.sh -k 60; ls downloads',
            must: [[/case\s/, 'Read the options with a `case`.'], [/find\s/, 'Find the old files with `find` and `-mtime`.']],
            nudge: 'The loop from the last lesson, with two more choices: `-h|--help)` and `-*)`. Then `find "$folder" -type f -mtime +"$keep"`, and an `if` on `$dry` inside a `for` loop.',
            hint: 'After the loop: `folder=${1:-downloads}`, then `for f in $(find "$folder" -type f -mtime +"$keep"); do if [ "$dry" = yes ]; then echo "would remove $f"; else rm "$f"; echo "removed $f"; fi; done`.',
            sol: L5_D1 },
          { t: 'code', carry: true, q: 'Stage 2. Read settings from /etc/tidy.conf, after the built-in default and before the options, so that a line such as `keep=3` there changes the default. If the file exists but doesn’t belong to root, print `tidy: /etc/tidy.conf must belong to root` on the error stream and exit with 1. Then put a file saying `keep=3` there, and run a dry run.',
            starter: L5_D1 + `\n`, setup: L5_DL, hideGoal: true,
            verify: './tidy.sh --dry-run; ./tidy.sh -k 50 -n; sudo chown sam /etc/tidy.conf; ./tidy.sh -n; echo "code $?"',
            must: [[/stat\s+-c\s*['"]?%U/, 'Check the owner with `stat -c %U`.'], [/(^|\s)\.\s+["$\/]|source\s/m, 'Read the settings with `.`.']],
            nudge: 'The settings go after `keep=30` and before the loop that reads the options, so that options still win.',
            hint: 'After `keep=30`: `conf=/etc/tidy.conf`, then `if [ -f "$conf" ]; then if [ "$(stat -c %U "$conf")" != root ]; then echo "tidy: $conf must belong to root" >&2; exit 1; fi; . "$conf"; fi`. Below the script: `echo "keep=3" > tidy.conf` and `sudo cp tidy.conf /etc/tidy.conf`.',
            sol: L5_D2 },
          { t: 'code', carry: true, q: 'Stage 3. Install it for everyone, as `tidy` in /usr/local/bin, runnable by all. Then go into the documents folder, and show its help and where it lives with `which`.',
            starter: L5_D2 + `\n`, setup: L5_DL, hideGoal: true, verify: 'cd /tmp; tidy --help | head -2; tidy -n /home/sam/downloads; which tidy; stat -c "%U %a" /usr/local/bin/tidy',
            must: [[/install\s+(-\w+\s+)*-m\s*0?755/, 'Put it in place with `sudo install -m 755`.']],
            nudge: 'Once it’s in /usr/local/bin, its name alone works from any folder.',
            hint: '`sudo install -m 755 tidy.sh /usr/local/bin/tidy`, `cd documents`, `tidy --help` and `which tidy`.',
            sol: L5_D3,
            why: 'tidy behaves like the tools around it: long and short options, help that can be searched, clear errors with the usual exit codes, settings that only root can change, and a home in /usr/local where apt will never touch it. That completes Level 5, and the Linux course.' }
        ]
      }
    ]
  }
);
