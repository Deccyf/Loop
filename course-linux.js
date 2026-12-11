/* Linux, Level 1. Commands really run, on a practice Linux machine built into the app (sim-sh.js).
   A step's `setup` is run silently first. Tasks are judged on where the machine ends up, or on what was shown: see NOTES.md. */
var LX_ORDERS = `printf 'tea\\ncoffee\\ntea\\njuice\\ncoffee\\ntea\\n' > orders.txt`;
var LX_INBOX = `mkdir inbox\necho "Invoice 104: 80 pounds" > inbox/invoice-104.txt\necho "Invoice 105: 120 pounds" > inbox/invoice-105.txt\necho "(a holiday photo)" > inbox/beach.jpg\necho "(a holiday photo)" > inbox/hills.jpg\necho "an old draft" > inbox/draft.tmp\ncd inbox`;
var LX_SERVER = `printf '09:00 INFO started\\n09:04 ERROR disk full\\n09:10 INFO backup ok\\n09:12 ERROR login failed\\n09:20 WARN slow reply\\n09:31 ERROR disk full\\n09:40 INFO backup ok\\n09:52 ERROR disk full\\n' > server.log`;
var COURSE_LINUX = {
  id: 'linux', lang: 'sh', name: 'Linux', file: 'linux.sh', main: 'terminal',
  says: 'The command line that runs the internet',
  units: [
    /* ───────────────────────── Unit 1 ───────────────────────── */
    {
      id: 'lx1', title: 'Finding your way',
      lessons: [
        {
          id: 'lx1l1', title: 'The terminal', blurb: 'Type a command, read the reply',
          steps: [
            { t: 'learn', h: 'Talking to a computer in words',
              md: 'Linux runs most of the world’s web servers, every Android phone, and a great many routers, TVs and cars. On a server there are no windows or icons. You type a command, press Enter, and read the reply. The program that listens is called the shell, and the window it lives in is the terminal.\n\nThis is a practice machine built into the app. Nothing you type here can harm your phone.\n\n`whoami` prints your user name. `pwd` prints the folder you’re in.',
              code: `whoami\npwd` },
            { t: 'choice', q: 'What does `pwd` print?',
              opts: ['The folder you’re in right now', 'Your password', 'The files in this folder', 'Your user name'], a: 0,
              why: 'It stands for print working directory. Directory is the older word for folder.' },
            { t: 'learn', h: 'Looking around',
              md: '`ls` lists what’s in the folder you’re in.\n\nThis practice terminal marks folders with a slash at the end. A real one usually shows them in a different colour.',
              code: `ls` },
            { t: 'type', q: 'Type the command that lists what’s in the current folder.', answers: ['ls', 'ls .'],
              why: '`ls` is short for list. Commands are short because people type them all day.' },
            { t: 'learn', h: 'Options change what a command does', fig: 'ls-l',
              md: 'Most commands take options, written after the command with a dash. `ls -l` gives the long listing: one line for each item, with who owns it, how big it is and when it last changed.\n\n`ls -a` shows all files, including hidden ones. A file is hidden when its name starts with a dot.',
              code: `ls -l\nls -a` },
            { t: 'choice', q: 'What makes a file hidden on Linux?',
              opts: ['Its name starts with a dot', 'It’s kept in a locked folder', 'Its owner has taken away its permissions', 'It’s smaller than one line'], a: 0,
              why: 'Hidden files mostly hold settings, such as `.bashrc`. `ls -a` shows them.' },
            { t: 'code', q: 'Print your user name. Then list everything in the folder, hidden files included.', starter: ``,
              must: [[/\bwhoami\b/, 'Start with `whoami`, which prints your user name.']],
              hint: 'Two commands, one on each line: `whoami`, then `ls -a`.',
              sol: `whoami\nls -a` }
          ]
        },
        {
          id: 'lx1l2', title: 'Moving around', blurb: 'Folders inside folders',
          steps: [
            { t: 'learn', h: 'One big tree', fig: 'fs-tree',
              md: 'Every file on a Linux machine lives somewhere in one tree of folders. `cd` moves you into a folder, and the prompt changes to show where you are.',
              code: `cd documents\npwd\nls` },
            { t: 'learn', h: 'Up, and home',
              md: 'Two dots mean the folder above this one. A tilde, `~`, means your home folder, which is where you start. `cd` on its own also takes you home.',
              code: `cd documents\ncd ..\npwd\ncd /var/log\npwd\ncd ~\npwd` },
            { t: 'choice', q: 'You’re in `/home/sam/documents`. Where does `cd ..` take you?',
              opts: ['/home/sam', '/home/sam/documents/..', '/', '/home'], a: 0, mono: true,
              why: 'Two dots always mean one level up from where you are.' },
            { t: 'blank', q: 'Go straight back to your home folder', code: `cd ___`, gaps: ['~'],
              opts: ['~', '..', '/', '.'],
              why: 'The tilde is shorthand for your home folder, wherever you happen to be.' },
            { t: 'learn', h: 'Two ways to say where',
              md: 'A path that starts with a slash is absolute: it starts from the top of the tree, so it works from anywhere. A path with no slash at the front is relative: it starts from where you are now.\n\nHere the second `ls` fails, because there’s no documents folder inside /tmp.',
              code: `cd /tmp\nls /home/sam/documents\nls documents` },
            { t: 'choice', q: 'Which of these is an absolute path?',
              opts: ['/var/log/syslog', 'documents/report.txt', '../notes.txt', 'notes.txt'], a: 0, mono: true,
              why: 'It starts with a slash, so it means the same thing wherever you are.' },
            { t: 'code', q: 'Go into the site folder, which is inside projects, and list what’s there.', starter: ``, where: true, show: true,
              hint: '`cd projects/site` gets you there in one step. Then `ls`.',
              sol: `cd projects/site\nls` }
          ]
        },
        {
          id: 'lx1l3', title: 'Reading files', blurb: 'All of a file, or just the ends',
          steps: [
            { t: 'learn', h: 'Print a whole file',
              md: '`cat` prints a file to the screen. It’s the quickest way to read something short.',
              code: `cat notes.txt` },
            { t: 'learn', h: 'Just the start, or just the end',
              md: 'Log files can run to millions of lines. `head` shows the first few lines and `tail` shows the last few. The option `-n` says how many.\n\nThe newest entries in a log are at the bottom, so `tail` is the one you’ll use most.',
              code: `head -n 3 /var/log/app.log\ntail -n 2 /var/log/app.log` },
            { t: 'choice', q: 'A program crashed a minute ago. Which command shows the newest lines of its log?',
              opts: ['tail', 'head', 'cat -n', 'man'], a: 0, mono: true,
              why: 'New lines are added at the bottom of a log, which is the end `tail` shows.' },
            { t: 'blank', q: 'Show the first five lines', code: `head ___ 5 report.txt`, gaps: ['-n'],
              opts: ['-n', '-l', '-5n', '-a'],
              why: '`-n` is followed by the number of lines you want.' },
            { t: 'learn', h: 'The manual is built in',
              md: 'Nobody remembers every option. `man` and a command’s name shows its manual page. On a real machine the pages are long, and you press q to leave. Here they’re a short summary.\n\n`cat -n` numbers the lines, which helps when you’re telling someone where to look.',
              code: `cat -n todo.txt\nman tail` },
            { t: 'type', q: 'Type the command that shows the manual page for grep.', answers: ['man grep'],
              why: 'When you meet a new command, its manual page is the first place to look.' },
            { t: 'code', q: 'Show the last 3 lines of the log at `/var/log/app.log`.', starter: ``,
              alt: `echo "2026-12-06 10:25:00 INFO  one more line" >> /var/log/app.log`,
              hint: '`tail -n 3` and then the path to the file.',
              sol: `tail -n 3 /var/log/app.log` }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 2 ───────────────────────── */
    {
      id: 'lx2', title: 'Working with files',
      lessons: [
        {
          id: 'lx2l1', title: 'Making files and folders', blurb: 'Create things from the keyboard',
          steps: [
            { t: 'learn', h: 'New folders, new files',
              md: '`mkdir` makes a folder. `touch` makes an empty file.',
              code: `mkdir recipes\ntouch recipes/soup.txt\nls recipes` },
            { t: 'learn', h: 'Putting words in a file',
              md: '`echo` prints whatever you give it. A `>` after a command sends its output into a file, in place of the screen.\n\nA single `>` replaces whatever the file held. A double `>>` adds to the end.',
              code: `echo "Tomato soup" > menu.txt\necho "Leek soup" >> menu.txt\ncat menu.txt\necho "Closed today" > menu.txt\ncat menu.txt` },
            { t: 'choice', q: 'The file menu.txt already has ten lines in it. What does this command leave in the file?', code: `echo "hi" > menu.txt`,
              opts: ['Just the one line, hi', 'Eleven lines, with hi at the end', 'Eleven lines, with hi at the start', 'The same ten lines, unchanged'], a: 0,
              why: 'A single `>` empties the file first. It’s the easiest way to lose work at a terminal, so pause before you use it.' },
            { t: 'blank', q: 'Add a line to the end, keeping what’s there', code: `echo "eggs" ___ shopping.txt`, gaps: ['>>'],
              opts: ['>>', '>', '|', '<'],
              why: 'Two arrows append. One arrow overwrites.' },
            { t: 'learn', h: 'Several folders at once',
              md: '`mkdir` normally refuses to make a folder inside one that doesn’t exist yet. The option `-p` makes every folder along the way.\n\n`ls -R` lists a folder and everything inside it.',
              code: `mkdir -p work/2026/reports\nls -R work` },
            { t: 'code', q: 'Make a folder called trips. Inside it, make a file called paris.txt that holds the line Book the train.', starter: ``,
              hint: '`mkdir trips`, then `echo "Book the train" > trips/paris.txt`.',
              sol: `mkdir trips\necho "Book the train" > trips/paris.txt` },
            { t: 'code', q: 'The file trips/paris.txt already has one line. Add a second line, Pack an umbrella, without losing the first.', starter: ``,
              setup: `mkdir trips\necho "Book the train" > trips/paris.txt`,
              hint: 'Use two arrows, so that the line is added to the end: `echo "Pack an umbrella" >> trips/paris.txt`.',
              sol: `echo "Pack an umbrella" >> trips/paris.txt` }
          ]
        },
        {
          id: 'lx2l2', title: 'Copy, move, remove', blurb: 'And why rm needs care',
          steps: [
            { t: 'learn', h: 'Copying and renaming',
              md: '`cp` copies: first the file, then the name of the copy. `mv` moves, and moving a file to a new name in the same folder is how you rename it.',
              code: `cp notes.txt notes-backup.txt\nmv todo.txt tasks.txt\nls` },
            { t: 'learn', h: 'Many files at once',
              md: 'Give `cp` or `mv` a folder as the last word, and the files go into it.\n\nA star stands for any run of characters, so `*.txt` means every file whose name ends in .txt. The shell swaps the pattern for the matching names before the command even starts.',
              code: `ls *.txt\ncp *.txt documents/\nls documents` },
            { t: 'choice', q: 'What does `mv old.txt new.txt` do?',
              opts: ['Renames old.txt to new.txt', 'Copies old.txt, keeping both', 'Deletes both files', 'Swaps their contents'], a: 0,
              why: '`mv` is how a file is renamed: moving it to a new name in the same folder does the job.' },
            { t: 'learn', h: 'Removing, with no way back',
              md: '`rm` removes a file. There’s no recycle bin: once it’s gone, it’s gone.\n\n`rm` refuses to remove a folder unless you add `-r`, which removes the folder and everything inside it. Read an `rm -r` line twice before you press Enter.',
              code: `rm todo.txt\nrm pictures\nrm -r pictures\nls` },
            { t: 'choice', q: 'Why does `rm -r` deserve a second look before you run it?',
              opts: ['It removes a folder and everything in it, with no undo', 'It can take hours to finish on a big folder', 'It asks you to confirm every single file', 'It fills the recycle bin, which then needs emptying'], a: 0,
              why: 'A stray space or star in an `rm -r` command has wiped out many a project. Check with `ls` first.' },
            { t: 'order', q: 'Put the commands in order to back up notes.txt into a new folder called backup, then check it’s there.',
              lines: ['mkdir backup', 'cp notes.txt backup/', 'ls backup'],
              why: 'The folder has to exist before anything can be copied into it.' },
            { t: 'code', q: 'The pictures folder would be better called photos, so rename it. Then delete the empty music folder.', starter: ``,
              hint: '`mv pictures photos` renames the folder. `rmdir music` removes an empty folder.',
              sol: `mv pictures photos\nrmdir music` }
          ]
        },
        {
          id: 'lx2l3', title: 'Build: tidy an inbox', blurb: 'Three stages, one orderly folder', build: true,
          steps: [
            { t: 'learn', h: 'A folder full of everything',
              md: 'Sorting files into folders is everyday terminal work, and it’s far quicker with patterns than by dragging files one at a time.\n\nYou start inside a folder called inbox that holds invoices, photos and an old draft. It’s built in three stages, and your commands carry over from each stage to the next.',
              setup: LX_INBOX, code: `pwd\nls` },
            { t: 'code', q: 'Stage 1. You’re inside inbox. Make two folders in it: invoices and photos.', starter: ``, setup: LX_INBOX,
              hint: '`mkdir` can take both names at once: `mkdir invoices photos`.',
              sol: `mkdir invoices photos` },
            { t: 'code', carry: true, q: 'Stage 2. Move both invoices into invoices, and both photos into photos. A star saves typing.', setup: LX_INBOX,
              starter: `mkdir invoices photos\n`,
              hint: '`mv invoice-*.txt invoices/` moves every invoice. `mv *.jpg photos/` moves every photo.',
              sol: `mkdir invoices photos\nmv invoice-*.txt invoices/\nmv *.jpg photos/` },
            { t: 'code', carry: true, q: 'Stage 3. Delete the leftover draft. Then list everything with `ls -R` to check your work.', setup: LX_INBOX, show: true,
              starter: `mkdir invoices photos\nmv invoice-*.txt invoices/\nmv *.jpg photos/\n`,
              hint: '`rm draft.tmp`, then `ls -R`.',
              sol: `mkdir invoices photos\nmv invoice-*.txt invoices/\nmv *.jpg photos/\nrm draft.tmp\nls -R`,
              why: 'Five short commands, and they’d work just as well on five thousand files. That’s the point of the command line.' }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 3 ───────────────────────── */
    {
      id: 'lx3', title: 'Text and pipes',
      lessons: [
        {
          id: 'lx3l1', title: 'Searching with grep', blurb: 'Find the lines that matter',
          steps: [
            { t: 'learn', h: 'Lines that contain a word',
              md: '`grep` prints only the lines of a file that contain what you’re looking for. It’s how you find the three lines that matter in a log of thirty thousand.',
              code: `grep ERROR /var/log/app.log` },
            { t: 'learn', h: 'Four options worth knowing',
              md: '`-i` ignores capitals. `-c` counts the matching lines. `-n` shows line numbers. `-v` turns the search round, and shows the lines that don’t match.',
              code: `grep -i warn /var/log/app.log\ngrep -c INFO /var/log/app.log\ngrep -v INFO /var/log/app.log` },
            { t: 'choice', q: 'What does `grep -v INFO app.log` show?',
              opts: ['Every line that doesn’t contain INFO', 'Every line that contains INFO', 'The version of grep', 'How many lines contain INFO'], a: 0,
              why: 'The v is for invert. It’s handy for hiding the routine lines so the unusual ones stand out.' },
            { t: 'blank', q: 'Find error, Error and ERROR alike', code: `grep ___ error app.log`, gaps: ['-i'],
              opts: ['-i', '-v', '-c', '-n'],
              why: '`-i` makes the search ignore the difference between capitals and small letters.' },
            { t: 'learn', h: 'Search a whole folder',
              md: 'With `-r`, grep searches every file in a folder, and every folder inside it. Each match is shown with the name of the file it came from.',
              code: `grep -r Sales documents` },
            { t: 'type', q: 'Type the option that makes grep count the matching lines.', answers: ['-c', 'grep -c'],
              why: '`grep -c` prints a number in place of the lines themselves.' },
            { t: 'code', q: 'Count how many lines of `/var/log/app.log` mention WARN.', starter: ``,
              alt: `echo "2026-12-06 10:40:00 WARN  disk space at 90%" >> /var/log/app.log`,
              must: [[/\bgrep\b/, 'Let `grep` find the lines.']],
              hint: '`grep -c WARN` and then the path to the file.',
              sol: `grep -c WARN /var/log/app.log` }
          ]
        },
        {
          id: 'lx3l2', title: 'Pipes', blurb: 'Small commands, joined together',
          steps: [
            { t: 'learn', h: 'Hand the output on', fig: 'pipe',
              md: 'The upright bar is called a pipe. It takes what one command prints and hands it to the next command as its input. Linux commands are small and do one job each. Pipes are how you build big jobs out of them.\n\n`wc -l` counts lines, so this counts the errors.',
              code: `cat /var/log/app.log | grep ERROR | wc -l` },
            { t: 'learn', h: 'Sort, then count',
              md: '`sort` puts lines in order. `uniq` collapses repeated lines that sit next to each other, and `uniq -c` counts them as it goes.\n\nHere a café’s orders become a tally.',
              setup: LX_ORDERS, code: `cat orders.txt\nsort orders.txt | uniq -c` },
            { t: 'choice', q: 'Why does the list go through `sort` before `uniq`?',
              opts: ['`uniq` only merges repeats that are next to each other', '`uniq` can’t read a file until it’s been sorted', '`sort` removes the repeats, and `uniq` counts the rest', 'It makes no difference: sorting is only for neatness'], a: 0,
              why: 'Sorting brings the same lines together, so that `uniq` can see them as repeats.' },
            { t: 'order', inline: true, setup: LX_ORDERS, q: 'Build a pipeline that tallies the orders, with the most popular drink first.',
              lines: ['sort orders.txt ', '| uniq -c ', '| sort -rn'],
              why: 'Sort, count, then sort the counts. `-n` sorts as numbers, and `-r` reverses, so the biggest comes first.' },
            { t: 'learn', h: 'Pick out a column',
              md: '`cut` takes one column out of each line. `-d` says what separates the columns, and `-f` says which one you want.\n\nThe second line sorts the budget by its second column, biggest first, and keeps the top two.',
              code: `cut -d, -f1 documents/budget.csv\nsort -t, -k2 -rn documents/budget.csv | head -n 2` },
            { t: 'choice', q: 'What does `ls | wc -l` print?',
              opts: ['How many things are in the folder', 'How many lines each file has', 'The size of the folder in bytes', 'The names, shortest first'], a: 0,
              why: '`ls` prints one name on each line when its output goes into a pipe, and `wc -l` counts the lines.' },
            { t: 'code', q: 'Using orders.txt, show each drink once, with how many times it was ordered.', starter: ``, setup: LX_ORDERS,
              alt: `echo "juice" >> orders.txt`,
              must: [[/\buniq\b/, 'Use `uniq -c` to do the counting.']],
              hint: '`sort orders.txt | uniq -c`.',
              sol: `sort orders.txt | uniq -c` }
          ]
        },
        {
          id: 'lx3l3', title: 'Saving output', blurb: 'Send results to a file',
          steps: [
            { t: 'learn', h: 'From the screen to a file',
              md: 'You’ve used `>` with `echo`. It works after any command, and after a whole pipeline too.',
              code: `grep ERROR /var/log/app.log > errors.txt\ncat errors.txt` },
            { t: 'choice', q: 'The command `ls > files.txt` shows nothing on the screen. Why?',
              opts: ['The output went into the file', 'The folder is empty', 'The command failed', 'The screen is full'], a: 0,
              why: 'Each line of output goes to one place. Redirect it, and the screen stays quiet.' },
            { t: 'learn', h: 'Error messages travel separately',
              md: 'A command has two outputs: its results, and its error messages. `>` only catches the results, which is why the error here still reaches the screen.\n\n`2>` catches the errors. Sending them to the special file `/dev/null` throws them away.',
              code: `ls nowhere > out.txt\nls nowhere 2> problems.txt\ncat problems.txt\nls nowhere 2> /dev/null` },
            { t: 'blank', q: 'Throw the error messages away', code: `ls nowhere 2> ___`, gaps: ['/dev/null'],
              opts: ['/dev/null', '/tmp', 'null', '~'],
              why: 'Anything written to `/dev/null` vanishes. It’s the machine’s bin for unwanted output.' },
            { t: 'spot', q: 'This should add today’s errors to the end of a report that already exists. Tap the line that would wipe the report instead.',
              code: `cd documents\ngrep ERROR /var/log/app.log > report.txt\ntail -n 2 report.txt`, a: 2,
              why: 'One arrow replaces the file. It needs two, `>>`, to add to the end.' },
            { t: 'code', q: 'Save every line of `/var/log/app.log` that mentions INFO into a file called info.txt. Then count the lines in info.txt.', starter: ``,
              must: [[/\bwc\b/, 'Finish by counting the lines with `wc -l info.txt`.']],
              hint: '`grep INFO /var/log/app.log > info.txt`, then `wc -l info.txt`.',
              sol: `grep INFO /var/log/app.log > info.txt\nwc -l info.txt` }
          ]
        }
      ]
    },

    /* ───────────────────────── Unit 4 ───────────────────────── */
    {
      id: 'lx4', title: 'Running the system',
      lessons: [
        {
          id: 'lx4l1', title: 'Permissions', blurb: 'Who may read, write and run',
          steps: [
            { t: 'learn', h: 'Every file has an owner and rules', fig: 'perm-bits',
              md: 'Linux was built for many people sharing one machine, so every file records who owns it and what each kind of user may do with it. The long listing shows the rules as ten characters.',
              code: `ls -l notes.txt projects/hello.sh` },
            { t: 'choice', q: 'A file shows `-rw-r-----`. Who can read it?',
              opts: ['The owner and the group, but nobody else', 'Everyone who uses the machine', 'Only the owner, and nobody else', 'Nobody, until it’s changed'], a: 0,
              why: 'The owner has `rw-`, the group has `r--`, and everyone else has `---`, which is nothing at all.' },
            { t: 'learn', h: 'Permission denied, and sudo',
              md: 'The file that holds everyone’s scrambled passwords can only be read by the administrator, a user called root.\n\n`sudo` runs one command as root. A real machine asks for your password first. Use it only when a command really needs it, because root is allowed to break anything.',
              code: `cat /etc/shadow\nsudo cat /etc/shadow` },
            { t: 'learn', h: 'Changing the rules',
              md: '`chmod` changes permissions. `chmod +x` adds permission to run a file, which a script needs before it will start.\n\nPermissions are often written as three digits: 4 for read, 2 for write and 1 for run, added up for the owner, the group and everyone else. So 644 means the owner reads and writes, and the rest only read. 600 keeps a file private.',
              code: `./projects/hello.sh\nchmod +x projects/hello.sh\n./projects/hello.sh\nchmod 600 notes.txt\nls -l notes.txt` },
            { t: 'blank', q: 'Let only the owner read and write this file', code: `chmod ___ diary.txt`, gaps: ['600'],
              opts: ['600', '644', '755', '777'],
              why: '6 is read plus write for the owner. The two zeros give the group and everyone else nothing.' },
            { t: 'choice', q: 'Why is `chmod 777` a bad habit?',
              opts: ['It lets every user on the machine change and run the file', 'It locks the owner out of their own file', 'It makes the file read-only for everyone', 'It hands the file over to root'], a: 0,
              why: 'It makes a permission error go away by removing the protection altogether. Give the least access that works.' },
            { t: 'code', q: 'Make private.txt readable and writable by you alone. Then check with `ls -l`.', starter: ``,
              setup: `echo "my savings plan" > private.txt`,
              must: [[/\bls\s+-\w*l/, 'Finish by checking the result with `ls -l private.txt`.']],
              hint: '`chmod 600 private.txt`, then `ls -l private.txt`.',
              sol: `chmod 600 private.txt\nls -l private.txt` }
          ]
        },
        {
          id: 'lx4l2', title: 'Programs and packages', blurb: 'See what’s running, and install more',
          steps: [
            { t: 'learn', h: 'What’s running?',
              md: 'A running program is called a process, and each one has a number, its process ID or PID. `ps` lists yours. `ps aux` lists every process on the machine, with how much of the processor each is using. A real one has a few more columns, such as when each started.\n\nSomething here is using far too much.',
              setup: `sim proc 2314 sam 97.5 backup.sh`, code: `ps\nps aux` },
            { t: 'learn', h: 'Stopping a process',
              md: '`kill` and a PID asks that process to stop. If a program is too stuck to listen, `kill -9` stops it by force.',
              setup: `sim proc 2314 sam 97.5 backup.sh`, code: `kill 2314\nps` },
            { t: 'choice', q: 'What is a PID?',
              opts: ['The number that identifies one running program', 'The number of a user’s account', 'How much memory a program is using', 'The version number of a package'], a: 0,
              why: 'Two copies of the same program have different PIDs, so you can stop one and leave the other.' },
            { t: 'learn', h: 'Installing software',
              md: 'Linux installs software from a trusted collection called a repository, using a package manager. On Ubuntu and Debian that’s `apt`. Installing changes the whole system, so it needs `sudo`.\n\n`sudo apt update` refreshes the list of what’s available. `sudo apt upgrade` installs the newer versions. A real apt prints a good deal more as it works than the practice machine shows.',
              code: `tree projects\nsudo apt install tree\ntree projects` },
            { t: 'choice', q: 'What’s the difference between `apt update` and `apt upgrade`?',
              opts: ['`update` refreshes the list of versions, and `upgrade` installs them', 'They’re the same, with two names', '`update` installs, and `upgrade` removes old ones', '`upgrade` only works when you’re offline'], a: 0,
              why: 'Run update first, so that upgrade knows what’s new.' },
            { t: 'blank', q: 'Install a program', code: `___ apt install htop`, gaps: ['sudo'],
              opts: ['sudo', 'root', 'admin', 'please'],
              why: 'Without `sudo`, apt is refused permission to change the system.' },
            { t: 'code', q: 'A program called stuck.py is using nearly all the processor. Find its process ID, then stop it.', starter: ``,
              setup: `sim proc 3120 sam 99.0 stuck.py`,
              hint: '`ps` shows the PID in the first column. Then `kill` and that number.',
              sol: `ps\nkill 3120` }
          ]
        },
        {
          id: 'lx4l3', title: 'Build: a log report', blurb: 'Three stages, from raw log to summary', build: true,
          steps: [
            { t: 'learn', h: 'What went wrong overnight?',
              md: 'A server has written a log, and someone wants to know what went wrong and how often. Answering that from the command line is one of the most useful things this course teaches.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
              setup: LX_SERVER, code: `cat server.log` },
            { t: 'code', q: 'Stage 1. Save every ERROR line of server.log into a file called errors.txt.', starter: ``, setup: LX_SERVER,
              hint: '`grep ERROR server.log > errors.txt`.',
              sol: `grep ERROR server.log > errors.txt` },
            { t: 'code', carry: true, q: 'Stage 2. Make a summary in summary.txt: each different error message with how many times it happened, most common first. The message starts at the third word of each line.', setup: LX_SERVER,
              starter: `grep ERROR server.log > errors.txt\n`,
              alt: `echo "10:05 ERROR login failed" >> server.log\necho "10:09 ERROR login failed" >> server.log\necho "10:15 ERROR login failed" >> server.log`,
              hint: 'Cut out the message with `cut -d" " -f3- errors.txt`, then pipe it through `sort`, `uniq -c` and `sort -rn`, and send the result to summary.txt with `>`.',
              sol: `grep ERROR server.log > errors.txt\ncut -d" " -f3- errors.txt | sort | uniq -c | sort -rn > summary.txt` },
            { t: 'code', carry: true, q: 'Stage 3. Add the total number of error lines to the end of summary.txt, as a number on its own. Then show the file.', setup: LX_SERVER, show: true,
              starter: `grep ERROR server.log > errors.txt\ncut -d" " -f3- errors.txt | sort | uniq -c | sort -rn > summary.txt\n`,
              alt: `echo "10:05 ERROR login failed" >> server.log`,
              hint: '`cat errors.txt | wc -l` prints just the number. Add `>> summary.txt` to put it at the end of the file, then `cat summary.txt`.',
              sol: `grep ERROR server.log > errors.txt\ncut -d" " -f3- errors.txt | sort | uniq -c | sort -rn > summary.txt\ncat errors.txt | wc -l >> summary.txt\ncat summary.txt`,
              why: 'That completes Level 1. Searching, piping and saving are what people who run servers do every day, and you’ve just done all three.' }
          ]
        }
      ]
    }
  ]
};
