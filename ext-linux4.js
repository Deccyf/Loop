/* Linux, Level 4 (units 13 to 16): patterns with grep -E, sed -E and awk, arrays and getopts, scripts that tidy up after
   themselves and report errors properly, and looking after a machine: disk space, failed services and a health check.
   The practice machine gained arrays, getopts, trap, mktemp, >&2, a script's errors kept apart when its output is sent
   somewhere, grep -h, sed -i.bak, sort -h, df for one disk, systemctl --failed, and sim disk and sim failed for setting a scene. */
var L4_WEB = `printf '2026-12-06 09:01:12 GET /index.html 200 512\\n2026-12-06 09:01:15 GET /shop/tea 200 2048\\n2026-12-06 09:02:03 POST /basket 302 0\\n2026-12-06 09:02:44 GET /shop/kettle 404 0\\n2026-12-06 09:03:10 GET /admin 403 0\\n2026-12-06 09:04:01 GET /shop/tea 200 2048\\n2026-12-06 09:05:30 GET /favicon.ico 404 0\\n2026-12-06 09:06:12 POST /checkout 500 0\\n' > access.log\nprintf 'Ada Lovelace,ada@example.com,07700 900123\\nAlan Turing,alan@example.org,07700900456\\nGrace Hopper,grace.hopper@example.com,+44 7700 900789\\nMary Jackson,,07700 900321\\nKatherine Johnson,kj@example,07700 900654\\n' > contacts.csv`;
var L4_LOGS = `mkdir logs\nprintf '09:00 started\\n09:05 ok\\n09:10 ok\\n' > logs/app.log\nprintf '09:00 started\\n09:02 ERROR disk full\\n09:07 ok\\n09:09 ERROR no reply\\n' > logs/db.log\nprintf '09:01 sent 4\\n09:30 sent 2\\n' > logs/mail.log`;
var L4_GREET = `cat > greet.sh << 'EOF'\n#!/bin/bash\nname=World\nloud=no\nwhile getopts "ln:" opt; do\n  case $opt in\n    l) loud=yes ;;\n    n) name=$OPTARG ;;\n  esac\ndone\nmsg="Hello, $name"\nif [ "$loud" = yes ]; then\n  msg=\${msg^^}\nfi\necho "$msg"\nEOF\nchmod +x greet.sh`;
var L4_GREET2 = L4_GREET.replace(`    n) name=$OPTARG ;;\n`, `    n) name=$OPTARG ;;\n    \\?) echo "Usage: greet.sh [-l] [-n name]" >&2\n       exit 2 ;;\n`);
var L4_DISK = `mkdir -p media/videos media/photos downloads\necho x > media/videos/holiday.mp4\necho x > media/videos/wedding.mp4\necho x > media/photos/summer.zip\necho x > downloads/installer.iso\necho x > downloads/notes.pdf\nsim size 2300M media/videos/holiday.mp4\nsim size 1400M media/videos/wedding.mp4\nsim size 600M media/photos/summer.zip\nsim size 900M downloads/installer.iso\nsim size 2M downloads/notes.pdf\nsim disk 91`;
var L4_SVC = `sim failed backup\nsim failed mailer 06:15:10\necho "Dec  6 06:00:02 loop backup[2011]: tar: /mnt/nas: Cannot open: No such file or directory" >> /var/log/syslog\necho "Dec  6 06:15:09 loop mailer[2040]: cannot reach smtp.example.com: connection refused" >> /var/log/syslog`;

/* The builds: each stage's model answer is the next stage's starting script */
var L4_W1 = `cat > weblog.sh << 'EOF'\n#!/bin/bash\nawk '$5 ~ /^[45]/ {print $5, $4}' access.log\nEOF\nchmod +x weblog.sh\n./weblog.sh`;
var L4_W2 = `cat > weblog.sh << 'EOF'\n#!/bin/bash\nday=$(head -1 access.log | sed -E 's#^([0-9]{4})-([0-9]{2})-([0-9]{2}).*#\\3/\\2/\\1#')\necho "Failures on $day"\nawk '$5 ~ /^[45]/ {print $5, $4}' access.log\nEOF\nchmod +x weblog.sh\n./weblog.sh`;
var L4_W3 = `cat > weblog.sh << 'EOF'\n#!/bin/bash\nday=$(head -1 access.log | sed -E 's#^([0-9]{4})-([0-9]{2})-([0-9]{2}).*#\\3/\\2/\\1#')\necho "Failures on $day"\nawk '$5 ~ /^[45]/ {print $5, $4}' access.log\necho "4xx: $(grep -cE ' 4[0-9]{2} ' access.log)"\necho "5xx: $(grep -cE ' 5[0-9]{2} ' access.log)"\nEOF\nchmod +x weblog.sh\n./weblog.sh`;

var L4_P1 = `cat > pack.sh << 'EOF'\n#!/bin/bash\nfiles=("$@")\nmkdir -p backup\nfor f in "\${files[@]}"; do\n  cp "$f" backup/\ndone\necho "Packed: \${#files[@]}"\nEOF\nchmod +x pack.sh\n./pack.sh logs/app.log logs/db.log logs/mail.log`;
var L4_P2 = `cat > pack.sh << 'EOF'\n#!/bin/bash\ndest=backup\ndry=no\nwhile getopts "nd:" opt; do\n  case $opt in\n    n) dry=yes ;;\n    d) dest=$OPTARG ;;\n  esac\ndone\nshift $((OPTIND - 1))\nfiles=("$@")\nif [ "$dry" = yes ]; then\n  for f in "\${files[@]}"; do\n    echo "would copy $f to $dest"\n  done\n  echo "Would pack: \${#files[@]}"\n  exit 0\nfi\nmkdir -p "$dest"\nfor f in "\${files[@]}"; do\n  cp "$f" "$dest/"\ndone\necho "Packed: \${#files[@]}"\nEOF\nchmod +x pack.sh\n./pack.sh -n -d old logs/app.log`;
var L4_P3 = `cat > pack.sh << 'EOF'\n#!/bin/bash\nusage() {\n  echo "Usage: pack.sh [-n] [-d folder] file..." >&2\n  exit 2\n}\ndest=backup\ndry=no\nwhile getopts "nd:" opt; do\n  case $opt in\n    n) dry=yes ;;\n    d) dest=$OPTARG ;;\n    \\?) usage ;;\n  esac\ndone\nshift $((OPTIND - 1))\nfiles=("$@")\nif [ \${#files[@]} -eq 0 ]; then\n  usage\nfi\nif [ "$dry" = yes ]; then\n  for f in "\${files[@]}"; do\n    echo "would copy $f to $dest"\n  done\n  echo "Would pack: \${#files[@]}"\n  exit 0\nfi\nmkdir -p "$dest"\nfor f in "\${files[@]}"; do\n  cp "$f" "$dest/"\ndone\necho "Packed: \${#files[@]}"\nEOF\nchmod +x pack.sh\n./pack.sh`;

var L4_D1 = `cat > daily.sh << 'EOF'\n#!/bin/bash\ntmp=$(mktemp)\nlines=$(cat logs/*.log | wc -l)\necho "Lines: $lines" > "$tmp"\ngrep -h ERROR logs/*.log >> "$tmp"\nmv "$tmp" report.txt\nEOF\nchmod +x daily.sh\n./daily.sh\ncat report.txt`;
var L4_D2 = `cat > daily.sh << 'EOF'\n#!/bin/bash\nset -euo pipefail\ntmp=$(mktemp)\ntrap 'rm -f "$tmp"' EXIT\nlines=$(cat logs/*.log | wc -l)\necho "Lines: $lines" > "$tmp"\ngrep -h ERROR logs/*.log >> "$tmp" || true\nmv "$tmp" report.txt\nEOF\nchmod +x daily.sh\n./daily.sh\nmv logs logs-away\n./daily.sh\ncat report.txt\nmv logs-away logs`;
var L4_D3 = `cat > daily.sh << 'EOF'\n#!/bin/bash\nset -euo pipefail\nif [ ! -d logs ]; then\n  echo "daily.sh: no logs folder" >&2\n  exit 1\nfi\ntmp=$(mktemp)\ntrap 'rm -f "$tmp"' EXIT\nlines=$(cat logs/*.log | wc -l)\necho "Lines: $lines" > "$tmp"\ngrep -h ERROR logs/*.log >> "$tmp" || true\nerrors=$(grep -c ERROR "$tmp" || true)\nmv "$tmp" report.txt\necho "Report written: $errors errors"\nEOF\nchmod +x daily.sh\n./daily.sh\ncat report.txt`;

