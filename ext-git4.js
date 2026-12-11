/* Git & GitHub, Level 4 (units 13 to 16): settings, your name on commits and aliases; history your way; releases with version
   numbers and annotated tags; keeping secrets out of a repository; and checks that run on GitHub when you push.
   The practice Git gained git config (and --global), authors on commits, aliases, log --format and --author, shortlog, annotated
   tags, tag -n, describe, pushing tags, git grep, git output into a file, files in folders, cat > file << EOF, and GitHub Actions:
   a push runs .github/workflows on the practice Linux machine, and gh run list and gh run view show how it went. */
var G4_URL = 'https://github.com/team/cafe';
var G4_HUB = '!hub ' + G4_URL + '\ngit config user.name "Grace Hopper"\ngit config user.email grace@example.com\necho "# Cafe" > README.md\necho "Tea 2" > menu.txt\necho "Coffee 3" >> menu.txt\necho "Juice 2" >> menu.txt\ngit add .\ngit commit -m "Add the menu"\ngit config user.name "Alan Turing"\ngit config user.email alan@example.com\necho "Mon-Fri 8-5" > hours.txt\ngit add hours.txt\ngit commit -m "Add opening hours"\ngit tag -a v1.0 -m "First release"\necho "Cake 3" >> menu.txt\ngit commit -am "Add cake"\ngit config user.name "Grace Hopper"\ngit config user.email grace@example.com\necho "Scone 2" >> menu.txt\ngit commit -am "Add scones"\ngit tag -a v1.1 -m "Cake and scones"\ngit config user.name "Ada Lovelace"\ngit config user.email ada@example.com\necho "Sat 9-1" >> hours.txt\ngit commit -am "Open on Saturdays"\ngit config user.name "Grace Hopper"\ngit config user.email grace@example.com\necho "Phone 01632 960123" >> README.md\ngit commit -am "Add the phone number"\n!end';
var G4_TEAM = G4_HUB + '\ngit clone ' + G4_URL + '\ncd cafe';
var G4_NAMED = G4_TEAM + '\ngit config user.name "Ada Lovelace"\ngit config user.email ada@example.com';
var G4_LIGHT = G4_TEAM + '\ngit tag -d v1.0\ngit tag -d v1.1\ngit tag v0.9 HEAD~4';
var G4_HELLO = 'echo "Hello" > hello.txt';

var G4_N1 = `git init\ngit config user.name "Sam Okafor"\ngit config user.email sam@example.com\necho "*.tmp" > .gitignore\necho "Ideas for the shop" > notes.txt\ngit add .\ngit commit -m "Start the notes"`;
var G4_N2 = G4_N1 + `\ngit config --global alias.st status\ngit config --global alias.lg "log --oneline"\necho "Buy milk" > todo.txt\ngit add todo.txt\ngit commit -m "Add a to-do list"\ngit lg`;
var G4_N3 = G4_N2 + `\ngit remote add origin https://github.com/you/notes\ngit push -u origin main\ngit log --format="%h %an %s"`;

var G4_R1 = `git switch -c release-1.1 v1.1\necho "Tea 2" > menu.txt\necho "Coffee 3" >> menu.txt\necho "Juice 3" >> menu.txt\necho "Cake 3" >> menu.txt\necho "Scone 2" >> menu.txt\ngit commit -am "Fix the price of juice"`;
var G4_R2 = G4_R1 + `\ngit tag -a v1.1.1 -m "Juice at the right price"\ngit push -u origin release-1.1\ngit push origin v1.1.1`;
var G4_R3 = G4_R2 + `\ngit switch main\ngit cherry-pick release-1.1\ngit push`;

var G4_SECRET = 'git init\necho "Weather widget" > app.txt\ngit add app.txt\ngit commit -m "Start the app"\necho "API_KEY=test-key-1234" > .env';
var G4_STAGED = G4_SECRET + '\ngit add .';
var G4_PASS = 'git init\necho "Notes app" > app.txt\ngit add app.txt\ngit commit -m "Start the app"\necho "theme=dark" > settings.txt\necho "password=hunter2" >> settings.txt\ngit add settings.txt\ngit commit -m "Add settings"';
var G4_WURL = 'https://github.com/you/widget';
var G4_LEAK = '!hub ' + G4_WURL + '\necho "Weather widget" > app.txt\ngit add app.txt\ngit commit -m "Start the app"\n!end\ngit clone ' + G4_WURL + '\ncd widget\necho "units=celsius" > config.txt\necho "token=live-9f8e7d" >> config.txt\necho "Shows the weather" > widget.txt\ngit add .\ngit commit -m "Add the weather widget"\necho "Shows the temperature too" >> widget.txt\ngit commit -am "Show the temperature"';
var G4_L1 = `git log -S "token=" --oneline`;
var G4_L2 = G4_L1 + `\ngit reset --soft origin/main\necho "units=celsius" > config.txt\necho "token=live-9f8e7d" > .env\necho ".env" > .gitignore\ngit add .\ngit commit -m "Add the weather widget"`;
var G4_L3 = G4_L2 + `\ngit push\ngit log origin/main -S "token=" --oneline`;

