/* Linux, Level 2 (units 5 to 8): shell scripts, sed and awk, looking after a system, and backups to another machine.
   The practice machine gained if, for, while, $( ), here-documents, a fuller sed and awk, tar, cron, accounts and ssh for this level. */
var L2_LOGS = `mkdir logs\nprintf '09:00 INFO started\\n09:04 ERROR disk full\\n09:10 INFO ok\\n' > logs/web.log\nprintf '09:01 INFO started\\n09:30 INFO ok\\n' > logs/db.log\nprintf '09:02 ERROR no route\\n09:03 ERROR no route\\n09:20 WARN slow\\n' > logs/mail.log`;
var L2_SALES = `printf 'name,team,sales\\nAda,north,120\\nBen,south,80\\nCy,north,200\\nDee,south,45\\nEli,west,150\\n' > sales.csv`;
var L2_CONF = `printf '# app settings\\nport=8080\\nmode=test\\n# set debug to 0 before going live\\ndebug=1\\n' > app.conf`;
var L2_KEY = `ssh-keygen -q\nssh-copy-id sam@nas.home`;
var L2_B1 = `cat > backup.sh << 'EOF'\n#!/bin/bash\nmkdir -p backups\ntar -czf backups/docs-$(date +%F).tar.gz documents\nEOF\nchmod +x backup.sh\n./backup.sh`;
var L2_B2 = `cat > backup.sh << 'EOF'\n#!/bin/bash\nif [ ! -d documents ]; then\n  echo "Nothing to back up"\n  exit 1\nfi\nmkdir -p backups\ntar -czf backups/docs-$(date +%F).tar.gz documents\nEOF\nchmod +x backup.sh\n./backup.sh`;
var L2_B3 = `cat > backup.sh << 'EOF'\n#!/bin/bash\nif [ ! -d documents ]; then\n  echo "Nothing to back up"\n  exit 1\nfi\nmkdir -p backups\ntar -czf backups/docs-$(date +%F).tar.gz documents\nscp backups/docs-$(date +%F).tar.gz sam@nas.home:backups/\nEOF\nchmod +x backup.sh\n./backup.sh\necho "30 2 * * * /home/sam/backup.sh" > jobs.txt\ncrontab jobs.txt`;
var L2_R1 = `sed '1d' sales.csv > data.csv`;
var L2_R2 = L2_R1 + `\nawk -F, '{t[$2] += $3} END {for (k in t) print k, t[k]}' data.csv | sort > totals.txt`;
COURSE_LINUX.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'lx5', title: 'Shell scripts',
    lessons: [
      {
        id: 'lx5l1', title: 'Scripts that take input', blurb: 'Commands inside commands, and arguments',
        steps: [
          { t: 'learn', h: 'A command inside a command',
            md: 'Level 1 ended with a script: a file of commands. This level makes scripts that think.\n\nThe first tool is `$( )`. The shell runs the command inside the brackets, and drops whatever it printed into the line in its place.',
            code: `echo "Today is $(date +%A)"\necho "There are $(ls | wc -l) things here"` },
          { t: 'choice', q: 'What does `echo "I am $(whoami)"` print for the user sam?',
            opts: ['I am sam', 'I am $(whoami)', 'I am whoami', 'Nothing, because of an error'], a: 0,
            why: 'The shell runs `whoami` first, gets `sam` back, and only then runs `echo` with the finished line.' },
          { t: 'learn', h: 'Keeping a result',
            md: 'A result can be kept in a variable and used later. There are no spaces around the `=`, and the value is read back with a `$` in front of the name.',
            setup: LX_SERVER, code: `count=$(grep -c ERROR server.log)\necho "$count errors found"` },
          { t: 'blank', q: 'Put today’s date into a variable', code: `today=___(date +%F)\necho "backup-$today"`, gaps: ['$'],
            opts: ['$', '#', '&', '@'],
            why: '`$( )` runs the command and hands its output to the variable. `date +%F` prints the date as year, month, day.' },
          { t: 'learn', h: 'Writing a script from the terminal',
            md: 'A here-document sends the lines that follow into a command, up to a line holding only the end word. With `cat >` it writes a whole file. The quotes around `\'EOF\'` keep every `$` exactly as typed.\n\nInside a script, `$1` is the first word typed after the script’s name. On a real machine you’d write the file in an editor such as nano, and the result is the same.',
            code: `cat > greet.sh << 'EOF'\n#!/bin/bash\necho "Hello, $1"\nEOF\nchmod +x greet.sh\n./greet.sh Ada` },
          { t: 'choice', q: 'Inside a script, what is `$1`?',
            opts: ['The first word typed after the script’s name', 'The name of the script itself', 'The first line of the script', 'The number of words typed after the name'], a: 0,
            why: 'The words after the name are the script’s arguments: `$1`, `$2` and so on. `$0` is the script’s own name, and `$#` is how many arguments there are.' },
          { t: 'learn', h: 'Quotes around variables',
            md: 'Without quotes, the shell splits a variable’s value at its spaces, so a file called `my notes.txt` becomes two names. Double quotes keep it as one. Make it a habit: write `"$1"` and `"$file"`, not bare.',
            setup: `echo "remember the milk" > "my notes.txt"`, code: `f="my notes.txt"\nwc -l $f\nwc -l "$f"` },
          { t: 'code', q: 'Write a script called count.sh that prints how many lines there are in the file named by its first argument, as a number on its own. Make it runnable, then run it on notes.txt.', starter: ``,
            verify: './count.sh notes.txt', alt: `echo "one more line" >> notes.txt`,
            hint: 'Start with `cat > count.sh << \'EOF\'`, and finish the script with a line saying just `EOF`. Inside, `cat "$1" | wc -l` prints the number alone. Then `chmod +x count.sh` and `./count.sh notes.txt`.',
            sol: `cat > count.sh << 'EOF'\n#!/bin/bash\ncat "$1" | wc -l\nEOF\nchmod +x count.sh\n./count.sh notes.txt` }
        ]
      },
      {
        id: 'lx5l2', title: 'Making decisions', blurb: 'if, tests and exit codes',
        steps: [
          { t: 'learn', h: 'Every command reports back',
            md: 'When a command finishes it leaves a number behind, its exit code. 0 means it worked, and anything else means it didn’t. The shell keeps the last one in `$?`.',
            code: `ls notes.txt\necho $?\nls nothing.txt\necho $?` },
          { t: 'choice', q: 'A command finishes with exit code 0. What does that say?',
            opts: ['It worked', 'It failed', 'It printed nothing', 'It was run with sudo'], a: 0,
            why: 'Zero is success. There’s one way to succeed and many ways to fail, so the other numbers say what went wrong.' },
          { t: 'learn', h: 'if',
            md: '`if` runs a command and looks only at whether it worked. When it did, the lines between `then` and `fi` run. `fi` is `if` backwards, and closes the block.\n\n`grep -q` searches quietly: it prints nothing, and just reports whether it found a match.',
            code: `if grep -q milk notes.txt; then\n  echo "Milk is on the list"\nfi` },
          { t: 'learn', h: 'Tests in square brackets',
            md: 'For questions about files, text and numbers there’s a command called `[`. `[ -f name ]` asks whether a file exists, and `[ -d name ]` asks about a folder. `[ -z "$x" ]` is true when the text is empty, and `[ "$a" = "$b" ]` when two texts match.\n\nNumbers have their own comparisons: `-gt` for greater than, `-lt` for less than and `-eq` for equal. Because `[` is a command, the spaces around everything inside it are required.',
            code: `if [ -f notes.txt ]; then\n  echo "notes.txt is here"\nelse\n  echo "No notes yet"\nfi` },
          { t: 'spot', q: 'This script prints nothing but an error. Which line is broken?',
            code: `count=$(cat todo.txt | wc -l)\nif [$count -gt 2]; then\n  echo "Busy day"\nfi`, a: 2,
            why: 'The brackets need a space on each side: `[ $count -gt 2 ]`. Without them the shell goes looking for a command called `[3`.' },
          { t: 'blank', q: 'Check that a folder called backups exists', code: `if [ ___ backups ]; then\n  echo "Ready"\nfi`, gaps: ['-d'], setup: `mkdir backups`,
            opts: ['-d', '-f', '-z', '-gt'],
            why: '`-d` is true for a folder, a directory. `-f` is true only for an ordinary file.' },
          { t: 'choice', q: 'Which test is true when `$n` is more than 10?',
            opts: ['`[ "$n" -gt 10 ]`', '`[ "$n" > 10 ]`', '`[ "$n" -lt 10 ]`', '`[ "$n" = 10 ]`'], a: 0,
            why: '`-gt` means greater than. Inside single brackets, `>` still means “send the output to a file”, so the second one quietly makes a file called 10.' },
          { t: 'code', q: 'Write an `if` that looks for a folder called backups. If it’s there, print `ready`. If it isn’t, make it and print `made`.', starter: ``,
            alt: `mkdir backups`, show: true,
            must: [[/\bif\b/, 'Use an `if`, so that the same lines cope with both cases.']],
            hint: '`if [ -d backups ]; then`, then `echo ready`, then `else`, then `mkdir backups` and `echo made`, and close with `fi`.',
            sol: `if [ -d backups ]; then\n  echo ready\nelse\n  mkdir backups\n  echo made\nfi` },
          { t: 'fix', q: 'This should print `big` when notes.txt has more than 2 lines. It has two mistakes in its second line. Fix it.',
            starter: `lines=$(cat notes.txt | wc -l)\nif [$lines > 2]; then\n  echo big\nfi`,
            mustNot: [[/\[[^\]\n]*>/, 'Inside square brackets, `>` sends output to a file. Compare numbers with `-gt`.']],
            must: [[/-gt\b/, 'Compare the two numbers with `-gt`, which means “greater than”.']],
            hint: 'Put spaces inside the brackets, and compare with `-gt`: `if [ $lines -gt 2 ]; then`.',
            sol: `lines=$(cat notes.txt | wc -l)\nif [ $lines -gt 2 ]; then\n  echo big\nfi` }
        ]
      },
      {
        id: 'lx5l3', title: 'Loops', blurb: 'Do it once for every file',
        steps: [
          { t: 'learn', h: 'for',
            md: 'A `for` loop runs the same lines once for each item in a list. Each time round, the variable holds the next item. `do` opens the block, and `done` closes it.\n\nThe list is often a pattern such as `*.txt`, which the shell turns into every matching file name.',
            code: `for f in *.txt; do\n  echo "Found $f"\ndone` },
          { t: 'choice', q: 'How many times does the body of `for n in 1 2 3 4; do … done` run?',
            opts: ['Four times', 'Once', 'Ten times', 'Until it’s stopped'], a: 0,
            why: 'Once for each item in the list, and there are four items.' },
          { t: 'learn', h: 'A loop that does real work',
            md: 'Put `$( )` inside a loop and each file can be measured in turn. This counts the errors in every log in a folder, however many logs there are.',
            setup: L2_LOGS, code: `for f in logs/*.log; do\n  echo "$f: $(grep -c ERROR $f)"\ndone` },
          { t: 'order', q: 'Put these lines in order, to copy every text file to a spare with `.bak` on the end, and then list the folder.',
            lines: ['for f in *.txt; do', '  cp "$f" "$f.bak"', 'done', 'ls'],
            why: 'The loop is opened by `for … do`, closed by `done`, and the copying happens in between. `ls` runs once, after the loop has finished.' },
          { t: 'learn', h: 'Reading a file line by line',
            md: '`while` keeps going for as long as its command works. `read line` takes the next line of input into a variable, and fails when the input runs out, which ends the loop. The `< todo.txt` after `done` feeds the file to the whole loop.',
            code: `while read line; do\n  echo "To do: $line"\ndone < todo.txt` },
          { t: 'learn', h: 'Counting',
            md: '`$(( ))` does whole-number sums. Inside it, variables don’t need their `$`. Adding one each time round is how a script counts.',
            code: `n=0\nwhile read line; do\n  n=$((n + 1))\ndone < todo.txt\necho "$n jobs to do"` },
          { t: 'choice', q: 'In `done < todo.txt`, what does the last part do?',
            opts: ['Feeds the file to the loop, a line each time round', 'Saves what the loop prints into the file', 'Runs the loop only if the file exists', 'Deletes the file when the loop ends'], a: 0,
            why: '`<` sends a file in as input, and `read` takes one line of it on each pass. A `>` there would save the loop’s output instead.' },
          { t: 'code', q: 'Every log in the logs folder needs a spare copy beside it, with `.bak` added to its name. Use a loop.', starter: ``,
            setup: L2_LOGS, alt: `echo "10:00 INFO started" > logs/api.log`,
            must: [[/\b(for|while)\b/, 'Use a loop, so that it works however many logs there are.']],
            hint: '`for f in logs/*.log; do`, then `cp "$f" "$f.bak"`, then `done`.',
            sol: `for f in logs/*.log; do\n  cp "$f" "$f.bak"\ndone` },
          { t: 'code', q: 'Print one line for each log in the logs folder: its name, a colon, a space, and how many ERROR lines it holds.', starter: ``,
            setup: L2_LOGS, alt: `echo "10:00 ERROR again" >> logs/db.log`,
            hint: 'Loop over `logs/*.log`. Inside, `echo "$f: $(grep -c ERROR $f)"`.',
            sol: `for f in logs/*.log; do\n  echo "$f: $(grep -c ERROR $f)"\ndone` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'lx6', title: 'Text power tools',
    lessons: [
      {
        id: 'lx6l1', title: 'sed: edit text as it flows', blurb: 'Find and replace from the command line',
        steps: [
          { t: 'learn', h: 'Swap one thing for another',
            md: '`sed` edits text as it passes through. Its best-known command is `s/old/new/`, which swaps the first match on each line. It prints the result, and leaves the file as it was.',
            setup: L2_CONF, code: `cat app.conf\nsed 's/test/live/' app.conf` },
          { t: 'choice', q: 'After `sed \'s/test/live/\' app.conf`, what does the file app.conf hold?',
            opts: ['What it held before: sed only printed the changed text', 'The changed text', 'Nothing: the file is emptied', 'Both versions, one after the other'], a: 0,
            why: 'Like `sort` and `grep`, sed sends its result to the screen. The file changes only if you ask for that.' },
          { t: 'learn', h: 'Every match, and the file itself',
            md: 'Add `g` after the last slash to swap every match on a line, and not only the first. Add the option `-i` to change the file where it sits. There’s no undo, so try the command without `-i` first.',
            setup: L2_CONF, code: `echo "a-b-c" | sed 's/-/+/'\necho "a-b-c" | sed 's/-/+/g'\nsed -i 's/8080/9090/' app.conf\ngrep port app.conf` },
          { t: 'blank', q: 'Swap every comma on each line for a space', code: `sed 's/,/ /___' sales.csv`, gaps: ['g'], setup: L2_SALES,
            opts: ['g', 'a', '*', '2'],
            why: '`g` stands for global: every match on the line. Without it, only the first comma on each line would change.' },
          { t: 'learn', h: 'Deleting and picking lines',
            md: 'A pattern between slashes chooses lines, and `d` deletes them: `/^#/d` drops every line that starts with `#`. A number chooses a line by position, so `1d` drops the first.\n\nWith `-n`, sed prints only what it’s told to with `p`. So `-n \'2,3p\'` shows lines 2 to 3.',
            setup: L2_CONF, code: `sed '/^#/d' app.conf\nsed -n '2,3p' app.conf` },
          { t: 'choice', q: 'What does `sed \'1d\' sales.csv` print?',
            opts: ['Every line except the first', 'Only the first line', 'Every line that contains a 1', 'The file with each 1 removed'], a: 0,
            why: 'A number on its own is a line number. Dropping line 1 is the quick way to remove a header row.' },
          { t: 'code', q: 'This app is going live. Change `mode=test` to `mode=live` in app.conf itself, then show the file.', starter: ``,
            setup: L2_CONF, show: true,
            hint: '`sed -i \'s/mode=test/mode=live/\' app.conf`, then `cat app.conf`.',
            sol: `sed -i 's/mode=test/mode=live/' app.conf\ncat app.conf` },
          { t: 'code', q: 'Print app.conf without its comment lines, and with `debug=1` changed to `debug=0`. Leave the file itself alone.', starter: ``,
            setup: L2_CONF,
            mustNot: [[/\s-\w*i\b/, 'Leave the file as it is this time: no `-i`.']],
            must: [[/\bsed\b/, 'Use `sed` to do the editing.']],
            hint: 'Two seds joined by a pipe: `sed \'/^#/d\' app.conf | sed \'s/debug=1/debug=0/\'`.',
            sol: `sed '/^#/d' app.conf | sed 's/debug=1/debug=0/'` }
        ]
      },
      {
        id: 'lx6l2', title: 'awk: columns and sums', blurb: 'Treat a text file like a small spreadsheet',
        steps: [
          { t: 'learn', h: 'Fields',
            md: '`awk` reads a line at a time and splits it into fields: `$1` is the first, `$2` the second, and `$0` the whole line. `-F,` tells it the fields are separated by commas. The part in curly brackets is what to do with each line.',
            setup: L2_SALES, code: `cat sales.csv\nawk -F, '{print $1, $3}' sales.csv` },
          { t: 'learn', h: 'Only the lines that match',
            md: 'A test in front of the brackets chooses which lines get the treatment. `NR` is the number of the line being read, so `NR > 1` skips a header row. `&&` means “and”.',
            setup: L2_SALES, code: `awk -F, 'NR > 1 && $3 > 100 {print $1, $3}' sales.csv` },
          { t: 'choice', q: 'What does `awk -F, \'$2 == "north" {print $1}\' sales.csv` print?',
            opts: ['The first field of each line whose second field is north', 'Every line that contains the word north', 'The second field of every line', 'The number of lines that mention north'], a: 0,
            why: 'The test picks the lines, and the action says what to print from them. Here that’s the names of the north team.' },
          { t: 'learn', h: 'Adding up',
            md: 'awk has variables, and they start empty with no need to set them up. `total += $3` adds each line’s third field to a running total. The `END` block runs once, after the last line, which is the moment to print it.',
            setup: L2_SALES, code: `awk -F, 'NR > 1 {total += $3} END {print total}' sales.csv` },
          { t: 'blank', q: 'Count the data rows, and print the count once at the end', code: `awk 'NR > 1 {n++} ___ {print n}' sales.csv`, gaps: ['END'], setup: L2_SALES,
            opts: ['END', 'BEGIN', 'LAST', 'DONE'],
            why: '`END` marks what to do when the input has run out. `BEGIN` is its twin, and runs before the first line.' },
          { t: 'learn', h: 'Totals by group',
            md: 'awk’s arrays are indexed by text. `t[$2] += $3` keeps a separate total for each team name. At the end, `for (k in t)` visits each name in turn.\n\nThe names come back in no promised order, so the result is piped through `sort`.',
            setup: L2_SALES, code: `awk -F, 'NR > 1 {t[$2] += $3} END {for (k in t) print k, t[k]}' sales.csv | sort` },
          { t: 'choice', q: 'Why is that last result piped through `sort`?',
            opts: ['awk hands the array’s names back in no promised order', 'awk can’t print more than one line', 'sort adds the totals together', 'The file has to be sorted before awk reads it'], a: 0,
            why: 'On another machine, the same command could list the teams in a different order. Sorting makes the output dependable.' },
          { t: 'code', q: 'Print the total sales of the south team, as a number on its own.', starter: ``,
            setup: L2_SALES, alt: `echo "Fay,south,30" >> sales.csv`,
            hint: '`awk -F, \'$2 == "south" {s += $3} END {print s}\' sales.csv`.',
            sol: `awk -F, '$2 == "south" {s += $3} END {print s}' sales.csv` },
          { t: 'code', q: 'Print the name of everyone who sold 100 or more, in the order they appear in sales.csv. Don’t print the header.', starter: ``,
            setup: L2_SALES, alt: `echo "Gus,west,100" >> sales.csv`,
            hint: '`awk -F, \'NR > 1 && $3 >= 100 {print $1}\' sales.csv`. `NR > 1` skips the header row.',
            sol: `awk -F, 'NR > 1 && $3 >= 100 {print $1}' sales.csv` }
        ]
      },
      {
        id: 'lx6l3', title: 'Build: a sales report', blurb: 'Three stages, from raw file to summary', build: true,
        steps: [
          { t: 'learn', h: 'From a spreadsheet export to an answer',
            md: 'Someone has exported the month’s sales as a CSV file and wants to know how each team did, and who sold the most. With sed, awk and sort that takes three lines.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: L2_SALES, code: `cat sales.csv` },
          { t: 'code', q: 'Stage 1. Make a file called data.csv that holds sales.csv without its header line.', starter: ``, setup: L2_SALES,
            alt: `echo "Fay,east,70" >> sales.csv`,
            hint: '`sed \'1d\' sales.csv > data.csv`.',
            sol: L2_R1 },
          { t: 'code', carry: true, q: 'Stage 2. Make a file called totals.txt with one line for each team: its name, a space and its total sales, sorted by team name.', setup: L2_SALES,
            starter: L2_R1 + `\n`,
            alt: `echo "Fay,east,70" >> sales.csv`,
            hint: 'Keep a total for each team with `t[$2] += $3`, print them in an `END` block with `for (k in t) print k, t[k]`, pipe through `sort`, and send the result to totals.txt.',
            sol: L2_R2 },
          { t: 'code', carry: true, q: 'Stage 3. Add the best seller to the end of totals.txt: a line saying `top:`, a space and the name of the person with the highest sales. Then show the file.', setup: L2_SALES, show: true,
            starter: L2_R2 + `\n`,
            alt: `echo "Fay,east,270" >> sales.csv`,
            hint: 'Sort data.csv by its third field, biggest first, with `sort -t, -k3 -rn data.csv`. Take the first line with `head -1`, print `"top:", $1` with awk, and add it to the file with `>>`. Then `cat totals.txt`.',
            sol: L2_R2 + `\nsort -t, -k3 -rn data.csv | head -1 | awk -F, '{print "top:", $1}' >> totals.txt\ncat totals.txt`,
            why: 'Three lines turned a raw export into a report, and they’d do the same for a file of a million rows. This is why people who work with data keep a terminal open.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'lx7', title: 'Looking after a system',
    lessons: [
      {
        id: 'lx7l1', title: 'Users and groups', blurb: 'Accounts, and who may touch what',
        steps: [
          { t: 'learn', h: 'Who’s who',
            md: 'Every account has a line in `/etc/passwd`: its name, its number, its home folder and the program it starts in. `id` shows your own account and the groups it belongs to.\n\nMost of the lines belong to services, not people.',
            code: `id\ntail -3 /etc/passwd` },
          { t: 'choice', q: 'An account’s line ends in `/usr/sbin/nologin`. What does that tell you?',
            opts: ['Nobody can log in as it: it exists to run a service', 'Its password has run out', 'It’s the administrator’s account', 'Its home folder has been deleted'], a: 0,
            why: 'Services get accounts of their own so that each can touch only its own files. Nobody ever sits down and logs in as one.' },
          { t: 'learn', h: 'Adding a user',
            md: '`useradd -m` makes an account, and the `-m` gives it a home folder. Each new user also gets a group of their own with the same name.\n\nOn a real machine, `sudo passwd kim` would then set a password.',
            code: `sudo useradd -m kim\nid kim\nls -l /home` },
          { t: 'learn', h: 'Groups share access',
            md: 'A group is a list of users who share some access. `groupadd` makes one, and `usermod -aG` adds a user to it. The `a` means “add”, and matters a great deal.',
            setup: `useradd -m kim`, code: `sudo groupadd editors\nsudo usermod -aG editors kim\nid kim` },
          { t: 'choice', q: 'What happens if the `a` is left out, as in `usermod -G editors kim`?',
            opts: ['Kim is taken out of every other extra group', 'Nothing different happens', 'The editors group is deleted', 'Kim’s account is locked'], a: 0,
            why: 'Without `-a`, the list replaces the groups the user had. People have removed themselves from the sudo group this way, and locked themselves out of the administrator’s powers.' },
          { t: 'learn', h: 'A folder for the group',
            md: '`chown user:group` sets who owns something. With the group in place, the middle digit of the permissions decides what its members may do: 775 lets the owner and the group change things, and everyone else only look.',
            setup: `useradd -m kim\ngroupadd editors`, code: `ls -ld /var/www\nsudo chown kim:editors /var/www\nsudo chmod 775 /var/www\nls -ld /var/www` },
          { t: 'choice', q: 'A colleague needs to edit the website’s files, and nothing else. What should they be given?',
            opts: ['Membership of the group that owns those files', 'The root password', 'Membership of the sudo group', 'Permissions of 777 on the folder'], a: 0,
            why: 'Give the least access that does the job. The other three all hand over far more than the files in question.' },
          { t: 'code', q: 'A new starter needs an account called `jo` with a home folder, and must be in the `editors` group, which already exists. Set that up.', starter: ``,
            setup: `groupadd editors`,
            hint: '`sudo useradd -m jo`, then `sudo usermod -aG editors jo`.',
            sol: `sudo useradd -m jo\nsudo usermod -aG editors jo` },
          { t: 'code', q: 'Hand the folder /var/www to the user `jo` and the group `editors`, and set its permissions to 775 so that the group can change it.', starter: ``,
            setup: `groupadd editors\nuseradd -m jo`, verify: 'ls -ld /var/www',
            hint: '`sudo chown jo:editors /var/www`, then `sudo chmod 775 /var/www`.',
            sol: `sudo chown jo:editors /var/www\nsudo chmod 775 /var/www` }
        ]
      },
      {
        id: 'lx7l2', title: 'Services and logs', blurb: 'Programs that run by themselves, and what they report',
        steps: [
          { t: 'learn', h: 'Services',
            md: 'A service is a program that runs in the background with no window: a web server, a database, the thing that answers ssh. On most Linux systems a program called systemd looks after them, and `systemctl` is how you talk to it.\n\nOn a real machine, `status` goes on to say when the service started, and shows its latest lines from the log.',
            code: `systemctl list-units --type=service\nsystemctl status ssh` },
          { t: 'learn', h: 'Running now, and running after a reboot',
            md: 'These are two separate switches. `start` and `stop` change whether a service is running now. `enable` and `disable` change whether it starts when the machine boots.\n\nA printing service has no business on this machine, so it’s stopped and disabled.',
            code: `sudo systemctl stop cups\nsudo systemctl disable cups\nsystemctl status cups` },
          { t: 'choice', q: 'A web server was started with `systemctl start`, and never enabled. What happens after a reboot?',
            opts: ['It isn’t running, until someone starts it again', 'It starts by itself, as before', 'It’s removed from the machine', 'It starts, but refuses connections'], a: 0,
            why: 'This catches people out months later, when a server restarts for an update and the website doesn’t come back.' },
          { t: 'learn', h: 'What a service has been saying',
            md: 'Services can’t print to a screen, so they write to the system’s log. `journalctl -u` and a name shows one service’s lines, and `-n 3` keeps it to the last three.\n\nOlder programs write plain files under `/var/log`, which the tools you know can search.',
            code: `journalctl -u ssh -n 3\nls /var/log` },
          { t: 'learn', h: 'Searching a log',
            md: 'A log is text, so `grep`, `tail` and `wc` all work on it. The newest lines are at the bottom, which is why `tail` is the usual first look.',
            code: `tail -3 /var/log/app.log\ngrep -c ERROR /var/log/app.log` },
          { t: 'choice', q: 'A service refuses to start. Where do you look first?',
            opts: ['Its status and its log', 'The list of user accounts', 'The amount of free disk space', 'The scheduled jobs'], a: 0,
            why: '`systemctl status` and `journalctl -u` nearly always show the reason in plain words, often in the last line or two.' },
          { t: 'blank', q: 'Make nginx start every time the machine boots', code: `sudo systemctl ___ nginx\nsystemctl status nginx`, gaps: ['enable'], setup: `sim service nginx 80 off`,
            opts: ['enable', 'start', 'restart', 'status'],
            why: '`enable` sets it to start at boot. It doesn’t start it now, which is why the status still shows it as inactive.' },
          { t: 'code', q: 'A web server called nginx is installed, but it’s stopped and not set to start at boot. Start it now, and make sure it comes back after every reboot.', starter: ``,
            setup: `sim service nginx 80 off`,
            hint: '`sudo systemctl start nginx`, then `sudo systemctl enable nginx`.',
            sol: `sudo systemctl start nginx\nsudo systemctl enable nginx` },
          { t: 'code', q: 'Show the last 2 ERROR lines in /var/log/app.log.', starter: ``,
            must: [[/\bgrep\b|\bawk\b|\bsed\b/, 'Let a command find the lines: `grep` is the usual one.']],
            hint: '`grep ERROR /var/log/app.log | tail -2`.',
            sol: `grep ERROR /var/log/app.log | tail -2` }
        ]
      },
      {
        id: 'lx7l3', title: 'Scheduling with cron', blurb: 'Jobs that run themselves',
        steps: [
          { t: 'learn', h: 'Five fields and a command',
            md: 'cron runs commands on a schedule. Each user has a list of jobs, called a crontab, with one job to a line. A line is five time fields and then the command:\n\nminute, hour, day of the month, month, day of the week.\n\nA `*` means “every”. So `0 2 * * *` is minute 0 of hour 2, every day: two in the morning. This account has no jobs yet.',
            code: `crontab -l` },
          { t: 'choice', q: 'When does a job with the fields `30 7 * * *` run?',
            opts: ['At 07:30 every day', 'Every 30 minutes', 'At 07:30 on the 30th of each month', 'Every 7 hours'], a: 0,
            why: 'Minute 30, hour 7, and stars for the rest: every day of every month.' },
          { t: 'learn', h: 'Weekdays, and every so often',
            md: 'The last field is the day of the week: 1 is Monday, 5 is Friday, and Sunday is 0. A range such as `1-5` means Monday to Friday.\n\n`*/15` in the minute field means every 15 minutes. So `*/15 9-17 * * 1-5` runs every quarter of an hour during office hours.' },
          { t: 'choice', q: 'When does `*/10 * * * *` run?',
            opts: ['Every ten minutes', 'At ten o’clock each day', 'On the 10th of each month', 'Ten times a day'], a: 0,
            why: 'The `*/10` is in the minute field, and every other field is a star.' },
          { t: 'type', q: 'Type the five time fields for a job that runs at six in the evening, every day.', answers: ['0 18 * * *', '00 18 * * *'],
            why: 'Minute 0, hour 18, then three stars. cron uses the 24-hour clock.' },
          { t: 'learn', h: 'Loading your jobs',
            md: 'On a real machine, `crontab -e` opens your jobs in an editor. Here, the jobs go in a file and `crontab` loads it, which also works everywhere. Loading replaces the whole list.\n\nGive commands by their full path. cron looks for commands in only a couple of the system’s folders, and never in yours.',
            code: `echo "0 2 * * * /home/sam/backup.sh" > jobs.txt\ncrontab jobs.txt\ncrontab -l` },
          { t: 'spot', q: 'One of these cron lines will be refused. Which?',
            code: `0 2 * * * /home/sam/backup.sh\n*/5 * * * * /home/sam/check.sh\n0 25 * * * /home/sam/tidy.sh\n30 6 * * 1 /home/sam/weekly.sh`, a: 3,
            why: 'The second field is the hour, and there’s no hour 25. cron checks the fields when the file is loaded, and rejects the lot.' },
          { t: 'choice', q: 'Why does a cron line say `/home/sam/backup.sh`, and not just `backup.sh`?',
            opts: ['cron looks only in the system’s folders, so it isn’t found', 'Short names are only allowed for root’s jobs', 'cron can only run files kept under /home', 'The slashes tell cron that it’s a script'], a: 0,
            why: 'A job that works when you type it and fails under cron has nearly always tripped over a path.' },
          { t: 'code', q: 'Schedule /home/sam/report.sh for 08:15 on weekdays only, Monday to Friday. Put the line in a file, load it with `crontab`, then list your jobs.', starter: ``,
            verify: 'crontab -l',
            hint: '`echo "15 8 * * 1-5 /home/sam/report.sh" > jobs.txt`, then `crontab jobs.txt`, then `crontab -l`.',
            sol: `echo "15 8 * * 1-5 /home/sam/report.sh" > jobs.txt\ncrontab jobs.txt\ncrontab -l` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'lx8', title: 'Backups and other machines',
    lessons: [
      {
        id: 'lx8l1', title: 'Archives and disk space', blurb: 'Pack folders up, and see what’s using the disk',
        steps: [
          { t: 'learn', h: 'How full is the disk?',
            md: '`df -h` shows each disk and how full it is. `du -sh` and a folder’s name shows how much that one folder holds. Between them they answer “where has the space gone?”.',
            code: `df -h\ndu -sh documents` },
          { t: 'choice', q: 'Which command tells you how much space one folder is using?',
            opts: ['`du -sh` and the folder’s name', '`df -h` and the folder’s name', '`ls -l` and the folder’s name', '`free -h` and the folder’s name'], a: 0,
            why: '`du` measures folders and files. `df` reports on whole disks, and `free` is about memory.' },
          { t: 'learn', h: 'Many files into one',
            md: '`tar` packs a folder and everything in it into a single file, called an archive. The options are letters: `c` to create, `z` to compress it with gzip, and `f` for “the file’s name comes next”. The name ends `.tar.gz` by custom.',
            code: `tar -czf docs.tar.gz documents\nls -lh docs.tar.gz` },
          { t: 'learn', h: 'Look, then unpack',
            md: 'Swap the `c` for a `t` to list what an archive holds, and for an `x` to extract it. `-C` and a folder says where to unpack. Without it, the files land wherever you’re standing.',
            setup: `tar -czf docs.tar.gz documents`, code: `tar -tzf docs.tar.gz\nmkdir restore\ntar -xzf docs.tar.gz -C restore\nls restore/documents` },
          { t: 'blank', q: 'Pack a website’s folder into a compressed archive', code: `tar -___ site.tar.gz projects/site\nls`, gaps: ['czf'],
            opts: ['czf', 'xzf', 'tzf', 'rf'],
            why: 'Create, compress, and the file’s name next. `xzf` would try to unpack an archive that doesn’t exist yet.' },
          { t: 'choice', q: 'Someone you don’t know has sent you an archive. What do you run first?',
            opts: ['`tar -tzf` on it, to list what’s inside', '`tar -xzf` on it, to unpack it', '`sudo tar -xzf` on it', '`chmod 777` on it'], a: 0,
            why: 'Listing changes nothing. Unpacking writes files wherever the archive says, and can overwrite your own.' },
          { t: 'choice', q: 'Why put the date in a backup’s name, as in `docs-2026-12-06.tar.gz`?',
            opts: ['Each day’s backup is kept, and none overwrites the last', 'tar refuses names without a date in them', 'It makes the archive smaller', 'It stops other users reading it'], a: 0,
            why: 'A backup that’s overwritten every night can only take you back one day. If the damage happened two days ago, it’s already in the copy.' },
          { t: 'code', q: 'Pack the pictures folder into a compressed archive called pictures.tar.gz, then list what’s inside the archive.', starter: ``,
            verify: 'tar -tzf pictures.tar.gz',
            must: [[/tar\s+-?\w*z/, 'Add `z` to tar’s options, so that the archive is compressed.']],
            hint: '`tar -czf pictures.tar.gz pictures`, then `tar -tzf pictures.tar.gz`.',
            sol: `tar -czf pictures.tar.gz pictures\ntar -tzf pictures.tar.gz` },
          { t: 'code', q: 'The archive old-site.tar.gz holds an earlier copy of a website. Unpack it into a new folder called restore.', starter: ``,
            setup: `mkdir old\necho "<h1>The old site</h1>" > old/index.html\ntar -czf old-site.tar.gz old\nrm -r old`,
            hint: '`mkdir restore`, then `tar -xzf old-site.tar.gz -C restore`.',
            sol: `mkdir restore\ntar -xzf old-site.tar.gz -C restore` }
        ]
      },
      {
        id: 'lx8l2', title: 'SSH: other machines', blurb: 'Keys, remote commands and copying files across',
        steps: [
          { t: 'learn', h: 'A terminal on another computer',
            md: 'Most Linux servers have no screen, and `ssh` is how you reach them: `ssh user@machine` opens a terminal there, with everything encrypted on the way.\n\nThere’s a storage box on this practice network called nas.home. Here, ssh can run one command on it at a time. At the moment it won’t let you in.',
            code: `ssh sam@nas.home hostname` },
          { t: 'learn', h: 'Keys beat passwords',
            md: 'An ssh key is a pair of files. The private half stays on your machine and never leaves. The public half can be given to any machine you want to reach. Nothing guessable crosses the network, which is why servers prefer keys.\n\n`ssh-keygen` makes a pair. A real one also offers to lock the private key with a passphrase, which is worth accepting.',
            code: `ssh-keygen -t ed25519\nls -l .ssh` },
          { t: 'choice', q: 'Which file is safe to hand to another machine?',
            opts: ['id_ed25519.pub, the public half', 'id_ed25519, the private half', 'Both of them', 'Neither of them'], a: 0,
            why: 'The public key can only be used to check that you hold the private one. Anyone who gets the private half can log in as you.' },
          { t: 'learn', h: 'Installing your public key',
            md: '`ssh-copy-id` adds your public key to the list the other machine trusts. A real one asks for that account’s password, one last time. After that, the key is all you need.',
            setup: `ssh-keygen -q`, code: `ssh-copy-id sam@nas.home\nssh sam@nas.home hostname\nssh sam@nas.home ls backups` },
          { t: 'learn', h: 'Copying files across',
            md: '`scp` copies files over ssh. The far side is written `user@machine:path`, and the colon is what marks it as another machine. It works in both directions.',
            setup: L2_KEY, code: `scp notes.txt sam@nas.home:backups/\nssh sam@nas.home ls backups\nscp sam@nas.home:readme.txt .\ncat readme.txt` },
          { t: 'blank', q: 'Copy a file into the backups folder on the NAS', code: `scp todo.txt sam@nas.home___backups/\nssh sam@nas.home ls backups`, gaps: [':'], setup: L2_KEY,
            opts: [':', '/', '@', '>'],
            why: 'The colon separates the machine from the path on it. Leave it out, and scp takes the whole thing for a name on this machine, and copies here instead.' },
          { t: 'choice', q: 'ssh refuses to use a private key whose permissions are `-rw-r--r--`. Why?',
            opts: ['Other users on the machine could read it', 'The key is too short', 'It has to be owned by root', 'It’s missing permission to run'], a: 0,
            why: 'A private key anyone can read isn’t private. ssh insists that the owner alone can read it: 600, or 400.' },
          { t: 'fix', q: 'ssh is refusing your key, because its permissions are too open. Put them right, then run `hostname` on the NAS.',
            starter: `ssh sam@nas.home hostname`, setup: L2_KEY + `\nchmod 644 .ssh/id_ed25519`, show: true,
            hint: 'Add a line first: `chmod 600 .ssh/id_ed25519`.',
            sol: `chmod 600 .ssh/id_ed25519\nssh sam@nas.home hostname` },
          { t: 'code', q: 'Start from nothing: make an ed25519 key pair, install it for `sam@nas.home`, and copy todo.txt into the backups folder there.', starter: ``,
            hint: '`ssh-keygen -t ed25519`, then `ssh-copy-id sam@nas.home`, then `scp todo.txt sam@nas.home:backups/`.',
            sol: `ssh-keygen -t ed25519\nssh-copy-id sam@nas.home\nscp todo.txt sam@nas.home:backups/` }
        ]
      },
      {
        id: 'lx8l3', title: 'Build: a nightly backup', blurb: 'Three stages: a script, a safety check, a schedule', build: true,
        steps: [
          { t: 'learn', h: 'A backup nobody has to remember',
            md: 'The only backups that happen are the ones nobody has to remember. This build writes a script that packs the documents folder into a dated archive, makes it check before it acts, and then sends a copy to another machine every night.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            code: `ls documents\ndate +%F` },
          { t: 'code', q: 'Stage 1. Write a script called backup.sh. It makes a folder called backups if there isn’t one, then packs the documents folder into `backups/docs-DATE.tar.gz`, where DATE comes from `date +%F`. Make it runnable, and run it.', starter: ``,
            hideGoal: true, verify: 'rm -rf backups; ./backup.sh > /dev/null; ls backups; tar -tzf backups/docs-2026-12-06.tar.gz | wc -l',
            hint: 'Write the file with `cat > backup.sh << \'EOF\'`. Inside: `mkdir -p backups`, then `tar -czf backups/docs-$(date +%F).tar.gz documents`. Close it with `EOF`, then `chmod +x backup.sh` and `./backup.sh`.',
            sol: L2_B1 },
          { t: 'code', carry: true, q: 'Stage 2. Make the script careful. If there’s no documents folder, it should print `Nothing to back up` and stop with exit code 1, before it makes anything.',
            starter: L2_B1 + `\n`, hideGoal: true,
            verify: 'rm -rf backups; mv documents d2; ./backup.sh; echo "code $?"; [ -d backups ] && echo "made a folder too soon"; mv d2 documents; ./backup.sh > /dev/null; ls backups',
            hint: 'Add this above `mkdir`: `if [ ! -d documents ]; then`, then `echo "Nothing to back up"`, then `exit 1`, then `fi`.',
            sol: L2_B2 },
          { t: 'code', carry: true, q: 'Stage 3. Send it away, on a schedule. Add a line to the script that copies the new archive to `sam@nas.home:backups/` with scp. Then load a crontab that runs /home/sam/backup.sh at 02:30 every night. Your key is already on the NAS.',
            starter: L2_B2 + `\n`, setup: L2_KEY, hideGoal: true,
            verify: './backup.sh > /dev/null; ssh sam@nas.home ls backups; crontab -l',
            hint: 'In the script, after the tar line: `scp backups/docs-$(date +%F).tar.gz sam@nas.home:backups/`. Below the script: `echo "30 2 * * * /home/sam/backup.sh" > jobs.txt`, then `crontab jobs.txt`.',
            sol: L2_B3,
            why: 'That completes Level 2. A script that checks before it acts, an archive with the date in its name, a copy on another machine and a schedule: that’s a real backup system, and you wrote every line of it.' }
        ]
      }
    ]
  }
);