var L4_H1 = `cat > health.sh << 'EOF'\n#!/bin/bash\nlimit=90\nused=$(df -h / | awk 'NR == 2 {print $5}' | tr -d %)\nif [ "$used" -gt "$limit" ]; then\n  echo "disk \${used}% WARNING"\nelse\n  echo "disk \${used}% ok"\nfi\nEOF\nchmod +x health.sh\n./health.sh`;
var L4_H2 = `cat > health.sh << 'EOF'\n#!/bin/bash\nlimit=90\nused=$(df -h / | awk 'NR == 2 {print $5}' | tr -d %)\nif [ "$used" -gt "$limit" ]; then\n  echo "disk \${used}% WARNING"\nelse\n  echo "disk \${used}% ok"\nfi\nfailed=($(systemctl --failed | grep -oE '[a-z-]+\\.service'))\nif [ \${#failed[@]} -eq 0 ]; then\n  echo "services ok"\nelse\n  for s in "\${failed[@]}"; do\n    echo "service $s FAILED"\n  done\nfi\nEOF\nchmod +x health.sh\n./health.sh`;
var L4_H3 = `cat > health.sh << 'EOF'\n#!/bin/bash\nlimit=90\nwhile getopts "l:" opt; do\n  case $opt in\n    l) limit=$OPTARG ;;\n  esac\ndone\nproblems=0\nused=$(df -h / | awk 'NR == 2 {print $5}' | tr -d %)\nif [ "$used" -gt "$limit" ]; then\n  echo "disk \${used}% WARNING"\n  problems=$((problems + 1))\nelse\n  echo "disk \${used}% ok"\nfi\nfailed=($(systemctl --failed | grep -oE '[a-z-]+\\.service'))\nif [ \${#failed[@]} -eq 0 ]; then\n  echo "services ok"\nelse\n  for s in "\${failed[@]}"; do\n    echo "service $s FAILED"\n  done\n  problems=$((problems + \${#failed[@]}))\nfi\nif [ "$problems" -gt 0 ]; then\n  exit 1\nfi\nEOF\nchmod +x health.sh\n./health.sh\necho "0 * * * * /home/sam/health.sh" > jobs.txt\ncrontab jobs.txt`;