var G4_FLOW = `name: Checks\non: push\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v6\n      - name: README has a title\n        run: grep -q "^# " README.md`;
var G4_WF = 'mkdir -p .github/workflows\ncat > .github/workflows/check.yml << \'EOF\'\n' + G4_FLOW + '\nEOF';
var G4_PRICES = `name: Checks\non: push\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v6\n      - name: Every price is a number\n        run: |\n          echo "Lines that are not an item and a price:"\n          ! grep -vE "^[A-Za-z ]+ [0-9]+$" menu.txt`;
var G4_CI = G4_TEAM + '\nmkdir -p .github/workflows\ncat > .github/workflows/check.yml << \'EOF\'\n' + G4_PRICES + '\nEOF\ngit add .\ngit commit -m "Check the prices"\ngit push';
var G4_BROKEN = G4_CI + '\necho "Pie three" >> menu.txt\ngit commit -am "Add pie"';
var G4_GUARD1 = `name: Guard\non: push\njobs:\n  checks:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v6\n      - name: Every price is a number\n        run: '! grep -vE "^[A-Za-z ]+ [0-9]+$" menu.txt'`;
var G4_GUARD2 = G4_GUARD1 + `\n      - name: No secrets\n        run: '! grep -q "password=" *.txt'`;
var G4_GUARD3 = G4_GUARD2 + `\n      - name: Opening hours\n        run: bash test-hours.sh`;
var G4_C1 = `mkdir -p .github/workflows\ncat > .github/workflows/guard.yml << 'EOF'\n` + G4_GUARD1 + `\nEOF\ngit add .\ngit commit -m "Guard the menu"\ngit push`;
var G4_C2 = G4_C1 + `\ncat > .github/workflows/guard.yml << 'EOF'\n` + G4_GUARD2 + `\nEOF\ngit add .\ngit commit -m "Look for secrets too"\ngit push`;
var G4_C3 = G4_C2 + `\ncat > .github/workflows/guard.yml << 'EOF'\n` + G4_GUARD3 + `\nEOF\ngit add .\ngit commit -m "Check the opening hours"\ngit push\ngh run view`;
var G4_GUARD = G4_TEAM + '\ncat > test-hours.sh << \'EOF\'\nif [ "$(wc -l < hours.txt)" -lt 2 ]; then\n  echo "hours.txt should have a line for weekdays and one for Saturdays"\n  exit 1\nfi\necho "Opening hours look right"\nEOF\ngit add test-hours.sh\ngit commit -m "Add a test for the opening hours"';

