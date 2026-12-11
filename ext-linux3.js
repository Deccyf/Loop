/* Linux, Level 3 (units 9 to 12): scripts built from functions and case, scripts that fail safely, find with tests and actions,
   links, PATH and commands of your own, diff, background jobs, and a service of your own.
   The practice machine gained functions, case, set -e, fuller ${ }, find's -mtime, -size, -exec and -delete, xargs, ln, diff,
   aliases, source, jobs and unit files for this level. */
var L3_LOGS = `mkdir -p logs/archive\nprintf 'started\\nok\\n' > logs/app.log\nprintf 'started\\nERROR disk full\\nok\\n' > logs/db.log\nprintf 'started\\nok\\n' > logs/app.1.log\nprintf 'started\\nERROR no route\\n' > logs/app.2.log\necho "from last year" > logs/archive/2025.log\necho "Logs for the shop. Ask Sam before deleting." > logs/README.txt\nsim age 0 logs logs/archive logs/app.log\nsim age 1 logs/db.log\nsim age 9 logs/app.1.log\nsim age 40 logs/app.2.log\nsim age 400 logs/archive/2025.log\nsim age 90 logs/README.txt\nsim size 40M logs/app.2.log\nsim size 200k logs/db.log`;
var L3_REL = `mkdir -p releases/v1 releases/v2\necho "version 1" > releases/v1/app.txt\necho "version 2" > releases/v2/app.txt\nln -s releases/v1 current`;
var L3_CONF = `printf 'port=8080\\nmode=test\\ndebug=1\\nworkers=2\\n' > app.conf\nprintf 'port=8080\\nmode=live\\ndebug=0\\nworkers=2\\ntimeout=30\\n' > app.conf.new`;
var L3_UNIT = `printf '[Unit]\\nDescription=Sam’s site\\n\\n[Service]\\nExecStart=/usr/bin/python3 -m http.server 8080\\nWorkingDirectory=/home/sam/projects/site\\nRestart=always\\n\\n[Install]\\nWantedBy=multi-user.target\\n' > /etc/systemd/system/site.service`;
var L3_C1 = `cat > cleanup.sh << 'EOF'\n#!/bin/bash\nfind logs -name "*.log" -mtime +30\nEOF\nchmod +x cleanup.sh\n./cleanup.sh`;
var L3_C2 = `cat > cleanup.sh << 'EOF'\n#!/bin/bash\nfind logs -name "*.log" -mtime +30 | xargs tar -czf old-logs.tar.gz\nfind logs -name "*.log" -mtime +30 -delete\nEOF\nchmod +x cleanup.sh\n./cleanup.sh`;
var L3_C3 = `cat > cleanup.sh << 'EOF'\n#!/bin/bash\nset -euo pipefail\ndays=\${1:-30}\ncount=$(find logs -name "*.log" -mtime +$days | wc -l)\nif [ "$count" -eq 0 ]; then\n  echo "Nothing to archive"\n  exit 0\nfi\nfind logs -name "*.log" -mtime +$days | xargs tar -czf old-logs.tar.gz\nfind logs -name "*.log" -mtime +$days -delete\necho "Archived $count files"\nEOF\nchmod +x cleanup.sh\n./cleanup.sh`;
var L3_T1 = `mkdir -p ~/bin\ncat > ~/bin/logtool << 'EOF'\n#!/bin/bash\nerrors() {\n  grep -c ERROR "$1"\n}\nsummary() {\n  awk '{print $3}' "$1" | sort | uniq -c\n}\ncase "$1" in\n  errors) errors "$2" ;;\n  summary) summary "$2" ;;\n  *) echo "Usage: logtool errors|summary FILE"; exit 1 ;;\nesac\nEOF\nchmod +x ~/bin/logtool\nexport PATH="$HOME/bin:$PATH"\nlogtool errors /var/log/app.log`;
var L3_T2 = `mkdir -p ~/bin\ncat > ~/bin/logtool << 'EOF'\n#!/bin/bash\nset -euo pipefail\nerrors() {\n  grep -c ERROR "$1"\n}\nsummary() {\n  awk '{print $3}' "$1" | sort | uniq -c\n}\ncmd=\${1:-}\nfile=\${2:-/var/log/app.log}\nif [ ! -f "$file" ]; then\n  echo "logtool: no such file: $file"\n  exit 2\nfi\ncase "$cmd" in\n  errors) errors "$file" ;;\n  summary) summary "$file" ;;\n  *) echo "Usage: logtool errors|summary FILE"; exit 1 ;;\nesac\nEOF\nchmod +x ~/bin/logtool\nexport PATH="$HOME/bin:$PATH"\nlogtool summary`;
var L3_T3 = `mkdir -p ~/bin\ncat > ~/bin/logtool << 'EOF'\n#!/bin/bash\nset -euo pipefail\nerrors() {\n  grep -c ERROR "$1"\n}\nsummary() {\n  awk '{print $3}' "$1" | sort | uniq -c\n}\ncmd=\${1:-}\nfile=\${2:-/var/log/app.log}\nif [ ! -f "$file" ]; then\n  echo "logtool: no such file: $file"\n  exit 2\nfi\ncase "$cmd" in\n  errors) errors "$file" ;;\n  summary) summary "$file" ;;\n  report)\n    mkdir -p ~/reports\n    summary "$file" > ~/reports/$(date +%F).txt\n    ;;\n  *) echo "Usage: logtool errors|summary|report FILE"; exit 1 ;;\nesac\nEOF\nchmod +x ~/bin/logtool\nexport PATH="$HOME/bin:$PATH"\nlogtool report\necho "0 7 * * * /home/sam/bin/logtool report" > jobs.txt\ncrontab jobs.txt`;
COURSE_LINUX.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'lx9', title: 'Scripts that grow up',
    lessons: [
      {
        id: 'lx9l1', title: 'Functions', blurb: 'Name a job once, and use it again',
        steps: [
          { t: 'learn', h: 'A name for a set of commands',
            md: 'Level 2 scripts ran from top to bottom. As a script grows, the same few lines start turning up in several places. A function gives those lines a name. Write the name, a pair of round brackets, and the commands between curly brackets.\n\nAfter that the name works like any other command.',
            code: `greet() {\n  echo "Hello, $1"\n}\ngreet Ada\ngreet Ben` },
          { t: 'choice', q: 'Inside `greet`, what is `$1`?',
            opts: ['The first word written after `greet` when it’s called', 'The first word typed after the script’s name', 'The name of the function', 'The first line of the function'], a: 0,
            why: 'While a function runs, `$1`, `$2` and `$#` belong to the function. The script’s own arguments are out of sight until the function finishes.' },
          { t: 'learn', h: 'Names that stay inside',
            md: 'A variable set inside a function is, by default, the same variable everywhere in the script. That causes bugs that are hard to find: a function quietly changes a `count` that some other part was using.\n\n`local` keeps a name inside the function. When the function finishes, the outside value is back.',
            code: `count=10\ntally() {\n  local count=0\n  for f in "$@"; do\n    count=$((count + 1))\n  done\n  echo "$count names given"\n}\ntally a.txt b.txt c.txt\necho "count is still $count"` },
          { t: 'blank', q: 'Keep `total` inside the function', code: `add_up() {\n  ___ total=0\n  for n in "$@"; do\n    total=$((total + n))\n  done\n  echo $total\n}\nadd_up 5 10 20`, gaps: ['local'],
            opts: ['local', 'export', 'inside', 'var'],
            why: '`local` is the word. `export` does the opposite job: it passes a variable on to the programs the shell starts.' },
          { t: 'learn', h: 'Handing a result back',
            md: 'There are two ways to get an answer out of a function.\n\nTo hand back a value, print it with `echo`, and catch it with `$( )`.\n\nTo hand back yes or no, finish with an exit code: 0 for yes, anything else for no. A function’s exit code is that of its last command, and that makes a function usable straight after `if`.',
            code: `lines_in() {\n  wc -l < "$1"\n}\nis_long() {\n  [ "$(lines_in "$1")" -gt 3 ]\n}\necho "The report has $(lines_in documents/report.txt) lines"\nif is_long documents/report.txt; then\n  echo "That counts as long"\nfi` },
          { t: 'choice', q: 'A function’s last command fails with exit code 1. What does `if myfunc; then … else … fi` do?',
            opts: ['Runs the `else` part', 'Runs the `then` part', 'Stops the script with an error', 'Runs both parts'], a: 0,
            why: 'To `if`, a function is a command like any other. Exit code 0 means yes and takes the `then` part; anything else takes the `else` part. `return 1` sets the code by hand.' },
          { t: 'spot', q: 'This script is refused before it prints anything. Which line is wrong?',
            code: `#!/bin/bash\nshout() { echo "\${1^^}" }\nshout hello\nshout goodbye`, a: 2,
            why: 'On one line, the last command needs a `;` before the closing bracket: `shout() { echo "${1^^}"; }`. Without it the shell takes `}` as one more word for `echo`, and the function never ends. Spread over several lines, no `;` is needed.' },
          { t: 'code', q: 'Write a script called sizes.sh. In it, define a function called `lines_in` that prints the number of lines in the file it’s given, as a number on its own. Then call it twice: for notes.txt and for documents/report.txt. Make the script runnable, and run it.', starter: ``,
            verify: './sizes.sh', alt: `echo "one more line" >> notes.txt`,
            must: [[/lines_in\s*\(\)|function\s+lines_in/, 'Define a function called `lines_in`, and call it for each file.']],
            nudge: 'A function is its name, `()`, and its commands between curly brackets. Inside it, `$1` is whatever the function was handed.',
            hint: 'Start with `cat > sizes.sh << \'EOF\'`. Inside: `lines_in() {`, then `wc -l < "$1"`, then `}`. Below the function: `lines_in notes.txt` and `lines_in documents/report.txt`. Close with `EOF`, then `chmod +x sizes.sh` and `./sizes.sh`.',
            sol: `cat > sizes.sh << 'EOF'\n#!/bin/bash\nlines_in() {\n  wc -l < "$1"\n}\nlines_in notes.txt\nlines_in documents/report.txt\nEOF\nchmod +x sizes.sh\n./sizes.sh` }
        ]
      },
      {
        id: 'lx9l2', title: 'case, and commands of a script’s own', blurb: 'One value, many choices',
        steps: [
          { t: 'learn', h: 'One value, several choices',
            md: 'A chain of `if` and `elif` that tests the same variable again and again is hard to read. `case` says it once. Each choice is a pattern, a closing round bracket, the commands, and `;;` to finish. The whole thing ends with `esac`, which is `case` backwards.',
            code: `action=stop\ncase "$action" in\n  start) echo "Starting" ;;\n  stop) echo "Stopping" ;;\n  *) echo "No such action: $action" ;;\nesac` },
          { t: 'choice', q: 'What does the choice `*)` match?',
            opts: ['Anything that no earlier choice matched', 'Only a value that is a star', 'Nothing: it marks the end', 'Every value, before the others are tried'], a: 0,
            why: 'The choices are tried from the top, and the first match wins. `*` matches anything, so it goes last, as the catch-all.' },
          { t: 'learn', h: 'Patterns',
            md: 'A choice can offer several patterns with `|` between them, and the patterns are wildcards like the ones for file names: `*.txt` matches anything ending in .txt, and `[yY]` matches either letter.',
            code: `for f in documents/*; do\n  case "$f" in\n    *.txt) echo "$f: text" ;;\n    *.csv|*.tsv) echo "$f: data" ;;\n    *) echo "$f: something else" ;;\n  esac\ndone` },
          { t: 'blank', q: 'Finish the case', code: `answer=y\ncase "$answer" in\n  [yY]|yes) echo "Going ahead" ;;\n  *) echo "Stopping" ;;\n___`, gaps: ['esac'],
            opts: ['esac', 'done', 'fi', 'end'],
            why: '`if` ends with `fi`, a loop’s body ends with `done`, and `case` ends with `esac`.' },
          { t: 'learn', h: 'A script with commands of its own',
            md: 'Many tools take a command as their first word: `apt install`, `git commit`, `systemctl start`. With `case` on `$1`, a script of yours can too.\n\nWhen the word isn’t one the script knows, the custom is to print a usage line and finish with an exit code that isn’t 0, so that whatever ran the script can tell it didn’t work.',
            code: `cat > door.sh << 'EOF'\n#!/bin/bash\ncase "$1" in\n  open) echo "The door is open" ;;\n  shut) echo "The door is shut" ;;\n  *) echo "Usage: $0 open|shut"; exit 1 ;;\nesac\nEOF\nchmod +x door.sh\n./door.sh open\n./door.sh paint\necho "exit code $?"` },
          { t: 'order', q: 'Put these lines in order, to make a case that answers go, stop, and anything else.',
            lines: ['case "$1" in', '  go) echo "Moving" ;;', '  stop) echo "Halted" ;;', '  *) echo "Usage: $0 go|stop" ;;', 'esac'],
            why: '`case … in` opens it and `esac` closes it. The named choices come first and the catch-all `*)` last: if it came first, it would match everything.' },
          { t: 'learn', h: 'Working through the arguments',
            md: '`shift` throws away `$1` and moves the rest along: `$2` becomes `$1`, and `$#` drops by one. A loop that looks at `$1` and then shifts will visit every argument, however many there are. That’s how scripts read options such as `-v`.',
            code: `cat > show.sh << 'EOF'\n#!/bin/bash\nwhile [ $# -gt 0 ]; do\n  echo "$# left, starting with $1"\n  shift\ndone\nEOF\nbash show.sh red green blue` },
          { t: 'code', q: 'Write a script called notes.sh that takes a command. `add TEXT` puts TEXT on the end of notes.txt. `count` prints how many lines notes.txt has, as a number on its own. Anything else prints `Usage: notes.sh add|count` and finishes with exit code 1. Make it runnable, then use it to add the note `Post the letter`.', starter: ``,
            hideGoal: true, verify: './notes.sh count; ./notes.sh add "Ring the bank"; tail -2 notes.txt; ./notes.sh count; ./notes.sh sing; echo "code $?"',
            must: [[/\bcase\b[\s\S]*\besac\b/, 'Use `case` on `$1` to choose between the commands.']],
            nudge: 'The command is `$1` and the text is `$2`. Each choice in a `case` ends with `;;`, and `*)` catches everything else.',
            hint: 'Inside the script: `case "$1" in`, then `add) echo "$2" >> notes.txt ;;`, then `count) wc -l < notes.txt ;;`, then `*) echo "Usage: notes.sh add|count"; exit 1 ;;`, then `esac`. After `chmod +x notes.sh`, run `./notes.sh add "Post the letter"`.',
            sol: `cat > notes.sh << 'EOF'\n#!/bin/bash\ncase "$1" in\n  add) echo "$2" >> notes.txt ;;\n  count) wc -l < notes.txt ;;\n  *) echo "Usage: notes.sh add|count"; exit 1 ;;\nesac\nEOF\nchmod +x notes.sh\n./notes.sh add "Post the letter"` }
        ]
      },
      {
        id: 'lx9l3', title: 'Scripts that fail safely', blurb: 'Stop at the first problem, and say why',
        steps: [
          { t: 'learn', h: 'A script that carries on regardless',
            md: 'By default, when a command in a script fails, the script shrugs and runs the next line. That can be dangerous. Here the `cd` fails, so the lines after it run in the wrong folder. If the next line were `rm -r *`, it would empty your home folder.',
            code: `cat > tidy.sh << 'EOF'\n#!/bin/bash\ncd /tmp/old-files\necho "About to clear out $(pwd)"\nEOF\nbash tidy.sh` },
          { t: 'learn', h: 'Stop at the first failure',
            md: 'One line near the top changes that.\n\n`set -e` stops the script as soon as a command fails.\n`set -u` treats a variable that was never set as an error. That catches misspelt names, which would otherwise quietly be empty.\n`set -o pipefail` makes a pipe count as failed if any command along it fails, not only the last.\n\nThey’re usually written together, and it’s worth starting every script with them.',
            code: `cat > tidy.sh << 'EOF'\n#!/bin/bash\nset -euo pipefail\ncd /tmp/old-files\necho "About to clear out $(pwd)"\nEOF\nbash tidy.sh\necho "exit code $?"` },
          { t: 'choice', q: 'A script starts with `set -u`. It sets `folder=backups` and later runs `rm -r "$fodler/old"`. What happens?',
            opts: ['The script stops, saying `fodler` was never set', 'It removes `backups/old`', 'It removes `/old`, because the name is empty', 'Nothing: `rm` ignores the mistake'], a: 0,
            why: 'Without `set -u` the misspelt name would be empty and the command would become `rm -r "/old"`, aimed at the top of the disk. With it, the script stops at the mistake.' },
          { t: 'learn', h: 'Fallbacks, and things that must be given',
            md: 'With `set -u` on, using `$1` when no argument was given would be an error, so say what you mean.\n\n`${1:-documents}` means the first argument, or `documents` if there isn’t one.\n`${1:?give a folder}` means the first argument, and if there isn’t one, stop with that message.',
            code: `cat > count.sh << 'EOF'\n#!/bin/bash\nset -euo pipefail\ndir=\${1:-documents}\necho "$dir holds $(ls "$dir" | wc -l) things"\nEOF\nbash count.sh\nbash count.sh pictures` },
          { t: 'blank', q: 'Stop with a message when no name is given', code: `#!/bin/bash\nset -euo pipefail\nname=\${1___give a name}\necho "Hello, $name"`, gaps: [':?'],
            opts: [':?', ':-', ':+', '%'],
            why: '`:?` stops the script with the message. `:-` would have used the words as a fallback, and greeted somebody called “give a name”.' },
          { t: 'learn', h: 'Watching a script work',
            md: 'When a script does the wrong thing, run it with `bash -x`. Each command is shown, after a `+`, just before it runs, with every variable already swapped for its value; one run inside `$( )` gets `++`. The wrong value is usually easy to see.',
            code: `bash -x count.sh pictures`, setup: `printf '#!/bin/bash\\nset -euo pipefail\\ndir=\${1:-documents}\\necho "$dir holds $(ls "$dir" | wc -l) things"\\n' > count.sh` },
          { t: 'choice', q: 'In the output of `bash -x`, what do the lines beginning with `+` show?',
            opts: ['Each command as it’s about to run, with its variables filled in', 'The lines of the script that contain errors', 'What each command printed', 'How long each command took'], a: 0,
            why: 'The `+` lines are the script’s own commands, as the shell sees them after it has swapped in every variable. What the commands print appears as usual, without a `+`.' },
          { t: 'code', q: 'Write a script called pack.sh that packs a folder into an archive called NAME.tar.gz, where NAME is the folder’s name. The folder is the first argument, and it’s `documents` when none is given. Start the script with the safety line, so that it stops at the first failure. Its last line prints `Packed NAME`, which must appear only when the packing worked. Make it runnable, and run it with no argument.', starter: ``,
            hideGoal: true, verify: 'rm -f *.tar.gz; ./pack.sh > /dev/null; ./pack.sh pictures; ls *.tar.gz | cat; ./pack.sh nothing-here > /dev/null 2>&1 || echo "stopped"; ./pack.sh nothing-here 2> /dev/null | grep -c Packed',
            must: [[/set\s+-e/, 'Begin the script with `set -euo pipefail`, so that it stops at the first failure.']],
            nudge: 'With `set -e` at the top, a line is reached only if every line before it worked. `${1:-word}` gives a fallback for a missing argument.',
            hint: 'Inside the script: `set -euo pipefail`, then `dir=${1:-documents}`, then `tar -czf "$dir.tar.gz" "$dir"`, then `echo "Packed $dir"`. Because of `set -e`, the `echo` is never reached when `tar` fails.',
            sol: `cat > pack.sh << 'EOF'\n#!/bin/bash\nset -euo pipefail\ndir=\${1:-documents}\ntar -czf "$dir.tar.gz" "$dir"\necho "Packed $dir"\nEOF\nchmod +x pack.sh\n./pack.sh` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'lx10', title: 'Finding and acting',
    lessons: [
      {
        id: 'lx10l1', title: 'find, in depth', blurb: 'By name, by kind, by age and by size',
        steps: [
          { t: 'learn', h: 'A search with tests',
            md: '`find` walks through a folder and everything beneath it, and prints whatever passes its tests. You’ve met `-name`. `-type f` keeps only files, and `-type d` only folders. When there are several tests, something has to pass all of them.',
            setup: L3_LOGS, code: `find logs\nfind logs -type f -name "*.log"` },
          { t: 'learn', h: 'By age',
            md: '`-mtime` tests how many days ago something was last changed. The sign matters: `-mtime +7` means more than 7 days ago, and `-mtime -7` means within the last 7 days.\n\nOn this practice machine, today is 6 December.',
            setup: L3_LOGS, code: `ls -l logs\nfind logs -type f -mtime +7` },
          { t: 'choice', q: 'What does `find . -mtime -2` list?',
            opts: ['Things changed within the last 2 days', 'Things changed more than 2 days ago', 'Things changed exactly 2 days ago', 'The 2 newest things'], a: 0,
            why: 'A minus sign means less than: changed less than 2 days ago. A plus sign means more than, and no sign means exactly.' },
          { t: 'learn', h: 'By size, and how deep to look',
            md: '`-size +1M` keeps what’s bigger than one megabyte; `k` is for kilobytes and `G` for gigabytes. `-maxdepth 1` stops `find` going into the folders inside the one it was given. And `-not` turns the test after it round.',
            setup: L3_LOGS, code: `find logs -type f -size +1M\nfind logs -maxdepth 1 -type f -not -name "*.log"` },
          { t: 'blank', q: 'List the files that haven’t changed for more than 30 days', setup: L3_LOGS, code: `find logs -type f ___ +30`, gaps: ['-mtime'],
            opts: ['-mtime', '-size', '-name', '-days'],
            why: '`-mtime` is short for modification time, and it counts in days.' },
          { t: 'type', q: 'Type the command that lists everything under /var/log that is bigger than 100 kilobytes.', answers: ['find /var/log -size +100k', 'find /var/log -type f -size +100k', 'find /var/log/ -size +100k', 'find /var/log/ -type f -size +100k', 'sudo find /var/log -size +100k', 'sudo find /var/log -type f -size +100k'],
            why: 'The place to start comes first, and then the test. `+100k` is more than 100 kilobytes.' },
          { t: 'code', q: 'A disk is filling up. List the files under logs that are bigger than 1 megabyte and haven’t changed for more than a week.', starter: ``, setup: L3_LOGS,
            alt: `echo x > logs/archive/huge.log\nsim age 20 logs/archive/huge.log\nsim size 9M logs/archive/huge.log\necho y > logs/new-big.log\nsim age 0 logs/new-big.log\nsim size 5M logs/new-big.log`,
            nudge: '`find` can test size and age as well as names, and something has to pass every test on the line.',
            hint: 'Three tests, one after another: `-type f`, `-size +1M` and `-mtime +7`.',
            sol: `find logs -type f -size +1M -mtime +7` },
          { t: 'code', q: 'Count the files that sit directly in logs, leaving out the folder inside it and anything deeper. Show the number on its own.', starter: ``, setup: L3_LOGS,
            alt: `echo x > logs/archive/extra.log\necho y > logs/extra.txt`,
            nudge: 'One option stops `find` going deeper than the folder it was given, and one test keeps files only. The counting is a job for `wc`.',
            hint: '`find logs -maxdepth 1 -type f` lists them, one to a line. Pipe that into `wc -l`.',
            sol: `find logs -maxdepth 1 -type f | wc -l` }
        ]
      },
      {
        id: 'lx10l2', title: 'Acting on what you find', blurb: '-exec, -delete and xargs',
        steps: [
          { t: 'learn', h: 'Run a command on each',
            md: '`-exec` runs a command on everything `find` finds. Write the command after it, put `{}` where the name should go, and finish with `\\;` so that `find` knows where the command ends.',
            setup: L3_LOGS, code: `find logs -name "*.log" -exec wc -l {} \\;` },
          { t: 'choice', q: 'In `find . -name "*.bak" -exec rm {} \\;` what does `{}` stand for?',
            opts: ['Each thing found, one at a time', 'Every thing found, all at once', 'The folder the search started in', 'An empty list'], a: 0,
            why: '`find` runs the command once for each thing it finds, with `{}` swapped for that one name. Ending with `+` in place of `\\;` hands over all the names in one go, which is quicker when there are thousands.' },
          { t: 'learn', h: 'Look first, then delete',
            md: '`-delete` removes whatever passed the tests, and nothing comes back from that. So run the `find` on its own first and read the list. When the list is right, press the up arrow and add `-delete` to the end.',
            setup: L3_LOGS, code: `find logs -name "*.log" -mtime +30\nfind logs -name "*.log" -mtime +30 -delete\nfind logs -type f` },
          { t: 'choice', q: 'Which of these is the dangerous one?',
            opts: ['`find logs -delete -name "*.tmp"`', '`find logs -name "*.tmp" -delete`', '`find logs -name "*.tmp"`', '`find logs -name "*.tmp" -exec ls -l {} \\;`'], a: 0,
            why: '`find` works along its line from left to right. With `-delete` first, each thing is deleted before the name is ever tested, so the whole of logs goes. Tests first, action last.' },
          { t: 'learn', h: 'xargs: lines into arguments',
            md: 'Some commands want names as arguments, not as input down a pipe. `xargs` sits in a pipe, gathers the lines coming in, and puts them on the end of the command it’s given.\n\nHere `grep -l` is handed every log file, and names the ones that contain ERROR.',
            setup: L3_LOGS, code: `find logs -name "*.log" | xargs grep -l ERROR` },
          { t: 'blank', q: 'Count the lines in every log file', setup: L3_LOGS, code: `find logs -name "*.log" | ___ wc -l`, gaps: ['xargs'],
            opts: ['xargs', 'exec', 'args', 'each'],
            why: 'Without `xargs`, `wc -l` would count the lines of the list itself: how many names there are. With it, the names become arguments, and `wc` opens each file.' },
          { t: 'code', q: 'Gather every .txt file from anywhere under documents into a new folder called texts. The originals stay where they are.', starter: ``,
            alt: `mkdir documents/old\necho "A memo" > documents/old/memo.txt`,
            nudge: '`find` can run a command on each thing it finds, with `{}` standing for the name.',
            hint: 'Make the folder first with `mkdir texts`. Then `find documents -name "*.txt" -exec cp {} texts \\;` copies each one in.',
            sol: `mkdir texts\nfind documents -name "*.txt" -exec cp {} texts \\;` },
          { t: 'code', q: 'Delete the .log files under logs that haven’t changed for more than 30 days. Everything else stays, however old it is.', starter: ``, setup: L3_LOGS,
            alt: `echo x > logs/archive/2024.log\nsim age 700 logs/archive/2024.log\necho y > logs/notes.txt\nsim age 200 logs/notes.txt`,
            nudge: 'Two tests are needed, one for the name and one for the age, or the old README goes too. List first, and add the deleting once the list is right.',
            hint: 'Run `find logs -name "*.log" -mtime +30` first and read the list. Then run it again with `-delete` on the end.',
            sol: `find logs -name "*.log" -mtime +30 -delete` }
        ]
      },
      {
        id: 'lx10l3', title: 'Build: a clean-up tool', blurb: 'Three stages: find, archive, and take care', build: true,
        steps: [
          { t: 'learn', h: 'Old logs, dealt with properly',
            md: 'Logs pile up until the disk is full, and then something important stops. This build writes the script that every server ends up needing: it finds the old logs, packs them into one archive in case anybody wants them, and only then deletes them.\n\nIt’s built in three stages, and your work carries over from each stage to the next.',
            setup: L3_LOGS, code: `ls -l logs logs/archive` },
          { t: 'code', q: 'Stage 1. Write a script called cleanup.sh that lists the .log files under logs that haven’t changed for more than 30 days. Make it runnable, and run it.', starter: ``, setup: L3_LOGS,
            hideGoal: true, verify: './cleanup.sh; echo x > logs/archive/2024.log; ./cleanup.sh | wc -l',
            nudge: 'The script needs only one command: a `find` with a test for the name and a test for the age.',
            hint: 'Write the file with `cat > cleanup.sh << \'EOF\'`. Inside, one line: `find logs -name "*.log" -mtime +30`. Close with `EOF`, then `chmod +x cleanup.sh` and `./cleanup.sh`.',
            sol: L3_C1 },
          { t: 'code', carry: true, q: 'Stage 2. Listing isn’t enough. Change the script so that it packs those files into an archive called old-logs.tar.gz, and then deletes them from logs.', setup: L3_LOGS,
            starter: L3_C1 + `\n`, hideGoal: true, verify: 'tar -tzf old-logs.tar.gz; find logs -type f',
            nudge: '`tar` wants the names as arguments, so the list from `find` has to go through `xargs`. Pack first, and delete only after that.',
            hint: 'Pipe the list into `xargs tar -czf old-logs.tar.gz` to pack the files. Then, on the next line, the same `find` again with `-delete` on the end.',
            sol: L3_C2 },
          { t: 'code', carry: true, q: 'Stage 3. Make it careful. Start with the safety line. Take the number of days as the first argument, with 30 when none is given. When no file is old enough, print `Nothing to archive` and stop there, making no archive. Otherwise finish by printing `Archived N files`, with the number that were packed.', setup: L3_LOGS,
            starter: L3_C2 + `\n`, hideGoal: true,
            verify: 'rm -f old-logs.tar.gz; ./cleanup.sh 500; ls old-logs.tar.gz 2> /dev/null | wc -l; ./cleanup.sh 5; tar -tzf old-logs.tar.gz | wc -l; find logs -type f | wc -l; ./cleanup.sh',
            must: [[/set\s+-e/, 'Begin the script with `set -euo pipefail`.']],
            nudge: 'Count the files into a variable before doing anything else. The count decides between the two messages, and the number of days goes where 30 was.',
            hint: 'After `set -euo pipefail`: `days=${1:-30}`, then `count=$(find logs -name "*.log" -mtime +$days | wc -l)`. An `if [ "$count" -eq 0 ]` prints the message and runs `exit 0`. Use `+$days` in both `find` lines, and end with `echo "Archived $count files"`.',
            sol: L3_C3,
            why: 'A script that checks before it acts, keeps a copy of what it removes, and can be told how far back to go. That’s the shape of most of the housekeeping scripts running on servers everywhere.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'lx11', title: 'How the system fits together',
    lessons: [
      {
        id: 'lx11l1', title: 'Links', blurb: 'A signpost to a file somewhere else',
        steps: [
          { t: 'learn', h: 'A signpost',
            md: 'A symbolic link is a tiny file that holds a path to another file or folder. Open the link and you get what it points at. `ln -s` makes one: first what to point at, then the name of the link.\n\n`ls -l` marks a link with an `l` at the start and shows where it leads.',
            code: `ln -s documents/report.txt report\nls -l report\nhead -2 report` },
          { t: 'choice', q: 'You run `rm report` on that link. What is removed?',
            opts: ['Only the link: documents/report.txt is untouched', 'Both the link and documents/report.txt', 'Only documents/report.txt', 'Nothing: `rm` refuses to work on links'], a: 0,
            why: '`rm` removes the signpost and leaves the place it pointed at alone. Reading and writing go through a link; removing and renaming act on the link itself.' },
          { t: 'learn', h: 'When the target goes',
            md: 'A link holds a path and nothing else. If the file at that path is removed or renamed, the link stays behind, pointing at nothing. Opening it gives the same error as any missing file, which is confusing when `ls` shows the name plainly there.',
            code: `ln -s todo.txt later\nrm todo.txt\nls -l later\ncat later` },
          { t: 'learn', h: 'Where systems use them',
            md: 'Links let one name stand for whichever version is in use. A common way to put out a new version of a site: each release gets a folder of its own, and a link called `current` points at the live one. Going live is one command that swings the link, and going back is the same command again.\n\n`-f` replaces a link that’s already there, and `-n` says to treat `current` as a link to be replaced, not as a folder to put things in.',
            setup: L3_REL, code: `cat current/app.txt\nln -sfn releases/v2 current\ncat current/app.txt\nls -l current` },
          { t: 'blank', q: 'Swing `current` over to version 2', setup: L3_REL, code: `ln ___ releases/v2 current\ncat current/app.txt`, gaps: ['-sfn'],
            opts: ['-sfn', '-s', '-r', '-x'],
            why: '`-s` alone would fail, or worse: because `current` leads to a folder, the new link would be made inside that folder. `-sfn` replaces the link itself.' },
          { t: 'choice', q: '`ls -l` shows this line. What is `latest`?\n\n`lrwxrwxrwx 1 sam sam 12 Dec  6 10:30 latest -> logs/app.log`',
            opts: ['A symbolic link that points at logs/app.log', 'A copy of logs/app.log', 'A folder that anyone can write to', 'A program that anyone can run'], a: 0,
            why: 'The leading `l` and the arrow both say link. The `rwxrwxrwx` on a link means nothing: the permissions that count are those of the file it points at.' },
          { t: 'code', q: 'Make a symbolic link called site, here in your home folder, that points at projects/site. Then, going through the link, put the line `<p>Open now.</p>` on the end of index.html.', starter: ``,
            nudge: 'With `ln -s`, what to point at comes first and the link’s name second. After that the link works in a path like any folder.',
            hint: '`ln -s projects/site site` makes the link. Then `echo "<p>Open now.</p>" >> site/index.html` writes through it.',
            sol: `ln -s projects/site site\necho "<p>Open now.</p>" >> site/index.html` },
          { t: 'code', q: 'The link `current` points at releases/v1, and version 2 is ready. Swing `current` over to releases/v2, and then remove the releases/v1 folder.', starter: ``, setup: L3_REL,
            nudge: 'A link that’s already there has to be replaced, not added to. Three letters after `ln -` do that.',
            hint: '`ln -sfn releases/v2 current` replaces the link. Then `rm -r releases/v1`.',
            sol: `ln -sfn releases/v2 current\nrm -r releases/v1` }
        ]
      },
      {
        id: 'lx11l2', title: 'PATH, and commands of your own', blurb: 'How the shell finds a command, and how to add yours',
        steps: [
          { t: 'learn', h: 'How the shell finds a command',
            md: 'When you type `ls`, the shell has to find a program with that name. It looks through a list of folders, in order, and runs the first match. The list is kept in a variable called `PATH`, with colons between the folders. `which` shows where a command was found.',
            code: `echo $PATH\nwhich ls` },
          { t: 'learn', h: 'A command of your own',
            md: 'So to make a command of your own, put a runnable script in a folder that’s on the list. The custom is a folder called `bin` in your home folder, added to the front of `PATH`.\n\nWatch the first try fail: the script exists, but the shell doesn’t look there yet.',
            code: `mkdir -p ~/bin\ncat > ~/bin/today << 'EOF'\n#!/bin/bash\ndate +%A\nEOF\nchmod +x ~/bin/today\ntoday\nexport PATH="$HOME/bin:$PATH"\ntoday\nwhich today`, oops: true },
          { t: 'choice', q: 'Why did the first `today` say “command not found”, when the script was there and runnable?',
            opts: ['The shell only searches `PATH`, and `~/bin` wasn’t in it yet', 'Scripts can only be run with `./` in front', 'The script had no `.sh` on the end of its name', '`chmod +x` takes a moment before it works'], a: 0,
            why: 'The shell never searches the whole disk. A command is found only if it’s in a `PATH` folder, or if you give its path yourself, as in `./today` or `~/bin/today`.' },
          { t: 'learn', h: 'Aliases',
            md: 'An alias is a short name for a longer command. It’s the quick way to save typing something you run all day. `alias` with nothing after it lists the ones you have.',
            code: `alias la='ls -la'\nla documents\nalias` },
          { t: 'learn', h: 'Making it last',
            md: 'An alias, or a change to `PATH`, lasts only until the terminal is closed. To keep one, put the line in `~/.bashrc`, a file that bash reads each time a terminal opens.\n\nA terminal that’s already open won’t notice the change. `source` reads the file into the shell you’re in.',
            code: `cat ~/.bashrc\necho "alias ports='ss -tln'" >> ~/.bashrc\nsource ~/.bashrc\nports` },
          { t: 'blank', q: 'Add your own bin folder without losing the rest', code: `export PATH="$HOME/bin:___"\necho $PATH`, gaps: ['$PATH'],
            opts: ['$PATH', '$HOME', '/bin', '~'],
            why: 'The new value is your folder, a colon, and then everything `PATH` held before. Leave `$PATH` out and the list would hold only your folder, and `ls`, `cat` and the rest would stop being found.' },
          { t: 'choice', q: 'You add an alias to `~/.bashrc`, and it doesn’t work in the terminal you have open. Why?',
            opts: ['The file is read when a terminal starts, so this one hasn’t seen the change', 'Aliases in a file need `export` in front', 'The file needs `chmod +x` first', 'An alias only works after a restart of the machine'], a: 0,
            why: 'Run `source ~/.bashrc` to load it now, or open a new terminal. The file doesn’t need to be runnable, because the shell reads it and nothing runs it as a program.' },
          { t: 'code', q: 'Make a command of your own called count-notes. It prints how many lines `~/notes.txt` has, as a number on its own. Keep it in `~/bin`, put `~/bin` on your PATH with `export`, and then use it from inside the documents folder.', starter: ``,
            hideGoal: true, verify: 'cd /tmp; count-notes; echo "one more" >> ~/notes.txt; count-notes; which count-notes',
            nudge: 'A command of your own is a runnable script in a folder that `PATH` lists. The script should name the notes file by its full path, so that it works from anywhere.',
            hint: '`mkdir -p ~/bin`, then write `~/bin/count-notes` with a here-document. Inside it: `wc -l < ~/notes.txt`. Make it runnable, run `export PATH="$HOME/bin:$PATH"`, then `cd documents` and `count-notes`.',
            sol: `mkdir -p ~/bin\ncat > ~/bin/count-notes << 'EOF'\n#!/bin/bash\nwc -l < ~/notes.txt\nEOF\nchmod +x ~/bin/count-notes\nexport PATH="$HOME/bin:$PATH"\ncd documents\ncount-notes` }
        ]
      },
      {
        id: 'lx11l3', title: 'Comparing files', blurb: 'diff: exactly what changed',
        steps: [
          { t: 'learn', h: 'What changed?',
            md: 'Two versions of a settings file, and something has stopped working. Reading both and hoping to notice the difference doesn’t scale past a few lines. `diff` compares them line by line.\n\nLines marked `<` are from the first file, and lines marked `>` are from the second. The line above each group says where: `2,3c2,3` means lines 2 to 3 changed, and `4a5` means a line was added after line 4.',
            setup: L3_CONF, code: `cat app.conf\ndiff app.conf app.conf.new` },
          { t: 'choice', q: 'In `diff old.txt new.txt`, what does a line starting with `>` show?',
            opts: ['A line that’s in new.txt, the second file', 'A line that’s in old.txt, the first file', 'A line that’s the same in both', 'A line that was moved'], a: 0,
            why: 'The arrows point at the file the line comes from: `<` towards the first name on the command line, `>` towards the second.' },
          { t: 'learn', h: 'The unified format',
            md: '`diff -u` shows the same changes the way Git does: lines taken away start with `-`, lines added start with `+`, and unchanged lines are shown around them so that you can see where you are. Most people find this one easier to read.',
            setup: L3_CONF, code: `diff -u app.conf app.conf.new` },
          { t: 'learn', h: 'diff inside a script',
            md: '`diff` also reports through its exit code: 0 when the files match, and 1 when they differ. So it works straight after `if`. `-q` keeps it brief, and sending the output to `/dev/null` keeps it silent.',
            setup: L3_CONF, code: `cp app.conf app.conf.bak\nif diff -q app.conf app.conf.bak > /dev/null; then\n  echo "No changes"\nelse\n  echo "Something changed"\nfi` },
          { t: 'choice', q: 'Two files differ. What exit code does `diff` finish with?',
            opts: ['1', '0', '2', '127'], a: 0,
            why: '0 means no differences, and 1 means differences were found. 2 is kept for real trouble, such as a file that doesn’t exist. It’s one of the few commands where a code that isn’t 0 doesn’t mean something went wrong.' },
          { t: 'learn', h: 'Keep a copy, change, compare',
            md: 'A good habit before editing any settings file: copy it, make the change, and then `diff` the two. The output shows exactly what you did and nothing else, and if it shows more than you meant, the copy is right there to put back.',
            setup: L3_CONF, code: `cp app.conf app.conf.bak\nsed -i 's/debug=1/debug=0/' app.conf\ndiff app.conf.bak app.conf` },
          { t: 'code', q: 'Save the differences between app.conf and app.conf.new, in the unified format, in a file called changes.diff.', starter: ``, setup: L3_CONF,
            alt: `echo "colour=blue" >> app.conf.new`,
            nudge: 'One option gives the unified format, and `>` sends what a command prints into a file.',
            hint: '`diff -u app.conf app.conf.new > changes.diff`. The old file goes first.',
            sol: `diff -u app.conf app.conf.new > changes.diff` },
          { t: 'code', q: 'Write a script called same.sh that takes two file names. It prints `same` when their contents match and `different` when they don’t, and nothing else. Make it runnable, and try it on app.conf and app.conf.new.', starter: ``, setup: L3_CONF,
            hideGoal: true, verify: './same.sh app.conf app.conf; ./same.sh app.conf app.conf.new; ./same.sh app.conf.new app.conf',
            nudge: '`diff` finishes with exit code 0 when the files match, so it can go straight after `if`. Its own output needs sending somewhere out of sight.',
            hint: 'Inside the script: `if diff -q "$1" "$2" > /dev/null; then`, `echo "same"`, `else`, `echo "different"`, `fi`.',
            sol: `cat > same.sh << 'EOF'\n#!/bin/bash\nif diff -q "$1" "$2" > /dev/null; then\n  echo "same"\nelse\n  echo "different"\nfi\nEOF\nchmod +x same.sh\n./same.sh app.conf app.conf.new` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'lx12', title: 'Running things properly',
    lessons: [
      {
        id: 'lx12l1', title: 'Jobs and signals', blurb: 'Work in the background, and how to stop it',
        steps: [
          { t: 'learn', h: 'Into the background',
            md: 'A command normally holds the terminal until it finishes. Put `&` on the end and the shell sets it going and gives the prompt straight back. It prints the job’s number in square brackets, and then its process ID. `jobs` lists what this terminal has running.\n\nOn this practice machine time stands still, so a background job runs until you stop it.',
            code: `sleep 300 &\njobs\nps` },
          { t: 'learn', h: 'Asking, and insisting',
            md: '`kill` sends a signal to a process. Give it a process ID, or a job number with `%` in front.\n\nPlain `kill` sends TERM, which asks the program to finish. A well-made program tidies up first: it saves its work and removes its temporary files.\n\n`kill -9` sends KILL. The program gets no say and no chance to tidy up. Keep it for programs that ignore TERM.',
            code: `sleep 300 &\nsleep 600 &\nkill %1\nkill -9 %2\njobs` },
          { t: 'choice', q: 'Why try plain `kill` before `kill -9`?',
            opts: ['TERM lets the program tidy up first; KILL stops it dead', '`kill -9` only works when you’re root', 'Plain `kill` is the quicker of the two', '`kill -9` starts the program again afterwards'], a: 0,
            why: 'A database stopped with KILL in the middle of a write can be left with damaged files. Ask first, wait a few seconds, and insist only if it’s still there.' },
          { t: 'learn', h: 'Carrying on after you leave',
            md: 'When a terminal closes, the shell sends HUP, for hang-up, to its jobs, and they stop. That’s a nasty surprise when you’ve started a two-hour job over ssh and then shut the laptop.\n\n`nohup` shields a command from that signal. Whatever it would have printed goes into a file called nohup.out.',
            code: `nohup sleep 600 &\njobs\nls` },
          { t: 'type', q: 'Type the command that lists the jobs this terminal has running in the background.', answers: ['jobs', 'jobs -l'],
            why: '`jobs` shows only what this terminal started. `ps aux` shows every process on the machine, whoever started it.' },
          { t: 'choice', q: 'A program is running in front of you and won’t stop. Which key press asks it to?',
            opts: ['Ctrl+C', 'Ctrl+Z', 'Ctrl+D', 'Ctrl+L'], a: 0,
            why: 'Ctrl+C sends INT, for interrupt, to the program in front. Ctrl+Z pauses it without stopping it, and `bg` then lets it carry on in the background. Ctrl+D says “no more input”, and Ctrl+L clears the screen.' },
          { t: 'code', q: 'Two things to do. A script called spin.sh has gone wrong and is using nearly all the processor: find its process ID and stop it. And start `sleep 500` running in the background.', starter: ``,
            setup: `sim proc 2210 sam 97.3 /bin/bash /home/sam/projects/spin.sh`,
            nudge: 'The process ID is the second column of `ps aux`. A command ending in `&` runs in the background.',
            hint: '`ps aux` shows every process with its ID in the second column. Stop the one running spin.sh with `kill` and that number. Then `sleep 500 &`.',
            sol: `ps aux\nkill 2210\nsleep 500 &` }
        ]
      },
      {
        id: 'lx12l2', title: 'A service of your own', blurb: 'Hand a program to systemd',
        steps: [
          { t: 'learn', h: 'What a unit file says',
            md: 'In Level 2 you started and stopped services that came with the system. A service is any program that systemd looks after: it can start it at boot and restart it if it dies, and it keeps what it prints. To hand it a program of yours, describe the program in a unit file, kept in /etc/systemd/system.\n\nThis one runs a small web server that comes with Python, serving the folder named as its working directory.',
            setup: L3_UNIT, code: `cat /etc/systemd/system/site.service` },
          { t: 'choice', q: 'In a unit file, what does the `ExecStart=` line give?',
            opts: ['The command that starts the program, with its full path', 'The time of day to start it each morning', 'The user who’s allowed to start it', 'The folder its logs are kept in'], a: 0,
            why: 'It’s the one line a service can’t do without. systemd doesn’t use your `PATH`: it looks for a bare name only in the system’s own folders, so the habit is to give the program in full, such as /usr/bin/python3.' },
          { t: 'learn', h: 'From file to running service',
            md: 'systemd reads unit files only when told to, so after writing or changing one, run `systemctl daemon-reload`. Then the service can be started like any other.\n\nThe file belongs to root, and a plain `>` wouldn’t be allowed to write it, because redirection is done by your own shell. `sudo tee` does the writing as root.',
            code: `sudo tee /etc/systemd/system/site.service > /dev/null << 'EOF'\n[Unit]\nDescription=Sam’s site\n\n[Service]\nExecStart=/usr/bin/python3 -m http.server 8080\nWorkingDirectory=/home/sam/projects/site\nEOF\nsudo systemctl daemon-reload\nsudo systemctl start site\nsystemctl status site\ncurl -s localhost:8080` },
          { t: 'order', q: 'A unit file called site.service is ready in your home folder. Put these in order, to turn it into a service that’s running.',
            setup: L3_UNIT.replace('/etc/systemd/system/site.service', 'site.service'),
            lines: ['sudo cp site.service /etc/systemd/system/', 'sudo systemctl daemon-reload', 'sudo systemctl enable --now site', 'systemctl status site'],
            why: 'The file has to exist before systemd can read it, and systemd has to read it before it can start anything. Checking the status comes last: never assume a service started.' },
          { t: 'learn', h: 'At boot, and back after a crash',
            md: 'Two more lines make a service dependable.\n\n`Restart=always`, in the `[Service]` part, tells systemd to start the program again whenever it stops.\n\nAn `[Install]` part with `WantedBy=multi-user.target` says when to start it at boot, and that’s what `systemctl enable` needs. Here the program is killed, and systemd has it back before the next command runs. `journalctl -u` shows what happened.',
            setup: L3_UNIT + `\nsystemctl daemon-reload`, code: `sudo systemctl enable --now site\nps aux | grep http.server\nsudo kill 3434\nsystemctl is-active site\njournalctl -u site` },
          { t: 'spot', q: 'This service won’t start. Which line is the cause?',
            code: `[Unit]\nDescription=Nightly report\n[Service]\nExecStart=report.sh\nRestart=always\n[Install]\nWantedBy=multi-user.target`, a: 4,
            why: 'systemd looks for a bare name only in the system’s own folders, such as /usr/bin, and never in yours. Give the script in full: /home/sam/report.sh. `journalctl -u` on the service would say “Failed to locate executable report.sh”.' },
          { t: 'choice', q: 'A service was started with `systemctl start`, and it works. After the machine restarts, it isn’t running. What was missed?',
            opts: ['`systemctl enable`, which is what makes it start at boot', '`systemctl daemon-reload`, to read the file again', 'A `Restart=always` line in the unit file', '`chmod +x` on the unit file, to run it'], a: 0,
            why: '`start` is for now and `enable` is for every boot. `enable --now` does both. `Restart=always` covers crashes while the machine is up, which is a different thing.' },
          { t: 'code', q: 'Write a service called notes that shares your documents folder over the network: python3’s http.server on port 9000, working in /home/sam/documents. It must come back by itself if it dies, and start at boot. Then get systemd to read it, and enable and start it.',
            starter: `sudo tee /etc/systemd/system/notes.service > /dev/null << 'EOF'\n[Unit]\nDescription=My documents, shared\n\n[Service]\n\n[Install]\n\nEOF\n`,
            hideGoal: true, verify: 'systemctl is-active notes; systemctl is-enabled notes; curl -s localhost:9000 | head -1; ss -tln | grep -c ":9000"; sudo kill 3166; systemctl is-active notes',
            nudge: 'The `[Service]` part needs three lines: what to run, where, and what to do when it stops. `enable` needs something in the `[Install]` part.',
            hint: 'Under `[Service]`: `ExecStart=/usr/bin/python3 -m http.server 9000`, `WorkingDirectory=/home/sam/documents` and `Restart=always`. Under `[Install]`: `WantedBy=multi-user.target`. After the `EOF` line: `sudo systemctl daemon-reload`, then `sudo systemctl enable --now notes`.',
            sol: `sudo tee /etc/systemd/system/notes.service > /dev/null << 'EOF'\n[Unit]\nDescription=My documents, shared\n\n[Service]\nExecStart=/usr/bin/python3 -m http.server 9000\nWorkingDirectory=/home/sam/documents\nRestart=always\n\n[Install]\nWantedBy=multi-user.target\nEOF\nsudo systemctl daemon-reload\nsudo systemctl enable --now notes` }
        ]
      },
      {
        id: 'lx12l3', title: 'Build: a tool of your own', blurb: 'Three stages: commands, care, and a schedule', build: true,
        steps: [
          { t: 'learn', h: 'Everything in this level, in one tool',
            md: 'This build makes a command called `logtool` that answers questions about a log file. It uses functions and `case`, lives on your `PATH`, fails safely, and ends up writing a report every morning without being asked.\n\nThe log it reads has the date, the time, a level and a message on each line. It’s built in three stages, and your work carries over from each stage to the next.',
            code: `cat /var/log/app.log\nawk '{print $3}' /var/log/app.log | sort | uniq -c` },
          { t: 'code', q: 'Stage 1. Write `~/bin/logtool`, with a function for each of its two commands. `logtool errors FILE` prints how many lines of FILE contain ERROR, as a number on its own. `logtool summary FILE` prints each level with how many lines have it, as in the example above. Anything else prints `Usage: logtool errors|summary FILE` and finishes with exit code 1. Make it runnable, put `~/bin` on your PATH, and run `logtool errors /var/log/app.log`.', starter: ``,
            hideGoal: true, verify: 'cd /tmp; logtool errors /var/log/app.log; logtool summary /var/log/app.log; logtool dance; echo "code $?"',
            must: [[/\w+\s*\(\)\s*\{/, 'Give each command a function of its own, such as `errors() { … }`.'], [/\bcase\b[\s\S]*\besac\b/, 'Use `case` on `$1` to choose between the commands.']],
            nudge: 'Write the two functions first, each working on `$1`. Then a `case` on the script’s first argument calls the right one with the file name.',
            hint: 'Two functions: `errors() { grep -c ERROR "$1"; }` and `summary() { awk \'{print $3}\' "$1" | sort | uniq -c; }`. Then `case "$1" in`, with `errors) errors "$2" ;;`, `summary) summary "$2" ;;` and a `*)` choice that prints the usage line and runs `exit 1`.',
            sol: L3_T1 },
          { t: 'code', carry: true, q: 'Stage 2. Make it careful. Start with the safety line. When no file is given, use /var/log/app.log. When the file doesn’t exist, print `logtool: no such file: NAME` and finish with exit code 2. Then run `logtool summary` with no file.',
            starter: L3_T1 + `\n`, hideGoal: true,
            verify: 'cd /tmp; logtool errors; logtool summary /var/log/app.log | wc -l; logtool errors /nowhere.log; echo "code $?"; logtool; echo "code $?"',
            must: [[/set\s+-e/, 'Begin the script with `set -euo pipefail`.']],
            nudge: 'Give both arguments a fallback at the top and use those names from then on. The check that the file exists comes before the `case`.',
            hint: 'With `set -u` on, a bare `$1` is an error when nothing was given, so write `cmd=${1:-}` and `file=${2:-/var/log/app.log}`, and use `$cmd` and `$file` from then on. Before the `case`, an `if [ ! -f "$file" ]` prints the message and runs `exit 2`.',
            sol: L3_T2 },
          { t: 'code', carry: true, q: 'Stage 3. Put it to work. Add a command, `report`, that saves the summary in a file named after today’s date, in a folder called reports in your home folder: `~/reports/DATE.txt`, where DATE comes from `date +%F`. It makes the folder if there isn’t one. The usage line becomes `Usage: logtool errors|summary|report FILE`. Run `logtool report`, and then load a crontab that runs `/home/sam/bin/logtool report` at 07:00 every day.',
            starter: L3_T2 + `\n`, hideGoal: true,
            verify: 'cat ~/reports/2026-12-06.txt; rm -r ~/reports; cd /tmp; logtool report; ls ~/reports; logtool x; crontab -l',
            nudge: 'The new choice can call the function you already have and send what it prints into the dated file. The schedule is a cron line, loaded with `crontab`.',
            hint: 'A new choice in the `case`: `report)`, then `mkdir -p ~/reports`, then `summary "$file" > ~/reports/$(date +%F).txt`, then `;;`. Below the script: `echo "0 7 * * * /home/sam/bin/logtool report" > jobs.txt` and `crontab jobs.txt`. cron needs the full path, because it doesn’t read your `.bashrc`.',
            sol: L3_T3,
            why: 'That completes Level 3. Functions, a command of your own on the `PATH`, a script that refuses to carry on after a failure, and a schedule. From here, the tools you write are the same kind as the ones you’ve been using.' }
        ]
      }
    ]
  }
);