COURSE_LINUX.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'lx13', title: 'Patterns in text',
    lessons: [
      {
        id: 'lx13l1', title: 'Regular expressions', blurb: 'Describe the text you want, instead of spelling it out',
        steps: [
          { t: 'learn', h: 'A pattern, not a word',
            md: '`grep` has found plain words since Level 1, but what it’s given is always a pattern, called a regular expression, in which a few characters take on special meanings. `-E` turns on the fuller set of them used here.\n\nA dot stands for any one character. `[0-9]` is any one digit, and `[a-z]` any small letter. This finds every request whose status is 40 and then any digit: 403 and 404 here.',
            setup: L4_WEB, code: `cat access.log\ngrep -E ' 40[0-9] ' access.log` },
          { t: 'learn', h: 'The start and the end',
            md: '`^` pins a pattern to the start of a line, and `$` to the end. Without them, a pattern can match anywhere in the line.\n\nThe first command finds the lines that end in a space and a 0, which here means nothing was sent back. The second finds the requests made in the minutes 09:00 to 09:04.',
            setup: L4_WEB, code: `grep -E ' 0$' access.log\ngrep -E '^2026-12-06 09:0[0-4]' access.log` },
          { t: 'choice', q: 'What does the pattern `^#` match?',
            opts: ['Lines that start with #', 'Lines with a # anywhere in them', 'Lines that end with #', 'Lines with no # in them'], a: 0,
            why: '`^` means the start of the line, so only a # in the very first place counts. Settings files use # for comments, and `grep -v \'^#\'` hides them all.' },
          { t: 'learn', h: 'How many times',
            md: 'A character can be followed by a count. `+` means one or more, `*` means none or more, `?` means it may or may not be there, and `{6}` means exactly six.\n\nThe phone numbers here are written with a space and without one. `07700 ?[0-9]{6}` matches both.',
            setup: L4_WEB, code: `cat contacts.csv\ngrep -E '07700 ?[0-9]{6}' contacts.csv` },
          { t: 'learn', h: 'This or that',
            md: '`|` means either side. Round brackets keep the choice to one part of the pattern, so ` (GET|POST) /shop` finds both kinds of request for the shop’s pages, and nothing else.',
            setup: L4_WEB, code: `grep -E ' (GET|POST) /shop' access.log` },
          { t: 'learn', h: 'Only the part that matched',
            md: '`-o` prints just the part of each line that matched, one match to a line. That turns `grep` into a way of pulling things out of text, such as every email address.\n\nkj@example isn’t picked up, because the pattern asks for a dot and some letters after the @ part.',
            setup: L4_WEB, code: `grep -oE '[a-z.]+@[a-z]+\\.[a-z]+' contacts.csv` },
          { t: 'choice', q: 'Which lines does `grep -E \'^[0-9]+$\'` match?',
            opts: ['Lines made of digits and nothing else', 'Lines that contain a digit', 'Lines that start with a digit', 'Empty lines'], a: 0,
            why: '`^` and `$` pin the pattern to both ends, and `[0-9]+` has to fill everything between them, so there’s room for nothing but digits.' },
          { t: 'blank', q: 'Match one digit or more, as a run', setup: L4_WEB, code: `grep -oE '[0-9]___ [0-9]{6}' contacts.csv`, gaps: ['+'],
            opts: ['+', '?', '.', '^'],
            why: '`[0-9]+` takes a whole run of digits, such as 07700. With `?` it would take one digit at most.' },
          { t: 'code', q: 'Show only the requests that went wrong in these two ways: the lines whose status is 404 or 500.', starter: ``, setup: L4_WEB,
            alt: `echo "2026-12-06 09:07:00 GET /shop/mugs 404 0" >> access.log\necho "2026-12-06 09:08:00 GET /404-help 200 128" >> access.log`,
            nudge: 'The status sits between two spaces. Put the two choices in round brackets with `|` between them, and keep the spaces round the outside.',
            hint: '`grep -E \' (404|500) \' access.log`',
            sol: `grep -E ' (404|500) ' access.log` },
          { t: 'code', q: 'Pull out every email address that ends in .com, one to a line, and nothing else from those lines.', starter: ``, setup: L4_WEB,
            alt: `echo "Dorothy Vaughan,dorothy@example.com,07700 900111" >> contacts.csv`,
            must: [[/-\w*o/, 'Use `-o`, so that only the address is printed.']],
            nudge: 'Start from the pattern for any address, and change the end so that it can only be .com. A dot that means a real dot needs a backslash.',
            hint: '`grep -oE \'[a-z.]+@[a-z]+\\.com\' contacts.csv`',
            sol: `grep -oE '[a-z.]+@[a-z]+\\.com' contacts.csv` },
          { t: 'fix', q: 'This should list every phone number that starts 07700, with or without the space, but it misses one. Fix the pattern.', setup: L4_WEB,
            alt: `echo "Dorothy Vaughan,dv@example.com,07700900111" >> contacts.csv`,
            starter: `grep -oE '07700 [0-9]{6}' contacts.csv`,
            nudge: 'One of the numbers has no space after 07700. Make the space optional.',
            hint: 'Put `?` straight after the space: `\'07700 ?[0-9]{6}\'`.',
            sol: `grep -oE '07700 ?[0-9]{6}' contacts.csv` }
        ]
      },
      {
        id: 'lx13l2', title: 'Changing text with patterns', blurb: 'sed -E with groups, and patterns in awk',
        steps: [
          { t: 'learn', h: 'Patterns in sed',
            md: '`sed` takes the same patterns. With `-E`, `s/pattern/new/` replaces whatever the pattern matched.\n\nThis hides the last three digits of every phone number, as a printed list might.',
            setup: L4_WEB, code: `sed -E 's/[0-9]{3}$/***/' contacts.csv` },
          { t: 'learn', h: 'Groups keep what they matched',
            md: 'Round brackets do a second job: they remember what matched inside them. In the new text, `\\1` puts back the first group, `\\2` the second, and so on.\n\nThis turns 2026-12-06 into 06/12/2026. The slashes in the new date would clash with the slashes of `s///`, so `#` takes their place: `sed` uses whatever character comes straight after the `s`.',
            setup: L4_WEB, code: `sed -E 's#^([0-9]{4})-([0-9]{2})-([0-9]{2})#\\3/\\2/\\1#' access.log | head -3` },
          { t: 'choice', q: 'In `sed -E \'s/(\\w+) (\\w+)/\\2 \\1/\'`, what does `\\2` put back?',
            opts: ['Whatever the second bracketed group matched', 'The number 2', 'The second line of the file', 'The second word of the file'], a: 0,
            why: 'Groups are counted by their opening brackets, from the left. So this swaps the first two words of each line. `\\w` is any letter, digit or underscore.' },
          { t: 'learn', h: 'Changing a file where it is',
            md: '`-i` makes `sed` rewrite the file itself, rather than print the result. There’s no undo, so `-i.bak` is the careful habit: the old version is kept beside it, with .bak on the end.',
            setup: L4_WEB, code: `sed -i.bak -E 's/@example\\.org/@example.com/' contacts.csv\nhead -2 contacts.csv\nls contacts*` },
          { t: 'learn', h: 'Patterns in awk',
            md: 'In `awk`, `~` asks whether a column matches a pattern, and `!~` whether it doesn’t. The pattern goes between slashes, so a slash inside it needs a backslash.\n\nThis shows the shop’s pages, and then adds up the bytes they sent.',
            setup: L4_WEB, code: `awk '$4 ~ /^\\/shop/ {print $4, $6}' access.log\nawk '$4 ~ /^\\/shop/ {s += $6} END {print s}' access.log` },
          { t: 'blank', q: 'Show the requests whose status starts with 4', setup: L4_WEB, code: `awk '$5 ___ /^4/ {print $5, $4}' access.log`, gaps: ['~'],
            opts: ['~', '==', '=', '!~'],
            why: '`~` compares with a pattern. `==` wants exactly the same text, so it’s no use with a pattern, and `!~` would show everything else.' },
          { t: 'code', q: 'Print each person’s name the other way round, as surname, a comma and first name, such as `Lovelace, Ada`, for everyone in contacts.csv.', starter: ``, setup: L4_WEB,
            alt: `echo "Dorothy Vaughan,dv@example.com,07700 900111" >> contacts.csv`,
            must: [[/\\[12]/, 'Swap the names round with groups, and `\\1` and `\\2` in the new text.']],
            nudge: 'Take the names out with `cut -d, -f1`, then swap the two words with `sed -E` and two groups.',
            hint: '`cut -d, -f1 contacts.csv | sed -E \'s/^(\\w+) (\\w+)$/\\2, \\1/\'`',
            sol: `cut -d, -f1 contacts.csv | sed -E 's/^(\\w+) (\\w+)$/\\2, \\1/'` },
          { t: 'code', q: 'Add up the bytes sent for the requests that worked: those whose status starts with 2. Show the total on its own.', starter: ``, setup: L4_WEB,
            alt: `echo "2026-12-06 09:09:00 GET /shop/mugs 201 100" >> access.log`,
            nudge: 'Use `awk` with `~` on the fifth column, add the sixth to a total for each line that matches, and print the total in an `END` block.',
            hint: '`awk \'$5 ~ /^2/ {s += $6} END {print s}\' access.log`',
            sol: `awk '$5 ~ /^2/ {s += $6} END {print s}' access.log` },
          { t: 'fix', q: 'This should turn each date round into day.month.year, but nothing changes. Fix it.', setup: L4_WEB,
            alt: `echo "2026-12-07 08:00:00 GET /index.html 200 512" >> access.log`,
            starter: `sed 's/([0-9]+)-([0-9]+)-([0-9]+)/\\3.\\2.\\1/' access.log`,
            nudge: 'Without one option, `sed` reads round brackets and `+` as ordinary characters, so the pattern never matches.',
            hint: 'Add `-E` straight after `sed`.',
            sol: `sed -E 's/([0-9]+)-([0-9]+)-([0-9]+)/\\3.\\2.\\1/' access.log` }
        ]
      },
      {
        id: 'lx13l3', title: 'Build: a report from a web log', blurb: 'Three stages: what failed, a date people can read, and totals', build: true,
        steps: [
          { t: 'learn', h: 'A log into a report',
            md: 'A web server writes a line for every request: the date and time, the method, the page, the status and the bytes sent. This build makes `weblog.sh`, which turns that log into a short report of what went wrong.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: L4_WEB, code: `cat access.log` },
          { t: 'code', q: 'Stage 1. Write weblog.sh. For each request that failed, with a status starting 4 or 5, it prints the status and the page, such as `404 /shop/kettle`. Make it runnable, and run it.', starter: ``, setup: L4_WEB,
            hideGoal: true, verify: './weblog.sh', alt: `echo "2026-12-06 09:07:00 GET /shop/mugs 503 0" >> access.log`,
            nudge: 'In `awk`, test the fifth column against a pattern for a 4 or a 5 at the start, and print the fifth and fourth columns.',
            hint: 'Start with `cat > weblog.sh << \'EOF\'`. Inside, after `#!/bin/bash`: `awk \'$5 ~ /^[45]/ {print $5, $4}\' access.log`. Close with `EOF`, then `chmod +x weblog.sh` and `./weblog.sh`.',
            sol: L4_W1 },
          { t: 'code', carry: true, q: 'Stage 2. Start the report with a heading, `Failures on 06/12/2026`, with the date taken from the first line of the log and turned round with `sed -E` and groups.',
            starter: L4_W1 + `\n`, setup: L4_WEB, hideGoal: true, verify: './weblog.sh', alt: `sed -i 's/^2026-12-06/2026-11-30/' access.log`,
            must: [[/sed\s+(-\w+\s+)*-E|sed\s+-E/, 'Turn the date round with `sed -E` and groups.']],
            nudge: 'Take the first line with `head -1`, and have `sed -E` keep the three parts of the date in groups and throw the rest of the line away. Catch the answer in a variable with `$( )`.',
            hint: '`day=$(head -1 access.log | sed -E \'s#^([0-9]{4})-([0-9]{2})-([0-9]{2}).*#\\3/\\2/\\1#\')` and then `echo "Failures on $day"`, both above the `awk` line.',
            sol: L4_W2 },
          { t: 'code', carry: true, q: 'Stage 3. End the report with a count of each kind of failure: a line `4xx: N`, then a line `5xx: N`, each counted with `grep -cE`.',
            starter: L4_W2 + `\n`, setup: L4_WEB, hideGoal: true, verify: './weblog.sh', alt: `echo "2026-12-06 09:07:00 GET /shop/mugs 503 0" >> access.log`,
            must: [[/grep\s+-\w*c\w*E|grep\s+-\w*E\w*c|grep\s+-c\s+-E|grep\s+-E\s+-c/, 'Count the lines with `grep -cE`.']],
            nudge: 'A status is a space, a digit, two more digits and a space. Count each kind with `grep -cE`, and put the count inside the `echo` with `$( )`.',
            hint: '`echo "4xx: $(grep -cE \' 4[0-9]{2} \' access.log)"`, and the same with a 5 for the second line.',
            sol: L4_W3,
            why: 'Three tools and one language of patterns: `grep` picks the lines, `sed` reshapes them, and `awk` works with the columns. Much of what gets called log analysis is these three, joined with pipes.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'lx14', title: 'Lists and options',
    lessons: [
      {
        id: 'lx14l1', title: 'Arrays', blurb: 'One name for a whole list',
        steps: [
          { t: 'learn', h: 'A list in one variable',
            md: 'A plain variable holds one value. An array holds a list. Write the items between round brackets, with spaces between them.\n\n`${servers[0]}` is the first item, because counting starts at 0. `${servers[@]}` is all of them, and `${#servers[@]}` is how many there are.',
            code: `servers=(web1 web2 db1)\necho "First: \${servers[0]}"\necho "All: \${servers[@]}"\necho "How many: \${#servers[@]}"` },
          { t: 'learn', h: 'Going round the list',
            md: '`for` goes round the items one at a time. Put `"${rooms[@]}"` in double quotes, and each item arrives whole, even one with a space in it.',
            code: `rooms=("Room 1" "Room 2" "Store room")\nfor r in "\${rooms[@]}"; do\n  echo "Checking $r"\ndone` },
          { t: 'choice', q: 'Without the double quotes, how many times would `for r in ${rooms[@]}` go round?',
            opts: ['6, because every space splits an item in two', '3, once for each item in the array', '1, because the whole list is one word', 'None: without quotes it’s an error'], a: 0,
            why: 'Unquoted, the items are split wherever there’s a space: Room, 1, Room, 2, Store and room. The double quotes are what keep each item whole.' },
          { t: 'learn', h: 'Adding and changing',
            md: '`+=( )` adds items on the end, and `servers[1]=` changes one item. An array can also be filled from a pattern: `logs=(logs/*.log)` holds the name of every .log file in the logs folder.',
            setup: L4_LOGS, code: `servers=(web1 web2)\nservers+=(db1)\nservers[1]=web3\necho "\${servers[@]}"\nlogs=(logs/*.log)\necho "\${#logs[@]} log files: \${logs[@]}"` },
          { t: 'learn', h: 'Filled from a command',
            md: '`$( )` inside the round brackets fills an array from what a command prints, one item for each word. Here it holds the names of the files in logs, and the loop puts a number in front of each.',
            setup: L4_LOGS, code: `names=($(ls logs))\nn=0\nfor f in "\${names[@]}"; do\n  n=$((n + 1))\n  echo "$n. $f"\ndone` },
          { t: 'blank', q: 'Show how many items there are', code: `servers=(web1 web2 db1)\necho \${___servers[@]}`, gaps: ['#'],
            opts: ['#', '!', '@', '$'],
            why: '`${#servers[@]}` is the count. `${!servers[@]}` would give the positions instead: 0 1 2.' },
          { t: 'code', q: 'Put the log files in logs into an array called logs, using a pattern. Then, for each one, print its name and how many lines it has, such as `logs/app.log 3`.', starter: ``, setup: L4_LOGS,
            alt: `printf 'one\\ntwo\\n' > logs/web.log`,
            must: [[/logs=\(\s*logs\/\*\.log\s*\)/, 'Make the array with a pattern: `logs=(logs/*.log)`.'], [/"\$\{logs\[@\]\}"/, 'Go round the array with `"${logs[@]}"`, in double quotes.']],
            nudge: 'Fill the array with `logs=(logs/*.log)`. In a `for` loop over it, `wc -l < "$f"` gives the number on its own.',
            hint: '`logs=(logs/*.log)`, then `for f in "${logs[@]}"; do echo "$f $(wc -l < "$f")"; done`',
            sol: `logs=(logs/*.log)\nfor f in "\${logs[@]}"; do\n  echo "$f $(wc -l < "$f")"\ndone` },
          { t: 'fix', q: 'Each person should be greeted once, by their whole name, but the names get split up. Fix it.',
            starter: `people=("Ada Lovelace" "Alan Turing")\nfor p in \${people[@]}; do\n  echo "Hello, $p"\ndone`,
            must: [[/for\s+p\s+in\s+"\$\{people\[@\]\}"/, 'Keep the loop, and put double quotes round `${people[@]}`.']],
            nudge: 'Something is missing round `${people[@]}` in the `for` line.',
            hint: 'Write `for p in "${people[@]}"; do`, with double quotes.',
            sol: `people=("Ada Lovelace" "Alan Turing")\nfor p in "\${people[@]}"; do\n  echo "Hello, $p"\ndone` }
        ]
      },
      {
        id: 'lx14l2', title: 'Options like real commands', blurb: 'getopts, usage messages and shift',
        steps: [
          { t: 'learn', h: 'Options, the usual way',
            md: 'Real commands take options: `ls -l`, `grep -i`, `head -n 5`. A script can do the same with `getopts`, in a `while` loop. Each time round it takes the next option, and a `case` says what to do about it.\n\nIn `"ln:"` each letter is an option the script knows. The colon after n means `-n` takes a value, which arrives in `$OPTARG`.',
            code: L4_GREET + `\n./greet.sh\n./greet.sh -n Ada\n./greet.sh -l -n Ada` },
          { t: 'learn', h: 'In any order, joined or apart',
            md: '`getopts` copes with the ways people type options: `-l -n Ada`, `-n Ada -l` and `-ln Ada` all work. Doing that by looking at `$1` and `$2` by hand would take a page of `if`s.',
            setup: L4_GREET, code: `./greet.sh -n Ada -l\n./greet.sh -ln Grace` },
          { t: 'learn', h: 'What’s left over',
            md: 'After the options come the other arguments, such as file names. `getopts` keeps count of how far it has read in `OPTIND`. `shift $((OPTIND - 1))` moves past the options, so that `$1` and `"$@"` are the rest.',
            setup: L4_LOGS, code: `cat > count.sh << 'EOF'\n#!/bin/bash\nverbose=no\nwhile getopts "v" opt; do\n  case $opt in\n    v) verbose=yes ;;\n  esac\ndone\nshift $((OPTIND - 1))\nfor f in "$@"; do\n  if [ "$verbose" = yes ]; then\n    echo "$f: $(wc -l < "$f") lines"\n  else\n    wc -l < "$f"\n  fi\ndone\nEOF\nchmod +x count.sh\n./count.sh logs/app.log\n./count.sh -v logs/app.log logs/db.log` },
          { t: 'choice', q: 'What is `shift $((OPTIND - 1))` for, after the loop?',
            opts: ['To move past the options, so that $1 is the first file name', 'To reset getopts, ready for the next script', 'To count how many options the user typed', 'To skip the first file name, which is the script'], a: 0,
            why: 'After reading `-v`, `OPTIND` is 2, the next argument still to be read. Shifting away one argument leaves only the files.' },
          { t: 'learn', h: 'An option it doesn’t know',
            md: 'Given an option it doesn’t know, `getopts` complains and sets the variable to a question mark. A `\\?)` choice in the `case` can then say how the command should be used, and stop.\n\nThat message goes to the error stream, with `>&2`, and 2 is a common exit code for a command used wrongly, as `ls` and `grep` use it. More on both in the next unit.',
            code: L4_GREET2 + `\n./greet.sh -x\necho "exit code $?"` },
          { t: 'blank', q: 'Make -o take a value', code: `cat > save.sh << 'EOF'\n#!/bin/bash\nwhile getopts "o___" opt; do\n  case $opt in\n    o) echo "Saving to $OPTARG" ;;\n  esac\ndone\nEOF\nchmod +x save.sh\n./save.sh -o report.txt`, gaps: [':'],
            opts: [':', '=', '+', '?'],
            why: 'A colon after a letter means that option comes with a value. `getopts` takes it from the same word, as in `-oreport.txt`, or the next one.' },
          { t: 'code', q: 'Write top.sh, which prints the first lines of a file. It takes `-n NUMBER` for how many lines, 3 if it isn’t given, and then the file’s name. Make it runnable, and run `./top.sh -n 2 logs/db.log`.', starter: ``, setup: L4_LOGS,
            hideGoal: true, verify: './top.sh -n 2 logs/db.log; ./top.sh logs/db.log; ./top.sh -n1 logs/mail.log',
            must: [[/getopts/, 'Read the option with `getopts`.']],
            nudge: 'Set `lines=3` first. A `getopts "n:"` loop changes it, `shift $((OPTIND - 1))` moves past the options, and then `head -n "$lines" "$1"`.',
            hint: 'Inside the script: `lines=3`, then `while getopts "n:" opt; do case $opt in n) lines=$OPTARG ;; esac; done`, then `shift $((OPTIND - 1))` and `head -n "$lines" "$1"`.',
            sol: `cat > top.sh << 'EOF'\n#!/bin/bash\nlines=3\nwhile getopts "n:" opt; do\n  case $opt in\n    n) lines=$OPTARG ;;\n  esac\ndone\nshift $((OPTIND - 1))\nhead -n "$lines" "$1"\nEOF\nchmod +x top.sh\n./top.sh -n 2 logs/db.log` },
          { t: 'fix', q: 'The option works, but the file name gets lost: the script tries to read a file called -v. Fix it.', setup: L4_LOGS,
            starter: `cat > count.sh << 'EOF'\n#!/bin/bash\nverbose=no\nwhile getopts "v" opt; do\n  case $opt in\n    v) verbose=yes ;;\n  esac\ndone\nif [ "$verbose" = yes ]; then\n  echo "$1: $(wc -l < "$1") lines"\nelse\n  wc -l < "$1"\nfi\nEOF\nchmod +x count.sh\n./count.sh -v logs/db.log`,
            hideGoal: true, verify: './count.sh -v logs/db.log; ./count.sh logs/app.log',
            nudge: 'After the loop, `$1` is still the first thing typed, which was the option.',
            hint: 'Add `shift $((OPTIND - 1))` on the line after `done`.',
            sol: `cat > count.sh << 'EOF'\n#!/bin/bash\nverbose=no\nwhile getopts "v" opt; do\n  case $opt in\n    v) verbose=yes ;;\n  esac\ndone\nshift $((OPTIND - 1))\nif [ "$verbose" = yes ]; then\n  echo "$1: $(wc -l < "$1") lines"\nelse\n  wc -l < "$1"\nfi\nEOF\nchmod +x count.sh\n./count.sh -v logs/db.log` }
        ]
      },
      {
        id: 'lx14l3', title: 'Build: a command with options', blurb: 'Three stages: a list of files, options, and help when it’s used wrongly', build: true,
        steps: [
          { t: 'learn', h: 'A tool like the ones you use',
            md: 'This build makes `pack.sh`, which copies files into a backup folder. By the end it takes options in any order, can show what it would do without doing it, and says clearly when it’s been used wrongly.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: L4_LOGS, code: `ls logs` },
          { t: 'code', q: 'Stage 1. Write pack.sh. It keeps its arguments in an array called files, makes a folder called backup if there isn’t one, copies each file into it, and ends by printing `Packed:` and how many files there were, such as `Packed: 3`. Make it runnable, and run it on the three log files.', starter: ``, setup: L4_LOGS,
            hideGoal: true, verify: 'rm -rf backup; ./pack.sh logs/app.log logs/db.log; ls backup',
            must: [[/files=\(\s*"\$@"\s*\)/, 'Keep the arguments in an array: `files=("$@")`.']],
            nudge: '`"$@"` is every argument, each kept whole. Put it in an array, go round that with `for`, and `${#files[@]}` is the number for the last line.',
            hint: 'Inside the script: `files=("$@")`, `mkdir -p backup`, then `for f in "${files[@]}"; do cp "$f" backup/; done`, and `echo "Packed: ${#files[@]}"`.',
            sol: L4_P1 },
          { t: 'code', carry: true, q: 'Stage 2. Add two options. `-d FOLDER` copies into that folder in place of backup. `-n` is a dry run: for each file it prints `would copy FILE to FOLDER`, then `Would pack:` and the number, and copies nothing. Then run `./pack.sh -n -d old logs/app.log`.',
            starter: L4_P1 + `\n`, setup: L4_LOGS, hideGoal: true,
            verify: 'rm -rf backup old; ./pack.sh -n -d old logs/app.log; ls -d old 2>/dev/null; ./pack.sh -d old logs/db.log logs/mail.log; ls old',
            must: [[/getopts\s+"?:?[nd:]{3}"?/, 'Read the options with `getopts "nd:"`.']],
            nudge: 'Read the options first, then `shift $((OPTIND - 1))`, and only then fill the array from `"$@"`. For a dry run, print the lines and `exit 0` before anything is copied.',
            hint: 'At the top: `dest=backup`, `dry=no`, and `while getopts "nd:" opt; do case $opt in n) dry=yes ;; d) dest=$OPTARG ;; esac; done`, then `shift $((OPTIND - 1))`. Use `"$dest"` wherever backup was.',
            sol: L4_P2 },
          { t: 'code', carry: true, q: 'Stage 3. When it’s given an option it doesn’t know, or no files at all, it prints `Usage: pack.sh [-n] [-d folder] file...` to the error stream and finishes with exit code 2. Then run `./pack.sh` with nothing after it.',
            starter: L4_P2 + `\n`, setup: L4_LOGS, hideGoal: true,
            verify: './pack.sh; echo "code $?"; ./pack.sh -z logs/app.log 2>/dev/null; echo "code $?"; ./pack.sh 2>/dev/null; ./pack.sh -d x logs/app.log; ls x',
            must: [[/>&2/, 'Send the usage line to the error stream with `>&2`.']],
            nudge: 'Write the message once, in a function that also exits with 2. Call it from a `\\?)` choice in the `case`, and again when the array is empty.',
            hint: '`usage() { echo "Usage: pack.sh [-n] [-d folder] file..." >&2; exit 2; }` near the top. In the `case`: `\\?) usage ;;`. After `files=("$@")`: `if [ ${#files[@]} -eq 0 ]; then usage; fi`.',
            sol: L4_P3,
            why: '`pack.sh` now behaves like a command someone else wrote: options in any order, a dry run for trying it safely, and a clear message, on the error stream, when it’s used wrongly.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'lx15', title: 'Scripts you can trust',
    lessons: [
      {
        id: 'lx15l1', title: 'Tidying up after yourself', blurb: 'mktemp, and trap to clean up however a script ends',
        steps: [
          { t: 'learn', h: 'Somewhere to work',
            md: 'Scripts often need a scratch file for a moment. Making one called temp.txt is risky: another script, or a second copy of this one, might be using the same name.\n\n`mktemp` makes a new, empty file in /tmp, under a name nobody is using, and prints the name. Catch it in a variable.',
            code: `tmp=$(mktemp)\necho "$tmp"\nls -l "$tmp"` },
          { t: 'learn', h: 'The mess left behind',
            md: 'A scratch file should be deleted at the end. But scripts end early: an `exit` in the middle, or a failure under `set -e`. Every early exit is a place to forget.\n\nThis script stops when `grep` finds no errors, and its scratch file stays in /tmp for good.',
            setup: L4_LOGS, code: `cat > errs.sh << 'EOF'\n#!/bin/bash\nset -e\ntmp=$(mktemp)\ngrep ERROR logs/app.log > "$tmp"\nsort "$tmp"\nrm -f "$tmp"\nEOF\nchmod +x errs.sh\n./errs.sh\nls /tmp` },
          { t: 'learn', h: 'trap … EXIT',
            md: '`trap` says: when this happens, run these commands. With `EXIT`, they run as the script ends, however it ends. Set it up straight after making the file, and the tidying can’t be missed.\n\nThe commands go in single quotes, so that `$tmp` is read when the trap runs.',
            setup: L4_LOGS, code: `cat > errs.sh << 'EOF'\n#!/bin/bash\nset -e\ntmp=$(mktemp)\ntrap 'rm -f "$tmp"' EXIT\ngrep ERROR logs/app.log > "$tmp"\nsort "$tmp"\nEOF\nchmod +x errs.sh\n./errs.sh\nls /tmp | wc -l` },
          { t: 'choice', q: 'When do the commands in `trap \'…\' EXIT` run?',
            opts: ['When the script ends, whether it finished or failed', 'Only when the script finishes without an error', 'Straight away, when the trap line is reached', 'Only when someone presses Ctrl and C'], a: 0,
            why: 'That’s the point of it. However the script ends, by reaching its last line, by `exit`, or by `set -e` stopping it, the trap runs.' },
          { t: 'learn', h: 'trap … ERR',
            md: '`ERR` runs its commands after any command that fails, outside an `if`. It’s a cheap way to see where a script went wrong, and the script carries on afterwards unless it’s also told to stop.',
            setup: L4_LOGS, code: `cat > check.sh << 'EOF'\n#!/bin/bash\ntrap 'echo "check.sh: a command failed" >&2' ERR\nls logs/app.log\nls logs/web.log\necho "finished"\nEOF\nchmod +x check.sh\n./check.sh` },
          { t: 'blank', q: 'Delete the scratch file as the script ends', code: `cat > s.sh << 'EOF'\n#!/bin/bash\ntmp=$(mktemp)\ntrap 'rm -f "$tmp"' ___\necho "working" > "$tmp"\ncat "$tmp"\nEOF\nchmod +x s.sh\n./s.sh\nls /tmp | wc -l`, gaps: ['EXIT'],
            opts: ['EXIT', 'ERR', 'END', 'DONE'],
            why: '`EXIT` runs as the script ends. `ERR` would only run after a failure, so a script that worked would leave its file behind.' },
          { t: 'code', q: 'Write upper.sh. It copies notes.txt into a scratch file made with `mktemp`, sets a trap that deletes the scratch file on EXIT, and prints the scratch copy in capitals, with `tr`. Make it runnable, and run it.', starter: ``,
            hideGoal: true, verify: './upper.sh; ls /tmp | wc -l',
            must: [[/mktemp/, 'Make the scratch file with `mktemp`.'], [/trap\s+['"][\s\S]*['"]\s+EXIT/, 'Delete it with `trap \'rm -f "$tmp"\' EXIT`.']],
            nudge: 'Catch the name from `mktemp` in a variable, set the trap on the very next line, then `cp` and `tr a-z A-Z`.',
            hint: 'Inside the script: `tmp=$(mktemp)`, `trap \'rm -f "$tmp"\' EXIT`, `cp notes.txt "$tmp"`, and `tr a-z A-Z < "$tmp"`.',
            sol: `cat > upper.sh << 'EOF'\n#!/bin/bash\ntmp=$(mktemp)\ntrap 'rm -f "$tmp"' EXIT\ncp notes.txt "$tmp"\ntr a-z A-Z < "$tmp"\nEOF\nchmod +x upper.sh\n./upper.sh` },
          { t: 'fix', q: 'When the log has no ERROR lines, this script stops early and leaves its scratch file behind. Make sure the file is always deleted.', setup: L4_LOGS,
            starter: `cat > errs.sh << 'EOF'\n#!/bin/bash\nset -e\ntmp=$(mktemp)\ngrep ERROR logs/app.log > "$tmp"\nsort "$tmp"\nrm -f "$tmp"\nEOF\nchmod +x errs.sh\n./errs.sh\nls /tmp | wc -l`,
            must: [[/trap\s/, 'Delete the file with a `trap` on EXIT.']], verify: './errs.sh; ls /tmp | wc -l',
            nudge: 'The `rm` at the bottom is never reached. Something has to run however the script ends.',
            hint: 'Straight after `tmp=$(mktemp)`, add `trap \'rm -f "$tmp"\' EXIT`.',
            sol: `cat > errs.sh << 'EOF'\n#!/bin/bash\nset -e\ntmp=$(mktemp)\ntrap 'rm -f "$tmp"' EXIT\ngrep ERROR logs/app.log > "$tmp"\nsort "$tmp"\nEOF\nchmod +x errs.sh\n./errs.sh\nls /tmp | wc -l` }
        ]
      },
      {
        id: 'lx15l2', title: 'Errors where they belong', blurb: 'The error stream, exit codes, and checking before you start',
        steps: [
          { t: 'learn', h: 'Two streams',
            md: 'A command has two ways to print: its normal output, and a second stream just for errors. Both appear on screen, but `>` and `|` only take the normal output. That’s why an error still shows when the output goes into a file.\n\n`2>` sends the errors somewhere of their own, and `2>/dev/null` throws them away.',
            code: `ls notes.txt nothing.txt > found.txt\ncat found.txt\nls notes.txt nothing.txt 2>/dev/null` },
          { t: 'learn', h: 'Your own errors',
            md: 'A script’s own warnings belong on the error stream too, so that they don’t end up mixed into a file its output was saved in. `>&2` after a command sends what it prints there.\n\nHere count2.txt is empty, and the message still reaches the screen.',
            code: `cat > lines.sh << 'EOF'\n#!/bin/bash\nif [ ! -f "$1" ]; then\n  echo "lines.sh: no such file: $1" >&2\n  exit 1\nfi\nwc -l < "$1"\nEOF\nchmod +x lines.sh\n./lines.sh notes.txt > count1.txt\n./lines.sh nope.txt > count2.txt\ncat count1.txt count2.txt` },
          { t: 'choice', q: 'Why send a script’s error messages to `>&2`?',
            opts: ['So they still reach the screen when output is saved or piped', 'So the terminal shows them in red, as errors', 'So the script stops as soon as one is printed', 'So they go into the system’s log for later'], a: 0,
            why: 'Whoever saves the output gets clean data, and whoever is watching still sees the problem. Stopping is a separate job, for `exit`.' },
          { t: 'learn', h: 'Exit codes say how it went',
            md: 'Every command finishes with a number: 0 for success, anything else for a problem, and `$?` holds the last one. Tools often give different numbers different meanings. `grep` uses 1 for found nothing, and 2 for a real error, such as a missing file.\n\nA script sets its own with `exit`.',
            setup: L4_LOGS, code: `grep -q ERROR logs/db.log; echo $?\ngrep -q ERROR logs/app.log; echo $?\ngrep -q ERROR nope.log; echo $?` },
          { t: 'learn', h: 'Do this, or explain and stop',
            md: '`||` runs its right-hand side only when the left-hand side fails. With a group in curly brackets, it makes a one-line check: try this, and if it fails, say why and stop.',
            setup: L4_LOGS, code: `cat > go.sh << 'EOF'\n#!/bin/bash\ncd "$1" 2>/dev/null || { echo "go.sh: no folder called $1" >&2; exit 1; }\nls\nEOF\nchmod +x go.sh\n./go.sh logs\n./go.sh logz\necho "exit code $?"` },
          { t: 'blank', q: 'Send the message to the error stream', code: `cat > w.sh << 'EOF'\n#!/bin/bash\necho "Disk nearly full" ___\nEOF\nchmod +x w.sh\n./w.sh 2>/dev/null\necho "done"`, gaps: ['>&2'],
            opts: ['>&2', '2>&1', '> 2', '&>'],
            why: '`>&2` points the normal output at the error stream. `2>&1` goes the other way, and `> 2` would make a file called 2.' },
          { t: 'code', q: 'Write count.sh, which prints how many lines a file has. With no file name, it prints `Usage: count.sh FILE` to the error stream and exits with code 2. If the file doesn’t exist, it prints `count.sh: no such file: NAME` to the error stream and exits with code 1. Make it runnable, and run it on notes.txt.', starter: ``,
            hideGoal: true, verify: './count.sh notes.txt; ./count.sh; echo "code $?"; ./count.sh nope; echo "code $?"; ./count.sh nope 2>/dev/null; ./count.sh 2>/dev/null',
            must: [[/>&2/, 'Send both messages to the error stream with `>&2`.']],
            nudge: '`$#` is how many arguments there are. Check that first, then whether the file exists, and only then count.',
            hint: '`if [ $# -eq 0 ]; then echo "Usage: count.sh FILE" >&2; exit 2; fi`, then `if [ ! -f "$1" ]; then echo "count.sh: no such file: $1" >&2; exit 1; fi`, then `wc -l < "$1"`.',
            sol: `cat > count.sh << 'EOF'\n#!/bin/bash\nif [ $# -eq 0 ]; then\n  echo "Usage: count.sh FILE" >&2\n  exit 2\nfi\nif [ ! -f "$1" ]; then\n  echo "count.sh: no such file: $1" >&2\n  exit 1\nfi\nwc -l < "$1"\nEOF\nchmod +x count.sh\n./count.sh notes.txt` },
          { t: 'fix', q: 'The warning ends up inside summary.txt, where it doesn’t belong. Keep summary.txt to the numbers, and send the warning to the error stream.', setup: L4_LOGS,
            starter: `cat > sum.sh << 'EOF'\n#!/bin/bash\nfor f in logs/*.log; do\n  if grep -q ERROR "$f"; then\n    echo "Warning: errors in $f"\n  fi\n  wc -l < "$f"\ndone\nEOF\nchmod +x sum.sh\n./sum.sh > summary.txt\ncat summary.txt`,
            verify: './sum.sh > summary.txt; cat summary.txt',
            nudge: 'Only one line in the script prints something that isn’t a number.',
            hint: 'Put `>&2` on the end of the `echo "Warning: …"` line.',
            sol: `cat > sum.sh << 'EOF'\n#!/bin/bash\nfor f in logs/*.log; do\n  if grep -q ERROR "$f"; then\n    echo "Warning: errors in $f" >&2\n  fi\n  wc -l < "$f"\ndone\nEOF\nchmod +x sum.sh\n./sum.sh > summary.txt\ncat summary.txt` }
        ]
      },
      {
        id: 'lx15l3', title: 'Build: a report that can’t half-finish', blurb: 'Three stages: build it aside, keep the old one safe, and fail clearly', build: true,
        steps: [
          { t: 'learn', h: 'All or nothing',
            md: 'A report that’s half written is worse than the old one: whoever opens it can’t tell it’s wrong. This build writes the new report in a scratch file, and moves it into place only when it’s complete. If anything fails, the old report stays exactly as it was.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: L4_LOGS, code: `head logs/*.log` },
          { t: 'code', q: 'Stage 1. Write daily.sh. In a scratch file made with `mktemp`, it writes `Lines: N`, with N the total number of lines in the logs, and then every line from them containing ERROR, without the file names. Then it moves the scratch file into place as report.txt. Run it, and show report.txt.', starter: ``, setup: L4_LOGS,
            hideGoal: true, verify: './daily.sh; cat report.txt; ls /tmp | wc -l', alt: `echo "10:00 ERROR queue full" >> logs/mail.log`,
            must: [[/mktemp/, 'Build the report in a file made with `mktemp`.'], [/\bmv\s/, 'Move the finished file into place with `mv`.']],
            nudge: 'Catch the total in a variable first, `lines=$(cat logs/*.log | wc -l)`. `grep -h` leaves off the file names that it would otherwise put in front of each line.',
            hint: 'Inside the script: `tmp=$(mktemp)`, `lines=$(cat logs/*.log | wc -l)`, `echo "Lines: $lines" > "$tmp"`, `grep -h ERROR logs/*.log >> "$tmp"`, and `mv "$tmp" report.txt`.',
            sol: L4_D1 },
          { t: 'code', carry: true, q: 'Stage 2. Start the script with `set -euo pipefail`, and add a trap on EXIT that deletes the scratch file. A `grep` that finds nothing counts as a failure, so let that one through with `|| true`. Then try it without the logs: rename logs to logs-away, run the script, show report.txt, and rename it back.',
            starter: L4_D1 + `\n`, setup: L4_LOGS, hideGoal: true,
            verify: 'mv logs logs-away; ./daily.sh 2>/dev/null; echo "code $?"; cat report.txt; ls /tmp | wc -l; mv logs-away logs; sed -i "s/ERROR/error/" logs/db.log; ./daily.sh; echo "code $?"; cat report.txt',
            must: [[/set\s+-euo\s+pipefail/, 'Begin with `set -euo pipefail`.'], [/trap\s/, 'Delete the scratch file with a `trap` on EXIT.'], [/\|\|\s*true/, 'Let a `grep` that finds nothing through with `|| true`.']],
            nudge: 'With `set -e`, the script stops at the first failure, before the `mv`, so the old report is never touched. The trap clears up the scratch file when that happens.',
            hint: 'After `#!/bin/bash`: `set -euo pipefail`. After `tmp=$(mktemp)`: `trap \'rm -f "$tmp"\' EXIT`. On the end of the `grep` line: `|| true`. Below the script: `mv logs logs-away`, `./daily.sh`, `cat report.txt` and `mv logs-away logs`.',
            sol: L4_D2 },
          { t: 'code', carry: true, q: 'Stage 3. Make it say what went wrong. Before anything else, if there’s no logs folder, print `daily.sh: no logs folder` to the error stream and exit with code 1. At the end, print `Report written: N errors` to the normal output.',
            starter: L4_D2 + `\n`, setup: L4_LOGS, hideGoal: true,
            verify: './daily.sh; mv logs logs-away; ./daily.sh; echo "code $?"; ./daily.sh 2>/dev/null; cat report.txt; mv logs-away logs',
            must: [[/>&2/, 'Send the message about the missing folder to the error stream with `>&2`.']],
            nudge: 'The check goes straight after `set -euo pipefail`, with `[ ! -d logs ]`. For the count, `grep -c ERROR` on the scratch file, before it’s moved, with `|| true` in case it’s 0.',
            hint: '`if [ ! -d logs ]; then echo "daily.sh: no logs folder" >&2; exit 1; fi` near the top. Before the `mv`: `errors=$(grep -c ERROR "$tmp" || true)`. After it: `echo "Report written: $errors errors"`.',
            sol: L4_D3,
            why: 'Building aside and moving into place is how careful programs save anything that matters. The move happens all at once, so there’s never a moment when the report is half written, and a failure leaves yesterday’s report alone.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'lx16', title: 'Looking after a machine',
    lessons: [
      {
        id: 'lx16l1', title: 'Where the space went', blurb: 'df, du and sort -h, and the biggest files',
        steps: [
          { t: 'learn', h: 'How full is the disk?',
            md: '`df -h` lists each disk: its size, how much is used and free, and the use as a percentage. Over 90% is the usual point to start worrying, because some programs fail outright when a disk fills up.\n\n`df -h /` shows only the disk that holds the folder you name.',
            setup: L4_DISK, code: `df -h\ndf -h /` },
          { t: 'learn', h: 'What’s taking the space',
            md: '`du -sh` gives the total size of each thing you name: `-s` for one total each, and `-h` for sizes people can read. With `*`, that’s everything in the folder.\n\n`sort -h` understands those sizes, so the biggest come last.',
            setup: L4_DISK, code: `du -sh * | sort -h` },
          { t: 'learn', h: 'Digging down',
            md: 'Run the same command one level down, in whatever came out biggest, until you reach the files themselves. `find` with `-size` finds big files anywhere below a folder, in one go.',
            setup: L4_DISK, code: `du -sh media/* | sort -h\nfind . -type f -size +500M` },
          { t: 'choice', q: 'Why `sort -h` and not `sort -n` for sizes like these?',
            opts: ['-n reads 1.2G as 1.2, so it would put it before 512M', '-h sorts by name', '-n can’t sort numbers with a dot in', 'They give the same order'], a: 0,
            why: '`-n` looks only at the number and ignores the letter after it. `-h` knows that G is bigger than M, and M bigger than K.' },
          { t: 'blank', q: 'Sort by size, biggest last', setup: L4_DISK, code: `du -sh * | sort ___`, gaps: ['-h'],
            opts: ['-h', '-n', '-u', '-f'],
            why: '`sort -h` reads the sizes as `du -h` writes them. Add `-r` to put the biggest first.' },
          { t: 'code', q: 'List the three biggest things in the home folder, biggest first, with their sizes.', starter: ``, setup: L4_DISK,
            alt: `echo x > backup.tar\nsim size 9000M backup.tar`,
            nudge: '`du -sh *` gives the sizes. Sort them by size the other way round, and keep the top three.',
            hint: '`du -sh * | sort -rh | head -3`',
            sol: `du -sh * | sort -rh | head -3` },
          { t: 'code', q: 'Show how full the main disk is as a number on its own, such as 91, with no % sign.', starter: ``, setup: L4_DISK,
            alt: `sim disk 63`,
            nudge: '`df -h /` prints a heading and one line. `awk` can pick the fifth column of the second line, and `tr -d %` removes the sign.',
            hint: '`df -h / | awk \'NR == 2 {print $5}\' | tr -d %`',
            sol: `df -h / | awk 'NR == 2 {print $5}' | tr -d %` },
          { t: 'fix', q: 'This should find the files bigger than 500 megabytes, but it finds far more. Fix it.', setup: L4_DISK,
            alt: `echo x > downloads/film.mkv\nsim size 700M downloads/film.mkv`,
            starter: `find . -type f -size +500`,
            nudge: 'A number with no letter after it isn’t counted in megabytes.',
            hint: 'Write `-size +500M`. On its own, `+500` means more than 500 blocks of 512 bytes, which is only about a quarter of a megabyte.',
            sol: `find . -type f -size +500M` }
        ]
      },
      {
        id: 'lx16l2', title: 'Services that stopped', blurb: 'systemctl --failed, and journalctl for the reason',
        steps: [
          { t: 'learn', h: 'Anything broken?',
            md: '`systemctl --failed` lists the services that stopped with an error. On a healthy machine it says 0 loaded units listed.',
            setup: L4_SVC, code: `systemctl --failed` },
          { t: 'learn', h: 'Why it stopped',
            md: '`systemctl status` gives a service’s state. `journalctl -u` shows the service’s own lines in the system’s log, and they usually say why. `-n 5` keeps to the last five.\n\nHere the backup couldn’t open /mnt/nas, where the network drive should be.',
            setup: L4_SVC, code: `systemctl status backup\njournalctl -u backup -n 5` },
          { t: 'choice', q: 'A service shows as failed. Where do you look first for the reason?',
            opts: ['journalctl -u and the service’s name', 'df -h', 'ps aux', 'The list of installed packages'], a: 0,
            why: 'The service’s own lines in the journal usually name the problem: a missing file, a refused connection, a wrong setting. The other three are for other questions.' },
          { t: 'learn', h: 'Fix it, then try again',
            md: 'Once the cause is put right, `systemctl restart` starts the service again, and `is-active` says whether it’s running. Here the folder it wanted is made, as a stand-in for reconnecting the drive.',
            setup: L4_SVC, code: `sudo mkdir -p /mnt/nas\nsudo systemctl restart backup\nsystemctl is-active backup\nsystemctl --failed` },
          { t: 'blank', q: 'List the services that stopped with an error', setup: L4_SVC, code: `systemctl ___`, gaps: ['--failed'],
            opts: ['--failed', '--broken', '--errors', '--all'],
            why: '`systemctl --failed` is short for `systemctl list-units --state=failed`.' },
          { t: 'code', q: 'Show just the names of the failed services, one to a line, such as `backup.service`.', starter: ``, setup: L4_SVC,
            alt: `sim failed printer`,
            nudge: 'Each failed service’s line has its name in it, ending in `.service`. `grep -oE` with a pattern for letters, then `.service`, pulls out just that part.',
            hint: '`systemctl --failed | grep -oE \'[a-z-]+\\.service\'`',
            sol: `systemctl --failed | grep -oE '[a-z-]+\\.service'` },
          { t: 'code', q: 'Show the last line that the mailer service wrote in the system’s log.', starter: ``, setup: L4_SVC,
            nudge: '`journalctl -u` with the service’s name, and `-n` for how many lines from the end.',
            hint: '`journalctl -u mailer -n 1`',
            sol: `journalctl -u mailer -n 1` }
        ]
      },
      {
        id: 'lx16l3', title: 'Build: a health check', blurb: 'Three stages: the disk, the services, and a check every hour', build: true,
        steps: [
          { t: 'learn', h: 'A machine that reports on itself',
            md: 'Rather than remembering to look, a server can check itself and say when something is wrong. This build makes `health.sh`, which looks at the disk and the services, and ends with an exit code that says whether all is well.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: L4_DISK + `\n` + L4_SVC, code: `df -h /\nsystemctl --failed` },
          { t: 'code', q: 'Stage 1. Write health.sh. It reads how full the main disk is, as a number, and prints `disk 91% WARNING` if it’s over a limit of 90, or `disk 45% ok` if not, with the real figure. Make it runnable, and run it.', starter: ``, setup: L4_DISK + `\n` + L4_SVC,
            hideGoal: true, verify: './health.sh', alt: `sim disk 63`,
            nudge: 'You worked out the number in the last lesson but one. Keep it in a variable, and compare it with `-gt`. In the message, write `${used}%`, with curly brackets, so that the % isn’t read as part of the name.',
            hint: '`limit=90`, `used=$(df -h / | awk \'NR == 2 {print $5}\' | tr -d %)`, then `if [ "$used" -gt "$limit" ]; then echo "disk ${used}% WARNING"; else echo "disk ${used}% ok"; fi`.',
            sol: L4_H1 },
          { t: 'code', carry: true, q: 'Stage 2. Add the services. Keep the names of the failed ones in an array called failed. For each, print `service NAME FAILED`. If there are none, print `services ok`.',
            starter: L4_H1 + `\n`, setup: L4_DISK + `\n` + L4_SVC, hideGoal: true, verify: './health.sh', alt: `mkdir -p /mnt/nas\nsystemctl restart backup\nsystemctl restart mailer`,
            must: [[/failed=\(\s*\$\(/, 'Fill the array from a command: `failed=($( … ))`.']],
            nudge: 'Fill the array with the command from the last lesson, inside `$( )`. `${#failed[@]}` says whether it’s empty.',
            hint: '`failed=($(systemctl --failed | grep -oE \'[a-z-]+\\.service\'))`, then `if [ ${#failed[@]} -eq 0 ]; then echo "services ok"; else for s in "${failed[@]}"; do echo "service $s FAILED"; done; fi`.',
            sol: L4_H2 },
          { t: 'code', carry: true, q: 'Stage 3. Take the disk limit from `-l LIMIT`, 90 if it isn’t given. Count the problems, and finish with exit code 1 if there were any. Then load a crontab that runs `/home/sam/health.sh` every hour, on the hour.',
            starter: L4_H2 + `\n`, setup: L4_DISK + `\n` + L4_SVC, hideGoal: true,
            verify: './health.sh; echo "code $?"; ./health.sh -l 95; echo "code $?"; crontab -l',
            must: [[/getopts/, 'Read `-l` with `getopts`.'], [/\bexit\s+(1\b|\$)/, 'Finish with `exit 1` when anything was wrong.']],
            nudge: 'A `getopts "l:"` loop at the top changes the limit. Add one to a `problems` count wherever a warning is printed, and test it at the end. The cron line is a minute of 0 and four stars.',
            hint: 'At the top: `while getopts "l:" opt; do case $opt in l) limit=$OPTARG ;; esac; done` and `problems=0`. After each warning: `problems=$((problems + 1))`. At the end: `if [ "$problems" -gt 0 ]; then exit 1; fi`. Then `echo "0 * * * * /home/sam/health.sh" > jobs.txt` and `crontab jobs.txt`.',
            sol: L4_H3,
            why: 'That completes Level 4. Patterns that find and reshape text, lists and options, scripts that tidy up and report errors properly, and a machine that checks on itself every hour. That’s the everyday work of looking after Linux servers.' }
        ]
      }
    ]
  }
);