COURSE_GIT.units.push(
  /* ───────────────────────── Unit 13 ───────────────────────── */
  {
    id: 'g13', title: 'Making Git yours',
    lessons: [
      {
        id: 'g13l1', title: 'Your name, and shortcuts', blurb: 'git config, your name on commits, and aliases',
        steps: [
          { t: 'learn', h: 'Your name on every commit',
            md: 'Every commit records who made it. Git takes the name and email from its settings, which `git config` sets. Until you set them, this practice terminal signs your commits as You.\n\nOn a real computer Git asks for them, and GitHub uses the email to link each commit to your account.',
            code: `git init\ngit config user.name "Ada Lovelace"\ngit config user.email ada@example.com\necho "Tea 2" > menu.txt\ngit add menu.txt\ngit commit -m "Add the menu"\ngit log` },
          { t: 'learn', h: 'This repository, or every one',
            md: 'With `--global`, a setting is for every repository on the computer. Without it, it’s for this repository alone, and it wins over the global one. That’s how a work project can use a work email, while everything else uses a personal one.\n\n`git config` and a name on its own shows what a setting is.',
            code: `git init\ngit config --global user.name "Ada Lovelace"\ngit config user.name "Ada (work)"\ngit config user.name\ngit config --global user.name` },
          { t: 'choice', q: 'You set `user.name` with `--global`, and a different name without it, inside one repository. Which name do that repository’s commits use?',
            opts: ['The one set without --global', 'The --global one', 'Whichever was set last', 'Neither: Git asks every time'], a: 0,
            why: 'The repository’s own settings win over the global ones. Every other repository still uses the global name.' },
          { t: 'learn', h: 'Shortcuts of your own',
            md: 'An alias is a short name for a longer command. `git config --global alias.st status` makes `git st` mean `git status`. An alias can include options too: `alias.last "log -1"` shows the latest commit.\n\n`git config --list` shows every setting at once.',
            code: `git init\ngit config --global alias.st status\ngit config --global alias.last "log -1"\necho "Tea 2" > menu.txt\ngit add menu.txt\ngit commit -m "Add the menu"\ngit st\ngit last\ngit config --list` },
          { t: 'blank', q: 'Make `git co` mean `git switch`', code: `git init\ngit config --global ___.co switch\ngit config --list`, gaps: ['alias'],
            opts: ['alias', 'short', 'command', 'user'],
            why: 'Every alias is a setting whose name starts with `alias.`, followed by the shortcut.' },
          { t: 'code', q: 'Start a repository here. For this repository only, set your name to Grace Hopper and your email to grace@example.com. Then commit hello.txt with the message “Say hello”.', setup: G4_HELLO, starter: ``,
            mustNot: [[/--global/, 'Set them for this repository only, without `--global`.']],
            nudge: '`git init` first, because the settings for one repository live inside it. Then two `git config` lines, and an ordinary add and commit.',
            hint: '`git init`, `git config user.name "Grace Hopper"`, `git config user.email grace@example.com`, `git add hello.txt` and `git commit -m "Say hello"`.',
            sol: `git init\ngit config user.name "Grace Hopper"\ngit config user.email grace@example.com\ngit add hello.txt\ngit commit -m "Say hello"` },
          { t: 'code', q: 'Make an alias, for every repository, called lg, that runs `log --oneline`. Then use it.', setup: G4_TEAM, starter: ``,
            must: [[/--global/, 'Make it for every repository, with `--global`.'], [/^\s*git\s+lg\s*$/m, 'Use the alias once you’ve made it: `git lg`.']],
            nudge: 'The setting is called `alias.lg`. Its value has a space in it, so it needs quotes.',
            hint: '`git config --global alias.lg "log --oneline"`, then `git lg`.',
            sol: `git config --global alias.lg "log --oneline"\ngit lg` },
          { t: 'fix', q: 'This should make `git br` list the branches, but Git refuses the setting. Fix it.', setup: G4_TEAM,
            starter: `git config --global br branch\ngit br`,
            nudge: 'Read the error: the setting’s name is missing its first part.',
            hint: 'An alias’s setting starts with `alias.`: `git config --global alias.br branch`.',
            sol: `git config --global alias.br branch\ngit br` }
        ]
      },
      {
        id: 'g13l2', title: 'History, your way', blurb: 'log --format, --author and shortlog',
        steps: [
          { t: 'learn', h: 'Your own layout',
            md: 'This project has commits from three people. `--format` lays out each commit the way you say. `%h` is the commit’s ID, `%an` the author’s name, `%s` the message, and anything else is printed as it stands.',
            setup: G4_TEAM, code: `git log --oneline\ngit log --format="%h %an: %s"` },
          { t: 'learn', h: 'One person’s commits',
            md: '`--author` keeps the commits whose author contains what you give it. Part of a name is enough.',
            setup: G4_TEAM, code: `git log --oneline --author=Grace\ngit log --format="%s" --author=Alan` },
          { t: 'choice', q: 'In `git log --format="%h %an"`, what does `%an` stand for?',
            opts: ['The author’s name', 'The author’s email', 'The commit’s ID', 'The branch name'], a: 0,
            why: '`%an` is the author’s name, and `%ae` their email. `%h` is the commit’s ID and `%s` its message.' },
          { t: 'learn', h: 'Who did how much',
            md: '`git shortlog` groups the commits by author. With `-s` it only counts them, and with `-n` the busiest comes first.',
            setup: G4_TEAM, code: `git shortlog -sn\ngit shortlog` },
          { t: 'blank', q: 'Show each commit’s message', setup: G4_TEAM, code: `git log --format="- ___"`, gaps: ['%s'],
            opts: ['%s', '%an', '%h', '%d'],
            why: '`%s` is the subject: the commit’s message. With a dash in front, the log reads like a list of changes.' },
          { t: 'code', q: 'Show just the messages of Alan Turing’s commits, one to a line, and nothing else.', setup: G4_TEAM, starter: ``, show: true,
            nudge: 'Combine two options: one that keeps only Alan’s commits, and one that prints only the message.',
            hint: '`git log --author=Alan --format="%s"`',
            sol: `git log --author=Alan --format="%s"` },
          { t: 'code', q: 'Show how many commits each person made, with the busiest first.', setup: G4_TEAM, starter: ``, show: true,
            nudge: '`git shortlog` with two options: one to count, and one to sort by the count.',
            hint: '`git shortlog -sn`',
            sol: `git shortlog -sn` },
          { t: 'fix', q: 'This should list each commit as its ID and the author’s name, but it shows the email. Fix it.', setup: G4_TEAM, show: true,
            starter: `git log --format="%h %ae"`,
            nudge: 'One letter in the format is wrong.',
            hint: '`%an` is the name. `%ae` is the email.',
            sol: `git log --format="%h %an"` }
        ]
      },
      {
        id: 'g13l3', title: 'Build: a repository set up properly', blurb: 'Three stages: who you are, shortcuts, and on GitHub', build: true,
        steps: [
          { t: 'learn', h: 'Starting the right way',
            md: 'This build starts a repository for some notes the way an experienced person would: their own name on it, files that shouldn’t be tracked kept out, shortcuts for the commands they type all day, and a copy on GitHub.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            code: `git init\ngit status` },
          { t: 'code', q: 'Stage 1. Start a repository. For this repository, set the name Sam Okafor and the email sam@example.com. Make a .gitignore that ignores `*.tmp` files, and a notes.txt saying “Ideas for the shop”. Commit both as “Start the notes”.', starter: ``,
            mustNot: [[/user\.\w+[^\n]*--global|--global[^\n]*user\./, 'Set the name and email for this repository only.']],
            nudge: '`git init` comes first. Then the two settings, the two files with `echo`, and one commit holding both.',
            hint: '`git init`, `git config user.name "Sam Okafor"`, `git config user.email sam@example.com`, `echo "*.tmp" > .gitignore`, `echo "Ideas for the shop" > notes.txt`, `git add .` and `git commit -m "Start the notes"`.',
            sol: G4_N1 },
          { t: 'code', carry: true, q: 'Stage 2. Make two aliases for every repository: st for `status`, and lg for `log --oneline`. Then add todo.txt saying “Buy milk”, commit it as “Add a to-do list”, and look at the history with your lg alias.',
            starter: G4_N1 + `\n`,
            must: [[/^\s*git\s+lg\s*$/m, 'Use your alias: `git lg`.']],
            nudge: 'Aliases are settings called `alias.` and then the shortcut. The one for lg has a space in its value, so it needs quotes.',
            hint: '`git config --global alias.st status`, `git config --global alias.lg "log --oneline"`, then `echo "Buy milk" > todo.txt`, `git add todo.txt`, `git commit -m "Add a to-do list"` and `git lg`.',
            sol: G4_N2 },
          { t: 'code', carry: true, q: 'Stage 3. Put it on GitHub: add the remote origin, https://github.com/you/notes, and push main, setting it as the upstream. Then show each commit as its ID, author’s name and message.',
            starter: G4_N2 + `\n`,
            must: [[/push\s+(-u|--set-upstream)/, 'Push with `-u`, so that main follows origin’s main from now on.'], [/--format/, 'Show the history with `--format`.']],
            nudge: '`git remote add` and then `git push -u`. For the history, `%h`, `%an` and `%s` in a `--format`.',
            hint: '`git remote add origin https://github.com/you/notes`, `git push -u origin main`, then `git log --format="%h %an %s"`.',
            sol: G4_N3,
            why: 'Your name on every commit, the clutter kept out from the start, shortcuts for the commands you type all day, and a copy somewhere safe. Every repository after this one can start the same way.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 14 ───────────────────────── */
  {
    id: 'g14', title: 'Releases',
    lessons: [
      {
        id: 'g14l1', title: 'Version numbers and tags', blurb: 'Semantic versioning, and tags that carry a message',
        steps: [
          { t: 'learn', h: 'Three numbers',
            md: 'Much software is numbered MAJOR.MINOR.PATCH, a scheme called semantic versioning. A fix that changes nothing else goes up a patch: 1.4.2 to 1.4.3. Something new that doesn’t break what was there goes up a minor: 1.5.0. A change that breaks things people relied on goes up a major: 2.0.0.\n\nThe number alone tells anyone using it whether updating is safe. This project has two releases so far.',
            setup: G4_TEAM, code: `git tag\ngit log --oneline` },
          { t: 'choice', q: 'Version 2.3.1 has a bug in its search, and the fix changes nothing else. What’s the next version?',
            opts: ['2.3.2', '2.4.0', '3.0.0', '2.3.1.1'], a: 0,
            why: 'A fix with nothing new and nothing broken is a patch. People can take it without a second thought.' },
          { t: 'choice', q: 'Version 2.3.2 gets a new export button, and everything that worked before still works. What’s the next version?',
            opts: ['2.4.0', '2.3.3', '3.0.0', '2.4.2'], a: 0,
            why: 'Something new that breaks nothing goes up a minor, and the patch number goes back to 0.' },
          { t: 'learn', h: 'Tags that carry a message',
            md: 'A plain tag is only a name on a commit. An annotated tag, made with `-a` and `-m`, also records who made it, and why. Releases use annotated tags.\n\n`git tag -n` lists the tags with their messages, and `git show` shows a tag in full.',
            setup: G4_NAMED, code: `git tag -a v1.2 -m "Saturdays and a phone number"\ngit tag -n\ngit show v1.2` },
          { t: 'learn', h: 'Tags travel separately',
            md: '`git push` sends branches, and leaves the tags behind. Push a tag on its own with `git push origin` and its name, or every tag at once with `--tags`.',
            setup: G4_NAMED, code: `git tag -a v1.2 -m "Saturdays and a phone number"\ngit push\ngit push origin v1.2` },
          { t: 'blank', q: 'Make an annotated tag', setup: G4_TEAM, code: `git tag ___ v1.2 -m "Saturdays and a phone number"\ngit tag -n`, gaps: ['-a'],
            opts: ['-a', '-d', '-l', '-f'],
            why: '`-a` makes it annotated. `-d` would delete a tag, `-l` lists them, and `-f` replaces one.' },
          { t: 'code', q: 'Tag the latest commit as v1.2, an annotated tag with the message “Saturdays and a phone number”, and push the tag to GitHub.', setup: G4_TEAM, starter: ``,
            nudge: 'Make the tag with `-a` and `-m`, then push it by name, because `git push` on its own leaves tags behind.',
            hint: '`git tag -a v1.2 -m "Saturdays and a phone number"`, then `git push origin v1.2`.',
            sol: `git tag -a v1.2 -m "Saturdays and a phone number"\ngit push origin v1.2` },
          { t: 'fix', q: 'The tag was made, but GitHub doesn’t have it. Fix it.', setup: G4_TEAM,
            starter: `git tag -a v1.2 -m "Saturdays and a phone number"\ngit push`,
            nudge: 'Look at what `git push` said. It had nothing to send, because tags don’t go with it.',
            hint: 'Push the tag by name: `git push origin v1.2`, or all tags with `git push origin --tags`.',
            sol: `git tag -a v1.2 -m "Saturdays and a phone number"\ngit push origin v1.2` }
        ]
      },
      {
        id: 'g14l2', title: 'What changed since', blurb: 'Ranges, describe, and release notes',
        steps: [
          { t: 'learn', h: 'Since the last release',
            md: '`git log v1.1..main` shows the commits that main has and v1.1 hasn’t: everything since that release. Those are what the next release will contain.',
            setup: G4_TEAM, code: `git log --oneline v1.1..main` },
          { t: 'learn', h: 'git describe',
            md: '`git describe` names the commit you’re on by the nearest tag behind it, how many commits have come since, and the commit’s ID after a g. v1.1-2-g… means two commits after v1.1. Build tools put this into programs, so a copy can say exactly which version it is.',
            setup: G4_TEAM, code: `git describe\ngit switch -c look v1.1\ngit describe` },
          { t: 'choice', q: '`git describe` prints `v2.0-5-g3f8ad24`. What does the 5 mean?',
            opts: ['Five commits came after the tag v2.0', 'It’s the fifth release since v1.0', 'Five files changed since v2.0', 'Five tags point at this commit'], a: 0,
            why: 'First the nearest tag, then how many commits since it, then g and the commit’s ID. Exactly on the tagged commit, it prints just the tag.' },
          { t: 'learn', h: 'Release notes from the log',
            md: 'With a range and a format, the log writes the notes for the next release. `>` puts what a command prints into a file, so the notes can be committed with the release.',
            setup: G4_NAMED, code: `git log v1.1..HEAD --format="- %s"\ngit log v1.1..HEAD --format="- %s" > NOTES.md\ncat NOTES.md` },
          { t: 'blank', q: 'Show the commits since v1.0', setup: G4_TEAM, code: `git log --oneline v1.0___main`, gaps: ['..'],
            opts: ['..', '-', '/', '::'],
            why: 'Two dots: what the right-hand side has that the left-hand side hasn’t.' },
          { t: 'code', q: 'Show the messages of the commits since v1.1, one to a line, each with “- ” in front, like a list of changes.', setup: G4_TEAM, starter: ``, show: true,
            nudge: 'A range from v1.1 to where you are, and a format with a dash and `%s`.',
            hint: '`git log v1.1..HEAD --format="- %s"`',
            sol: `git log v1.1..HEAD --format="- %s"` },
          { t: 'code', q: 'Write the notes for the commits since v1.1 into NOTES.md, each with “- ” in front. Commit NOTES.md as “Notes for v1.2”, and tag that commit v1.2 with the message “Saturdays and a phone number”.', setup: G4_NAMED, starter: ``,
            nudge: 'The command from the last task, with `> NOTES.md` on the end. Then add, commit, and an annotated tag.',
            hint: '`git log v1.1..HEAD --format="- %s" > NOTES.md`, `git add NOTES.md`, `git commit -m "Notes for v1.2"`, `git tag -a v1.2 -m "Saturdays and a phone number"`.',
            sol: `git log v1.1..HEAD --format="- %s" > NOTES.md\ngit add NOTES.md\ngit commit -m "Notes for v1.2"\ngit tag -a v1.2 -m "Saturdays and a phone number"` },
          { t: 'fix', q: 'This project only has plain tags, so `git describe` gives up. Make it describe the latest commit anyway.', setup: G4_LIGHT, show: true,
            starter: `git describe`,
            nudge: 'Read the end of the error. Plain tags are left out unless you ask for them.',
            hint: '`git describe --tags`',
            sol: `git describe --tags` }
        ]
      },
      {
        id: 'g14l3', title: 'Build: a fix for an old release', blurb: 'Three stages: a release branch, a new tag, and the fix in main too', build: true,
        steps: [
          { t: 'learn', h: 'A bug in v1.1',
            md: 'People are using v1.1, and juice is priced at 2 when it should be 3. Main has moved on since, with work that isn’t ready to release. So the fix goes on a branch that starts at v1.1, becomes v1.1.1, and is then brought into main as well.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: G4_NAMED, code: `git log --oneline\ngit show v1.1:menu.txt` },
          { t: 'code', q: 'Stage 1. Make a branch called release-1.1, starting at the tag v1.1, and switch to it. There, put juice’s price right, from 2 to 3, keeping the other lines of menu.txt as they are, and commit it as “Fix the price of juice”.', setup: G4_NAMED, starter: ``,
            nudge: '`git switch -c` can be given a starting point after the new branch’s name. Then write menu.txt again, line by line, with the one price changed.',
            hint: '`git switch -c release-1.1 v1.1`. Then `echo "Tea 2" > menu.txt`, and `>>` for Coffee 3, Juice 3, Cake 3 and Scone 2. Then `git commit -am "Fix the price of juice"`.',
            sol: G4_R1 },
          { t: 'code', carry: true, q: 'Stage 2. Tag the fix as v1.1.1, an annotated tag with the message “Juice at the right price”. Push the release-1.1 branch, setting its upstream, and push the tag.', setup: G4_NAMED,
            starter: G4_R1 + `\n`,
            nudge: 'A fix with nothing new is a patch, so 1.1 becomes 1.1.1. The branch and the tag are pushed separately.',
            hint: '`git tag -a v1.1.1 -m "Juice at the right price"`, `git push -u origin release-1.1`, `git push origin v1.1.1`.',
            sol: G4_R2 },
          { t: 'code', carry: true, q: 'Stage 3. Main has the same wrong price. Switch to main, bring the fix across with `git cherry-pick`, and push main.', setup: G4_NAMED,
            starter: G4_R2 + `\n`,
            must: [[/cherry-pick/, 'Bring the fix across with `git cherry-pick`.']],
            nudge: 'Cherry-pick copies one commit onto the branch you’re on. The fix is the latest commit on release-1.1, so the branch’s name will do.',
            hint: '`git switch main`, `git cherry-pick release-1.1`, `git push`.',
            sol: G4_R3,
            why: 'The fix reached the people on v1.1 straight away, as v1.1.1, without dragging in work that wasn’t ready. And main has it too, so the bug won’t come back in v1.2.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 15 ───────────────────────── */
  {
    id: 'g15', title: 'Keeping secrets out',
    lessons: [
      {
        id: 'g15l1', title: 'Secrets don’t belong in Git', blurb: 'Ignore them, and commit an example file instead',
        steps: [
          { t: 'learn', h: 'Once it’s committed, it’s there',
            md: 'Programs often need a password or an API key, a secret that lets them use a service. Many keep it in a file called .env. Commit that file, and the secret is in the history for good: anyone with a copy of the repository can read it, and on GitHub, people run programs that look for keys in new public commits within minutes.\n\nSo a secret should never be committed at all. Here it hasn’t been yet: .env is untracked.',
            setup: G4_SECRET, code: `cat .env\ngit status` },
          { t: 'learn', h: 'Ignore it first',
            md: 'Put .env in .gitignore, and Git stops offering it. `git add .` will leave it out from now on, so it can’t slip into a commit by accident.',
            setup: G4_SECRET, code: `echo ".env" >> .gitignore\ngit status` },
          { t: 'choice', q: 'Which of these belongs in .gitignore?',
            opts: ['A file holding the password for the shop’s database', 'The README', 'The program’s code', 'A list of what each setting does'], a: 0,
            why: 'Secrets stay out of Git. Everything people need to understand and run the project goes in.' },
          { t: 'learn', h: 'An example in its place',
            md: 'Whoever clones the project still needs to know which secrets it expects. The habit is a file called .env.example, with the same names and made-up values. That one is committed, and each person copies it to .env and fills in their own.',
            setup: G4_SECRET, code: `echo ".env" >> .gitignore\necho "API_KEY=your-key-here" > .env.example\ngit add .\ngit commit -m "Keep secrets out of Git"\ngit status\ngit show` },
          { t: 'learn', h: 'Staged by mistake',
            md: 'If .env was already staged, ignoring it isn’t enough: Git keeps tracking what it has been told about. `git rm --cached` takes it out of Git’s keeping and leaves the file on your disk.',
            setup: G4_STAGED, code: `git status\ngit rm --cached .env\ngit status` },
          { t: 'blank', q: 'Stop tracking .env, and keep the file', setup: G4_STAGED, code: `git rm ___ .env\ngit status`, gaps: ['--cached'],
            opts: ['--cached', '--force', '-r', '--all'],
            why: 'Without `--cached`, `git rm` deletes the file from your disk too, and the secret with it.' },
          { t: 'code', q: 'Keep .env out of Git. Ignore it, write a .env.example saying `API_KEY=your-key-here`, and commit .gitignore and .env.example as “Keep secrets out of Git”.', setup: G4_SECRET, starter: ``,
            nudge: 'Ignore first, then make the example, then add and commit. Check with `git status` that .env isn’t staged.',
            hint: '`echo ".env" >> .gitignore`, `echo "API_KEY=your-key-here" > .env.example`, `git add .`, `git commit -m "Keep secrets out of Git"`.',
            sol: `echo ".env" >> .gitignore\necho "API_KEY=your-key-here" > .env.example\ngit add .\ngit commit -m "Keep secrets out of Git"` },
          { t: 'fix', q: '.env had already been staged before it was ignored, so this commit would contain the key. Make the same commit without it.', setup: G4_STAGED,
            starter: `echo ".env" >> .gitignore\ngit add .gitignore\ngit commit -m "Ignore the secrets"`,
            nudge: 'Ignoring a file doesn’t unstage it. Something has to take .env out of Git’s keeping before the commit.',
            hint: 'Add `git rm --cached .env` before the commit.',
            sol: `echo ".env" >> .gitignore\ngit rm --cached .env\ngit add .gitignore\ngit commit -m "Ignore the secrets"` }
        ]
      },
      {
        id: 'g15l2', title: 'Caught before it’s pushed', blurb: 'Finding a secret in history, and taking it out before anyone sees it',
        steps: [
          { t: 'learn', h: 'Where did it go in?',
            md: 'Here a token, the key to a weather service, went into config.txt in one of two commits that haven’t been pushed yet. `git log -S` lists the commits that added or removed some text, and `git show` shows that commit.',
            setup: G4_LEAK, code: `git log --oneline\ngit log -S "token=" --oneline\ngit grep -n "token="` },
          { t: 'learn', h: 'In the last commit',
            md: 'If the secret is only in your last commit, and that hasn’t been pushed, take it out of the file and replace the commit with `git commit --amend`. `--no-edit` keeps the message. The old commit is gone from the branch, and only you ever had it.',
            setup: G4_PASS, code: `git show\necho "theme=dark" > settings.txt\ngit add settings.txt\ngit commit --amend --no-edit\ngit grep -n "password"` },
          { t: 'learn', h: 'Further back',
            md: 'When it went in a few commits ago, `git reset --soft origin/main` takes the branch back to what GitHub has, and keeps all your changes, staged. Take the secret out, and commit everything again as one clean commit.',
            setup: G4_LEAK, code: `git reset --soft origin/main\ngit status\necho "units=celsius" > config.txt\ngit add config.txt\ngit commit -m "Add the weather widget"\ngit log -S "token=" --oneline` },
          { t: 'choice', q: 'A key was pushed to a public repository an hour ago. What comes first?',
            opts: ['Cancel the key with the service, and make a new one', 'Delete the commit and force-push', 'Make the repository private', 'Add the file to .gitignore'], a: 0,
            why: 'Assume it has already been copied. Rewriting history doesn’t reach the copies, so the key itself has to stop working. Cleaning up the history comes after, and GitHub’s guide on removing sensitive data explains how.' },
          { t: 'blank', q: 'Find the commits that added or removed the token', setup: G4_LEAK, code: `git log ___ "token=" --oneline`, gaps: ['-S'],
            opts: ['-S', '--grep', '-n', '--author'],
            why: '`-S` searches what the commits changed. `--grep` searches only their messages.' },
          { t: 'code', q: 'Your last commit put a password into settings.txt, and it hasn’t been pushed. Take the password line out, keeping `theme=dark`, and replace the commit, keeping its message.', setup: G4_PASS, starter: ``,
            must: [[/--amend/, 'Replace the commit with `git commit --amend`.']],
            nudge: 'Write settings.txt again without the password, stage it, and amend.',
            hint: '`echo "theme=dark" > settings.txt`, `git add settings.txt`, `git commit --amend --no-edit`.',
            sol: `echo "theme=dark" > settings.txt\ngit add settings.txt\ngit commit --amend --no-edit` },
          { t: 'code', q: 'The token went in two commits ago, and neither commit has been pushed. Put them back as staged changes with `git reset --soft origin/main`, take the token line out of config.txt, keeping `units=celsius`, and commit everything as “Add the weather widget”.', setup: G4_LEAK, starter: ``,
            must: [[/reset\s+--soft/, 'Go back with `git reset --soft origin/main`.']],
            nudge: 'After the reset, both commits’ changes are staged. Rewrite config.txt, stage it again, and commit once.',
            hint: '`git reset --soft origin/main`, `echo "units=celsius" > config.txt`, `git add config.txt`, `git commit -m "Add the weather widget"`.',
            sol: `git reset --soft origin/main\necho "units=celsius" > config.txt\ngit add config.txt\ngit commit -m "Add the weather widget"` }
        ]
      },
      {
        id: 'g15l3', title: 'Build: a clean push', blurb: 'Three stages: find it, take it out, and push with nothing to hide', build: true,
        steps: [
          { t: 'learn', h: 'Before anything leaves',
            md: 'You’re about to push two commits, and one of them has a token in it. This build finds it, moves it into an ignored .env file where the program can still read it, rewrites the commits into one clean one, and only then pushes.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: G4_LEAK, code: `git status\ngit log --oneline` },
          { t: 'code', q: 'Stage 1. Show the commits that added or removed `token=`, one to a line.', setup: G4_LEAK, starter: ``, show: true,
            nudge: '`git log` has an option that searches what each commit changed.',
            hint: '`git log -S "token=" --oneline`',
            sol: G4_L1 },
          { t: 'code', carry: true, q: 'Stage 2. Go back to what GitHub has with `git reset --soft origin/main`. Keep config.txt to `units=celsius`, put the token line in .env instead, ignore .env, and commit everything as “Add the weather widget”.', setup: G4_LEAK,
            starter: G4_L1 + `\n`,
            must: [[/reset\s+--soft/, 'Go back with `git reset --soft origin/main`.']],
            nudge: 'After the reset, rewrite config.txt, write the token into .env, and ignore .env before `git add .`.',
            hint: '`git reset --soft origin/main`, `echo "units=celsius" > config.txt`, `echo "token=live-9f8e7d" > .env`, `echo ".env" > .gitignore`, `git add .`, `git commit -m "Add the weather widget"`.',
            sol: G4_L2 },
          { t: 'code', carry: true, q: 'Stage 3. Push, and then check GitHub’s copy: show the commits on origin/main that added or removed `token=`. There should be none.', setup: G4_LEAK,
            starter: G4_L2 + `\n`,
            nudge: 'An ordinary push, then the same search as in stage 1, on origin/main.',
            hint: '`git push`, then `git log origin/main -S "token=" --oneline`.',
            sol: G4_L3,
            why: 'The token never left your computer. The program still finds it in .env, everybody else gets the clean commit, and the .gitignore stops it happening again.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 16 ───────────────────────── */
  {
    id: 'g16', title: 'Checks on GitHub',
    lessons: [
      {
        id: 'g16l1', title: 'A workflow', blurb: 'A file that tells GitHub what to check on every push',
        steps: [
          { t: 'learn', h: 'Checks that run themselves',
            md: 'GitHub Actions runs commands for you whenever something happens, usually a push. The commands are described in a workflow: a YAML file in .github/workflows. YAML uses indents to show what belongs to what, so the spaces matter.\n\nThis one checks that the README starts with a title. `on: push` says when it runs. The job, test, runs on a fresh Ubuntu machine. Its steps check out the project’s files, then run a command.',
            setup: G4_TEAM, code: G4_WF + `\ncat .github/workflows/check.yml\ngit add .\ngit commit -m "Add checks"\ngit push\ngh run list` },
          { t: 'learn', h: 'Reading a run',
            md: '`gh` is GitHub’s own command. `gh run view` shows the latest run: each job, and each step with a tick or a cross. On github.com the same appears under the Actions tab, and beside each commit.\n\nA real gh says a little more, such as how long each run took, and lists a job’s steps only when it has failed, or with `--verbose`.',
            setup: G4_TEAM + '\n' + G4_WF + '\ngit add .\ngit commit -m "Add checks"\ngit push', code: `gh run view` },
          { t: 'choice', q: 'What does the step `uses: actions/checkout@v6` do?',
            opts: ['Copies the project’s files onto the job’s machine', 'Checks the code for mistakes before it runs', 'Switches the job to another branch', 'Installs Git on the machine'], a: 0,
            why: 'Each job starts on a fresh, empty machine. Without checkout, the next steps would find no files to work on.' },
          { t: 'learn', h: 'A step that fails',
            md: 'A step fails when its command finishes with an error, and a failed step stops the job. Here a change removes the README’s title, and the run goes red. `--log-failed` shows what the failing step printed.',
            setup: G4_TEAM + '\n' + G4_WF + '\ngit add .\ngit commit -m "Add checks"\ngit push', code: `echo "Cafe" > README.md\ngit commit -am "Shorten the README"\ngit push\ngh run list\ngh run view\ngh run view --log-failed` },
          { t: 'blank', q: 'Run the job on a fresh Ubuntu machine', setup: G4_TEAM, code: `mkdir -p .github/workflows\ncat > .github/workflows/check.yml << 'EOF'\nname: Checks\non: push\njobs:\n  test:\n    runs-on: ___\n    steps:\n      - uses: actions/checkout@v6\n      - run: grep -q "Tea" menu.txt\nEOF\ngit add .\ngit commit -m "Add checks"\ngit push\ngh run list`, gaps: ['ubuntu-latest'],
            opts: ['ubuntu-latest', 'my-computer', 'github', 'linux'],
            why: '`runs-on` names the kind of machine. ubuntu-latest is the usual choice, and windows-latest and macos-latest also exist.' },
          { t: 'code', q: 'Add a workflow at .github/workflows/check.yml called Checks, which runs on push. Its job, test, runs on ubuntu-latest, checks out the files, and has a step named “README has a title” that runs `grep -q "^# " README.md`. Commit it as “Add checks” and push.', setup: G4_TEAM, starter: `mkdir -p .github/workflows\n`,
            nudge: 'Write the file with `cat > … << \'EOF\'`, line by line, with the indents. Under `steps:`, each step starts with a dash.',
            hint: 'The lines are: `name: Checks`, `on: push`, `jobs:`, `  test:`, `    runs-on: ubuntu-latest`, `    steps:`, `      - uses: actions/checkout@v6`, `      - name: README has a title`, and `        run: grep -q "^# " README.md`. Then `git add .`, `git commit -m "Add checks"`, `git push`.',
            sol: G4_WF + `\ngit add .\ngit commit -m "Add checks"\ngit push` },
          { t: 'fix', q: 'The check fails even though the README has a title. Find out why with `gh run view --log-failed`, and fix the workflow.', setup: G4_TEAM,
            starter: `mkdir -p .github/workflows\ncat > .github/workflows/check.yml << 'EOF'\nname: Checks\non: push\njobs:\n  test:\n    runs-on: ubuntu-latest\n    steps:\n      - name: README has a title\n        run: grep -q "^# " README.md\nEOF\ngit add .\ngit commit -m "Add checks"\ngit push\ngh run view --log-failed`,
            nudge: 'The log says README.md doesn’t exist. Each job starts on an empty machine. What puts the files there?',
            hint: 'Add `      - uses: actions/checkout@v6` as the first step, then commit and push again.',
            sol: G4_WF + `\ngit add .\ngit commit -m "Add checks"\ngit push` }
        ]
      },
      {
        id: 'g16l2', title: 'When a check fails', blurb: 'Reading the log, fixing, and pushing again',
        steps: [
          { t: 'learn', h: 'A check on every price',
            md: 'This project’s workflow checks that every line of menu.txt is an item and a price. `grep -v` prints the lines that don’t fit the pattern, and the `!` in front turns finding any into a failure.\n\nA teammate’s commit, not pushed yet, adds “Pie three”.',
            setup: G4_BROKEN, code: `cat .github/workflows/check.yml\ngit log --oneline -n 2\ngh run list` },
          { t: 'learn', h: 'Push, and it goes red',
            md: 'The push goes through: the check doesn’t stop it, it reports on it. `gh run view` says which step failed, and `--log-failed` shows what it printed: the line that broke the rule.',
            setup: G4_BROKEN, code: `git push\ngh run view\ngh run view --log-failed` },
          { t: 'learn', h: 'Fix, push, green',
            md: 'Fix the cause, commit, and push again. Every push gets its own run, so the list shows the red one and then the green one. On GitHub, a repository can be set so that a pull request can’t be merged until its checks are green.',
            setup: G4_BROKEN + '\ngit push', code: `echo "Tea 2" > menu.txt\necho "Coffee 3" >> menu.txt\necho "Juice 2" >> menu.txt\necho "Cake 3" >> menu.txt\necho "Scone 2" >> menu.txt\necho "Pie 3" >> menu.txt\ngit commit -am "Fix the price of pie"\ngit push\ngh run list` },
          { t: 'choice', q: 'A run fails after you push. What has happened to your commits?',
            opts: ['They’re on GitHub: the run only reports on them', 'GitHub has refused them and undone the push', 'They’ve been deleted from GitHub', 'They’re held back until the check passes'], a: 0,
            why: 'Checks run after the push. To keep failing work out of main, teams make changes on branches and only merge pull requests whose checks pass.' },
          { t: 'code', q: 'Push the teammate’s commit, then show what the failing step printed.', setup: G4_BROKEN, starter: ``, show: true,
            nudge: 'Push first, so that the check runs. Then the option of `gh run view` that shows the failing step’s output.',
            hint: '`git push`, then `gh run view --log-failed`.',
            sol: `git push\ngh run view --log-failed` },
          { t: 'code', q: 'Fix the menu so that pie costs 3, written as a number, with every other line as it is. Commit it as “Fix the price of pie” and push, so that the check passes.', setup: G4_BROKEN, starter: ``,
            nudge: 'Write menu.txt again line by line, with `Pie 3` last.',
            hint: '`echo "Tea 2" > menu.txt`, then `>>` for Coffee 3, Juice 2, Cake 3, Scone 2 and Pie 3. Then `git commit -am "Fix the price of pie"` and `git push`.',
            sol: `echo "Tea 2" > menu.txt\necho "Coffee 3" >> menu.txt\necho "Juice 2" >> menu.txt\necho "Cake 3" >> menu.txt\necho "Scone 2" >> menu.txt\necho "Pie 3" >> menu.txt\ngit commit -am "Fix the price of pie"\ngit push` }
        ]
      },
      {
        id: 'g16l3', title: 'Build: a guard for the project', blurb: 'Three stages: one check, a second, and the project’s own test', build: true,
        steps: [
          { t: 'learn', h: 'A guard on every push',
            md: 'This build gives the café’s repository a workflow called Guard that checks every push: the prices, that no password has crept in, and the project’s own test of the opening hours, which is already in test-hours.sh.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: G4_GUARD, code: `cat test-hours.sh\nls` },
          { t: 'code', q: 'Stage 1. Add .github/workflows/guard.yml: a workflow called Guard, on push, with a job called checks on ubuntu-latest. It checks out the files, then has a step named “Every price is a number” that runs `! grep -vE "^[A-Za-z ]+ [0-9]+$" menu.txt`. Commit it as “Guard the menu” and push.', setup: G4_GUARD, starter: `mkdir -p .github/workflows\n`,
            nudge: 'In YAML, a line that starts with `!` needs quotes round the whole command, or YAML reads the `!` itself. Single quotes are simplest.',
            hint: 'The step is `      - name: Every price is a number` and then `        run: \'! grep -vE "^[A-Za-z ]+ [0-9]+$" menu.txt\'`. Then add, commit and push.',
            sol: G4_C1 },
          { t: 'code', carry: true, q: 'Stage 2. Add a second step, named “No secrets”, that runs `! grep -q "password=" *.txt`, so that the run fails if any of the .txt files has a password in it. Commit as “Look for secrets too” and push.', setup: G4_GUARD,
            starter: G4_C1 + `\n`,
            nudge: 'Write the workflow file again with the new step at the end, in quotes like the first.',
            hint: 'After the first step: `      - name: No secrets` and `        run: \'! grep -q "password=" *.txt\'`.',
            sol: G4_C2 },
          { t: 'code', carry: true, q: 'Stage 3. Add a third step, named “Opening hours”, that runs `bash test-hours.sh`. Commit as “Check the opening hours”, push, and show the run.', setup: G4_GUARD,
            starter: G4_C2 + `\n`,
            nudge: 'One more step at the end of the workflow, then commit, push and `gh run view`.',
            hint: 'After the second step: `      - name: Opening hours` and `        run: bash test-hours.sh`. Then `git add .`, `git commit -m "Check the opening hours"`, `git push` and `gh run view`.',
            sol: G4_C3,
            why: 'That completes Level 4. Your name on your work, releases people can rely on, secrets that never leave your computer, and a guard that checks every push for you. That’s how teams on GitHub work every day.' }
        ]
      }
    ]
  }
);
