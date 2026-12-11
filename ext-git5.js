/* Git & GitHub, Level 5, Expert (units g17 to g20): rewriting history precisely (rebase --onto, fixup commits and --autosquash),
   several things at once (switching with work in progress, the stash in depth, worktrees), how a team works (protected branches,
   pull requests with gh, code owners, merge, squash or rebase, Conventional Commits and a changelog), and hooks and signed commits.
   The practice Git gained, for this level: rebase --onto, a branch to rebase, --autosquash and commit --fixup; switching that carries
   changes along; stash -m, -u, show, and stash@{n}; git worktree; a folder for git add; log --grep as a regular expression, %G? and
   --show-signature; hooks (pre-commit and commit-msg, chmod +x, core.hooksPath, --no-verify); signing with an SSH key; protected
   branches on GitHub, and gh pr create, view and merge, with reviews asked of the code owners. */
var G5_URL = 'https://github.com/team/cafe';
var G5_ONTO = 'git init\necho "Tea" > menu.txt\necho "Toast" >> menu.txt\ngit add .\ngit commit -m "Add the menu"\ngit switch -c menu-v2\necho "Cocoa" >> menu.txt\ngit commit -am "Add cocoa"\ngit switch -c prices\necho "Tea 2" > prices.txt\ngit add .\ngit commit -m "Add the price list"\necho "Toast 1" >> prices.txt\ngit commit -am "Price the toast"\ngit switch main\necho "Open 9 to 5" > hours.txt\ngit add .\ngit commit -m "Add opening hours"\ngit switch prices';
var G5_DECOR = 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add the menu"\ngit switch -c decor\necho "Bunting" > bunting.txt\ngit add .\ngit commit -m "Hang the bunting"\necho "Glitter" > glitter.txt\ngit add .\ngit commit -m "Try glitter"\necho "Candles" > candles.txt\ngit add .\ngit commit -m "Light the candles"';
var G5_FORM = 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add the menu"\ngit switch -c bookings\necho "Name:" > form.txt\necho "Emial:" >> form.txt\ngit add .\ngit commit -m "Add the booking form"\necho "Check it has an @" > check.txt\ngit add .\ngit commit -m "Check the email address"\necho "Send it to the cafe" > send.txt\ngit add .\ngit commit -m "Send the booking"';
var G5_MEND = 'echo "Name:" > form.txt\necho "Email:" >> form.txt';
var G5_FORMFIX = G5_FORM + '\n' + G5_MEND;
var G5_FIXED = G5_FORMFIX + '\ngit add form.txt\ngit commit --fixup=HEAD~2';
var G5_TODO = 'pick 3a1f9c2 # Add the booking form\nfixup 8d04e7b # fixup! Add the booking form\npick 5c7e210 # Check the email address\npick 9b2d6f4 # Send the booking';

var G5_READY = '!hub ' + G5_URL + '\necho "Tea" > menu.txt\necho "Toast" >> menu.txt\ngit add .\ngit commit -m "Add the menu"\n!end\ngit clone ' + G5_URL + '\ncd cafe\ngit switch -c menu-v2\necho "Cocoa" >> menu.txt\ngit commit -am "Add cocoa"\ngit switch -c bookings\necho "Name:" > form.txt\necho "Emial:" >> form.txt\ngit add .\ngit commit -m "Add the booking form"\necho "Check it has an @" > check.txt\ngit add .\ngit commit -m "Check the email address"\ngit push -u origin bookings';
var G5_R1 = 'git rebase --onto main menu-v2 bookings';
var G5_R2 = G5_R1 + '\n' + G5_MEND + '\ngit add form.txt\ngit commit --fixup=HEAD~1\ngit rebase --autosquash main';
var G5_R3 = G5_R2 + '\ngit push --force-with-lease\ngit log --oneline main..bookings';

var G5_WIP = 'git init\necho "Tea" > menu.txt\necho "Mon-Fri 9-5" > hours.txt\ngit add .\ngit commit -m "Add the menu and hours"\ngit switch -c drinks\necho "Cola" >> menu.txt\ngit commit -am "Add cola"\ngit switch main';
var G5_SOUP = G5_WIP + '\necho "Soup" >> menu.txt\ngit stash push -m "soup, half done"';
var G5_TWO = G5_SOUP + '\necho "Sat 10-4" >> hours.txt\ngit stash push -m "Saturday hours"';
var G5_NEW = G5_WIP + '\necho "Soup" >> menu.txt\necho "Soup of the day" > specials.txt';
var G5_WT = '!hub ' + G5_URL + '\necho "Tea" > menu.txt\necho "Tea 3" > prices.txt\ngit add .\ngit commit -m "Add the menu"\n!end\ngit clone ' + G5_URL + '\ncd cafe\ngit switch -c specials\necho "Soup" >> menu.txt\necho "Soup of the day" > specials.txt';
var G5_HOT = 'git worktree add -b hotfix ../hotfix main\ncd ../hotfix\necho "Tea 2" > prices.txt\ngit commit -am "Fix the price of tea"';
var G5_WT2 = G5_WT + '\ngit worktree add -b hotfix ../hotfix main\ncd ../hotfix\necho "Tea 2" > prices.txt\ncd ../cafe';
var G5_JOB = '!hub ' + G5_URL + '\necho "Tea" > menu.txt\necho "Toast" >> menu.txt\necho "Tea 3" > prices.txt\necho "Toast 1" >> prices.txt\ngit add .\ngit commit -m "Add the menu"\n!end\ngit clone ' + G5_URL + '\ncd cafe\ngit switch -c specials\necho "Specials" > board.txt\ngit add .\ngit commit -m "Add the specials board"\necho "Soup" >> menu.txt\necho "Soup of the day" > soup.txt';
var G5_J1 = 'git worktree add -b tea-price ../urgent main\ncd ../urgent\necho "Tea 2" > prices.txt\necho "Toast 1" >> prices.txt\ngit commit -am "Fix the price of tea"\ngit push -u origin tea-price\ncd ../cafe';
var G5_J2 = G5_J1 + '\ngit stash push -u -m "specials, half done"\ngit rebase tea-price\ngit stash pop';
var G5_J3 = G5_J2 + '\ngit worktree remove ../urgent\ngit add .\ngit commit -m "Add soup of the day"';

var G5_OWNERS = 'mkdir -p .github\ncat > .github/CODEOWNERS << \'EOF\'\n# Who looks after what\n*            @grace\nprices.txt   @alan\nEOF';
var G5_SHOP = 'echo "Tea" > menu.txt\necho "Toast" >> menu.txt\necho "Tea 3" > prices.txt\necho "Toast 1" >> prices.txt';
var G5_TEAM = '!hub ' + G5_URL + '\n' + G5_OWNERS + '\n' + G5_SHOP + '\ngit add .\ngit commit -m "Add the menu"\n!end\n!protect ' + G5_URL + ' main\ngit clone ' + G5_URL + '\ncd cafe';
var G5_PLAIN = '!hub ' + G5_URL + '\n' + G5_SHOP + '\ngit add .\ngit commit -m "Add the menu"\n!end\n!protect ' + G5_URL + ' main\ngit clone ' + G5_URL + '\ncd cafe';
var G5_TEA = 'git switch -c fix-tea\necho "Tea 2" > prices.txt\necho "Toast 1" >> prices.txt\ngit commit -am "Fix the price of tea"\ngit push -u origin fix-tea';
var G5_PR = 'gh pr create --title "Fix the price of tea" --body "Tea is 2."';
var G5_ASKED = G5_TEAM + '\n' + G5_TEA + '\n' + G5_PR;
var G5_OKAYED = G5_TEAM + '\n!approves ' + G5_URL + ' alan\n' + G5_TEA + '\n' + G5_PR;
var G5_SCONES = G5_TEAM + '\n!approves ' + G5_URL + ' grace\n!approves ' + G5_URL + ' alan\ngit switch -c scones\necho "Scones" >> menu.txt\ngit commit -am "Add scones"\necho "Scones 3" >> prices.txt\ngit commit -am "Price the scones"\ngit push -u origin scones\ngh pr create --title "feat: scones on the menu" --body "Scones, at 3 each."';
var G5_CONV = 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "feat: add the menu"\ngit tag -a v1.0 -m "First release"\necho "Scones" >> menu.txt\ngit commit -am "feat: add scones"\necho "Tea 2" > prices.txt\ngit add .\ngit commit -m "fix: correct the price of tea"\necho "Open 9 to 5" > hours.txt\ngit add .\ngit commit -m "docs: explain the opening hours"\necho "Soup" >> menu.txt\ngit commit -am "feat: add a soup of the day"';
var G5_LOG = 'echo "## Features" > CHANGELOG.md\ngit log v1.0..main --grep="^feat" --format="- %s" >> CHANGELOG.md\necho "## Fixes" >> CHANGELOG.md\ngit log v1.0..main --grep="^fix" --format="- %s" >> CHANGELOG.md';
var G5_FRONT = G5_TEAM + '\n!approves ' + G5_URL + ' alan';
var G5_F1 = 'git switch -c fix-tea\necho "Tea 2" > prices.txt\necho "Toast 1" >> prices.txt\ngit commit -am "fix: correct the price of tea"\ngit push -u origin fix-tea';
var G5_F2 = G5_F1 + '\ngh pr create --title "fix: correct the price of tea" --body "Tea is 2."\ngh pr view';
var G5_F3 = G5_F2 + '\ngh pr merge --squash --delete-branch\ngit log --oneline -n 1';

var G5_HK = 'git init\necho "theme=dark" > settings.txt\ngit add .\ngit commit -m "Add the settings"';
var G5_PRE = `cat > .git/hooks/pre-commit << 'EOF'
#!/bin/sh
# Stop a commit that adds a password
if git diff --cached | grep -q "^+password"; then
  echo "Stop: that adds a password."
  exit 1
fi
EOF`;
var G5_MSG = `cat > .git/hooks/commit-msg << 'EOF'
#!/bin/sh
# Turn down a message with no type
types="^(feat|fix|docs|chore): "
if ! grep -qE "$types" "$1"; then
  echo "Start with a type, such as fix:"
  exit 1
fi
EOF`;
var G5_HOOKED = G5_HK + '\n' + G5_PRE + '\nchmod +x .git/hooks/pre-commit';
var G5_SIGNERS = 'echo "you@example.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIK7v2qXh9LwG3dTs8mRbE1nYc5Fz0pUoJ4kAi6VeSyQd" > ~/.ssh/allowed_signers\ngit config --global gpg.ssh.allowedSignersFile ~/.ssh/allowed_signers';
var G5_SIGN = G5_SIGNERS + '\ngit init\necho "Tea 2" > menu.txt\ngit add .\ngit commit -m "Add the menu"';
var G5_SIGNON = 'git config gpg.format ssh\ngit config user.signingkey ~/.ssh/id_ed25519.pub';
var G5_GUARD = G5_SIGNERS + '\n' + G5_HK;
var G5_G1 = 'mkdir -p .githooks\n' + G5_PRE.replace('.git/hooks/', '.githooks/') + '\nchmod +x .githooks/pre-commit\ngit add .githooks\ngit commit -m "chore: share a pre-commit hook"\ngit config core.hooksPath .githooks';
var G5_G2 = G5_G1 + '\n' + G5_MSG.replace('.git/hooks/', '.githooks/') + '\nchmod +x .githooks/commit-msg\ngit add .githooks\ngit commit -m "chore: check commit messages"';
var G5_G3 = G5_G2 + '\n' + G5_SIGNON + '\ngit config commit.gpgsign true\necho "sound=on" >> settings.txt\ngit commit -am "feat: turn the sound on"\ngit log --format="%h %G? %s" -n 2';
/* What a hook should and shouldn't let through: tried on the learner's answer and on the model answer, and the newest commit compared */
var G5_TRY_PW = ['echo "password=x" >> settings.txt\ngit commit -am "Add a password"\ngit log --oneline -n 1', 'Your hook let a commit through that adds `password=x`. It should look at the staged changes with `git diff --cached`, and `exit 1` when an added line starts with `password`.'];
var G5_TRY_OK = ['echo "sound=on" >> settings.txt\ngit commit -am "chore: turn the sound on"\ngit log --oneline -n 1', 'Your hook stopped a commit with no password in it. It should only stop a commit when an added line starts with `password`.'];
var G5_TRY_BAD = ['echo "sound=on" >> settings.txt\ngit commit -am "stuff"\ngit log --oneline -n 1', 'Your hook let the message “stuff” through. It should `exit 1` when the message doesn’t start with `feat:`, `fix:`, `docs:` or `chore:`.'];
var G5_TRY_GOOD = ['echo "sound=on" >> settings.txt\ngit commit -am "fix: turn the sound on"\ngit log --oneline -n 1', 'Your hook turned down “fix: turn the sound on”, which it should let through. Check the pattern, and that it reads the message from the file named by `$1`.'];

COURSE_GIT.units.push(
  /* ───────────────────────── Unit 17 ───────────────────────── */
  {
    id: 'g17', title: 'Rewriting history, precisely',
    lessons: [
      {
        id: 'g17l1', title: 'Moving a branch to a new base', blurb: 'Lift some commits off one base, and set them on another',
        steps: [
          { t: 'learn', h: 'A branch started in the wrong place',
            md: 'You meant to start the branch prices from main. By mistake you started it from menu-v2, a colleague’s branch that isn’t finished. So prices carries their commit, “Add cocoa”, under your two.\n\n`git log main..prices` lists what prices has that main hasn’t: three commits, and only two of them are yours.',
            setup: G5_ONTO, code: `git log --oneline\ngit log --oneline main..prices` },
          { t: 'learn', h: 'A plain rebase takes too much',
            md: '`git rebase main` replays every commit that main doesn’t have, so “Add cocoa” comes along too. Your branch would now hold your colleague’s unfinished work, and so would anything you merged from it.',
            setup: G5_ONTO, code: `git rebase main\ngit log --oneline` },
          { t: 'learn', h: 'From here, to there',
            md: '`git rebase --onto` takes three names. The first is where the commits go. The second is where to cut: only commits after it are moved. The third is the branch to move.\n\n`git rebase --onto main menu-v2 prices` reads as: take the commits on prices that menu-v2 doesn’t have, and replay them on top of main.',
            setup: G5_ONTO, code: `git rebase --onto main menu-v2 prices\ngit log --oneline` },
          { t: 'choice', q: 'What does `git rebase --onto main menu-v2 prices` move?',
            opts: ['The commits on prices that aren’t on menu-v2', 'Every commit on prices that isn’t on main', 'The commits on menu-v2 that aren’t on prices', 'All of menu-v2, with its commits, onto main'], a: 0,
            why: 'The middle name is where to cut. Everything after it, up to the tip of prices, is replayed onto main, and menu-v2’s own commit stays behind on menu-v2.' },
          { t: 'learn', h: 'Taking one commit out',
            md: 'The same tool can drop a commit from the middle of your branch. `git rebase --onto HEAD~2 HEAD~1` cuts after `HEAD~1` and replays what follows onto `HEAD~2`, so the commit at `HEAD~1` is left out.\n\nHere “Try glitter” goes, and the candles stay.',
            setup: G5_DECOR, code: `git log --oneline\ngit rebase --onto HEAD~2 HEAD~1\ngit log --oneline\nls` },
          { t: 'blank', q: 'Move prices’ own commits from menu-v2 onto main', setup: G5_ONTO, code: `git rebase ___ main menu-v2 prices\ngit log --oneline`, gaps: ['--onto'],
            opts: ['--onto', '--to', '--from', '--base'],
            why: '`--onto` names where the commits go. Without it, the commits would go onto the first name, and the cut would be made there too.' },
          { t: 'choice', q: 'Your branch is on GitHub, and a teammate has started work on top of it. Should you move it with `--onto`?',
            opts: ['Not without asking: their work sits on the old commits', 'Yes: `--onto` keeps every commit’s ID just as it was', 'Yes, as long as you push it afterwards with a plain push', 'Only if their branch was started before yours was'], a: 0,
            why: 'Like every rebase, `--onto` replaces commits with new ones. Agree it with anyone who has built on them, or merge instead.' },
          { t: 'code', q: 'The branch prices was started from menu-v2 by mistake. Move only its own two commits onto main.', setup: G5_ONTO, starter: ``,
            must: [[/--onto/, 'Use `git rebase --onto`, so that menu-v2’s commit stays behind.']],
            nudge: 'Three names: where the commits go, where to cut, and the branch to move.',
            hint: '`git rebase --onto main menu-v2 prices`, or, as you’re on prices already, `git rebase --onto main menu-v2`.',
            sol: `git rebase --onto main menu-v2 prices` },
          { t: 'fix', q: 'This brings “Add cocoa” along with your commits. Change it so that only the two commits of your own go onto main.', setup: G5_ONTO,
            starter: `git rebase main`,
            nudge: 'A plain rebase cuts at main. You want to cut at menu-v2, and still land on main.',
            hint: '`git rebase --onto main menu-v2`.',
            sol: `git rebase --onto main menu-v2` },
          { t: 'code', q: 'You’re on decor, which has three commits. The middle one, “Try glitter”, should never have been made. Take it out of the branch, keeping the other two.', setup: G5_DECOR, starter: ``,
            nudge: 'Cut after the commit you don’t want, and replay what follows onto the commit before it.',
            hint: '`git rebase --onto HEAD~2 HEAD~1`.',
            sol: `git rebase --onto HEAD~2 HEAD~1` }
        ]
      },
      {
        id: 'g17l2', title: 'Fixups that find their place', blurb: 'Mend an older commit, and fold the mend in',
        steps: [
          { t: 'learn', h: 'A mistake three commits back',
            md: 'The bookings branch has three commits, and the first one has a spelling mistake in `form.txt`: “Emial”. `git commit --amend` only mends the newest commit, and this one is two further back.\n\nA new commit saying “fix typo” would work, but the history would keep the mistake, and whoever reviews the branch would read it twice.',
            setup: G5_FORM, code: `git log --oneline\ncat form.txt` },
          { t: 'learn', h: 'A commit that knows where it belongs',
            md: '`git commit --fixup` makes a commit that says which commit it mends. Its message is “fixup!” followed by that commit’s message, so Git can find the place it belongs.\n\nThe mend sits at the top of the branch for now, like any other commit.',
            setup: G5_FORMFIX, code: `git add form.txt\ngit commit --fixup=HEAD~2\ngit log --oneline` },
          { t: 'choice', q: 'What message does `git commit --fixup=HEAD~2` give the commit it makes?',
            opts: ['“fixup!” and then the message of the commit two back', 'Whatever you type after `-m`, as with any commit', '“fixup” and the date and time it was made', 'None: a fixup commit has no message of its own'], a: 0,
            why: 'The message is how the fixup finds its way home: the rebase looks for a commit with the same message, and moves the fixup straight after it.' },
          { t: 'learn', h: 'Folding it in',
            md: '`git rebase --autosquash main` replays the branch onto main, and on the way it moves each fixup straight after the commit it mends and folds the two together. The first commit now has the right spelling, and the history has no sign it was ever wrong.\n\nThis works without `-i` from Git 2.44, released in February 2024. With an older Git, run `git rebase -i --autosquash main` and save the list that opens.',
            setup: G5_FIXED, code: `git rebase --autosquash main\ngit log --oneline\ngit show HEAD~2:form.txt` },
          { t: 'learn', h: 'The list behind it', norun: true,
            md: '`git rebase -i main` opens a to-do list in your editor: one line for each commit, oldest first. You change the word at the start of a line, or the order of the lines, then save and close.\n\n`pick` keeps a commit, `reword` changes its message, `edit` stops there so you can change it, `squash` folds it into the one above and lets you write the message, `fixup` does the same but keeps the message above, and `drop` leaves it out. With `--autosquash`, the fixup lines are already moved and marked for you, as here.',
            code: G5_TODO },
          { t: 'order', norun: true, q: 'Put the to-do list in the order `--autosquash` makes it.',
            lines: ['pick 3a1f9c2 # Add the booking form', 'fixup 8d04e7b # fixup! Add the booking form', 'pick 5c7e210 # Check the email address', 'pick 9b2d6f4 # Send the booking'],
            why: 'Oldest first, and each fixup straight after the commit it mends, marked `fixup` so that it folds into it.' },
          { t: 'choice', q: 'In an interactive rebase’s to-do list, how do `squash` and `fixup` differ?',
            opts: ['`squash` lets you write the joint message; `fixup` keeps the one above', '`squash` deletes the commit; `fixup` keeps it as it is', '`squash` works on the newest commit only, and `fixup` on any', '`squash` needs a merge commit; `fixup` works on any commit'], a: 0,
            why: 'Both fold a commit into the one above it. `squash` opens the editor with both messages to combine, and `fixup` throws the folded commit’s message away.' },
          { t: 'code', q: 'The spelling of “Email” is already put right in `form.txt`, and not staged. Commit it as a fixup of “Add the booking form”, then fold it in with an autosquash rebase onto main.', setup: G5_FORMFIX, starter: ``,
            must: [[/--fixup/, 'Make the commit with `git commit --fixup`, naming the commit it mends.'], [/--autosquash/, 'Fold it in with `git rebase --autosquash main`.']],
            nudge: 'Stage the file, make the fixup commit naming the commit two before HEAD, then rebase with `--autosquash`.',
            hint: '`git add form.txt`, `git commit --fixup=HEAD~2`, then `git rebase --autosquash main`.',
            sol: `git add form.txt\ngit commit --fixup=HEAD~2\ngit rebase --autosquash main` },
          { t: 'fix', q: 'The fixup was made, but it’s still sitting at the top of the branch. Fix the last line.', setup: G5_FORMFIX,
            starter: `git add form.txt\ngit commit --fixup=HEAD~2\ngit rebase main`,
            nudge: 'The branch is already on top of main, so a plain rebase has nothing to do. Ask it to move and fold the fixups.',
            hint: '`git rebase --autosquash main`.',
            sol: `git add form.txt\ngit commit --fixup=HEAD~2\ngit rebase --autosquash main` }
        ]
      },
      {
        id: 'g17l3', title: 'Build: a branch made ready for review', blurb: 'Three stages: the right base, a mended commit, and a careful push', build: true,
        steps: [
          { t: 'learn', h: 'Tidy before anyone reads it',
            md: 'Your bookings branch is on GitHub, but it isn’t ready to offer. It was started from menu-v2, so it carries a colleague’s commit, and its first commit spells “Email” wrong. This build puts both right, then updates GitHub’s copy carefully.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: G5_READY, code: `git log --oneline\ncat form.txt` },
          { t: 'code', q: 'Stage 1. Move the two commits of your own on bookings off menu-v2 and onto main.', setup: G5_READY, starter: ``,
            must: [[/--onto/, 'Use `git rebase --onto`, so that menu-v2’s commit stays behind.']],
            nudge: 'Where the commits go, where to cut, and the branch to move.',
            hint: '`git rebase --onto main menu-v2 bookings`.',
            sol: G5_R1 },
          { t: 'code', carry: true, q: 'Stage 2. Write `form.txt` again with its two lines, `Name:` and `Email:`. Commit it as a fixup of “Add the booking form”, and fold it in with an autosquash rebase onto main.', setup: G5_READY,
            starter: G5_R1 + `\n`,
            must: [[/--fixup/, 'Make the commit with `git commit --fixup`.'], [/--autosquash/, 'Fold it in with `git rebase --autosquash main`.']],
            nudge: 'Two `echo` lines, `git add`, then the fixup. “Add the booking form” is one before HEAD now.',
            hint: '`echo "Name:" > form.txt`, `echo "Email:" >> form.txt`, `git add form.txt`, `git commit --fixup=HEAD~1`, `git rebase --autosquash main`.',
            sol: G5_R2 },
          { t: 'code', carry: true, q: 'Stage 3. Bring GitHub’s copy of bookings up to date, the careful way, then list the commits it has that main hasn’t, one to a line.', setup: G5_READY,
            starter: G5_R2 + `\n`,
            must: [[/--force-with-lease/, 'The branch was rewritten, so push with `--force-with-lease`.'], [/main\.\.bookings|main\.\.HEAD|main\.\.(?!\S)/, 'List the commits with a range: `git log --oneline main..bookings`.']],
            nudge: 'Your commits are new ones now, so the push has to be forced, with a lease. A range shows what the pull request will contain.',
            hint: '`git push --force-with-lease`, then `git log --oneline main..bookings`.',
            sol: G5_R3,
            why: 'Two commits, on the right base, each saying what it does, with no trace of the typo or of anyone else’s work. That’s a branch a reviewer can read in a minute.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 18 ───────────────────────── */
  {
    id: 'g18', title: 'Several things at once',
    lessons: [
      {
        id: 'g18l1', title: 'Work in progress, carried and stashed', blurb: 'Switching with changes, and stashes with names',
        steps: [
          { t: 'learn', h: 'Your changes come with you',
            md: 'You don’t have to commit or stash before every switch. Changes you haven’t committed come with you to the other branch, as long as that branch has the same version of the file. Git lists what came along: M for modified.\n\nHere `hours.txt` is the same on main and drinks, so the change to it travels.',
            setup: G5_WIP, code: `echo "Sat 10-4" >> hours.txt\ngit switch drinks\ngit status` },
          { t: 'learn', h: 'Unless they’d be overwritten', oops: true,
            md: '`menu.txt` is different on drinks. Switching would have to replace your edited copy with drinks’ version, so Git stops and changes nothing.',
            setup: G5_WIP, code: `echo "Soup" >> menu.txt\ngit switch drinks` },
          { t: 'choice', q: 'You’ve changed `hours.txt`, which is the same on both branches, and you switch. What happens?',
            opts: ['The change comes with you, still not committed', 'Git refuses until you commit or stash it', 'The change is thrown away by the switch', 'Git commits it for you on the old branch'], a: 0,
            why: 'Git only refuses when the other branch has a different version of a file you’ve changed. Otherwise your work simply travels with you.' },
          { t: 'learn', h: 'A stash with a name',
            md: '`git stash` names each stash after the commit it was made on, which tells you little a week later. `git stash push -m` gives it a name of your own, and the list shows it.',
            setup: G5_WIP, code: `echo "Soup" >> menu.txt\ngit stash push -m "soup, half done"\ngit stash list` },
          { t: 'learn', h: 'More than one',
            md: 'Stashes stack up, newest first: `stash@{0}` is the latest, `stash@{1}` the one before. `git stash show` and a name gives a summary of what that stash changed, and `-p` shows the changes themselves.',
            setup: G5_SOUP, code: `echo "Sat 10-4" >> hours.txt\ngit stash push -m "Saturday hours"\ngit stash list\ngit stash show stash@{1}\ngit stash show -p stash@{1}` },
          { t: 'learn', h: 'Bringing back the one you want',
            md: '`git stash pop` and a name brings that stash back and takes it off the list. `git stash apply` brings it back and leaves it on the list, in case you want it again. `git stash drop` throws one away.',
            setup: G5_TWO, code: `git stash pop stash@{1}\ngit stash list\ncat menu.txt` },
          { t: 'learn', h: 'New files too',
            md: 'A file Git isn’t tracking yet stays out of a stash, and stays in the folder. `-u`, short for `--include-untracked`, puts new files in the stash as well.',
            setup: G5_WIP, code: `echo "Soup of the day" > specials.txt\ngit stash\ngit stash -u\ngit status\ngit stash list` },
          { t: 'blank', q: 'Stash your changes with a name of your own', setup: G5_WIP, code: `echo "Soup" >> menu.txt\ngit stash push ___ "soup, half done"\ngit stash list`, gaps: ['-m'],
            opts: ['-m', '-u', '-p', '--name'],
            why: '`-m` is for message, as with `git commit`. `-u` takes new files too, and `-p` lets you choose changes piece by piece.' },
          { t: 'choice', q: '`git stash apply stash@{1}` and `git stash pop stash@{1}` both bring that stash back. What’s the difference?',
            opts: ['`pop` also takes it off the list, and `apply` leaves it there', '`apply` brings it back staged, and `pop` leaves it unstaged', '`pop` works on the newest stash only, and `apply` on any', '`apply` makes a commit of it, and `pop` doesn’t'], a: 0,
            why: 'Pop is apply followed by drop. Apply is handy when the same changes are wanted on two branches.' },
          { t: 'type', q: 'Type the command that lists your stashes.', answers: ['git stash list'],
            why: 'Each line has the stash’s name, such as `stash@{0}`, and what it was called.' },
          { t: 'code', q: 'There are two stashes. Bring back the older one, “soup, half done”, and take it off the list. Leave “Saturday hours” where it is.', setup: G5_TWO, starter: ``,
            nudge: 'The older stash is the second on the list, so it isn’t the one `git stash pop` takes on its own.',
            hint: '`git stash pop stash@{1}`.',
            sol: `git stash pop stash@{1}` },
          { t: 'code', q: 'On main, `menu.txt` has a half-done change, and `specials.txt` is a new file. Put both away in one stash called “specials, half done”, then switch to drinks.', setup: G5_NEW, starter: ``,
            nudge: 'A new file needs `-u` to go into the stash. The name comes after `-m`.',
            hint: '`git stash push -u -m "specials, half done"`, then `git switch drinks`.',
            sol: `git stash push -u -m "specials, half done"\ngit switch drinks` }
        ]
      },
      {
        id: 'g18l2', title: 'Worktrees', blurb: 'Two branches open at once, in two folders',
        steps: [
          { t: 'learn', h: 'Two folders, one repository',
            md: 'You’re halfway through the specials when the tea price on main needs fixing, now. You could stash, switch, fix and come back. Or you could open main in a second folder and leave this one exactly as it is.\n\n`git worktree add` makes that second folder, a worktree, with a branch of its own checked out. `-b hotfix` makes a new branch, starting from main. Here it goes beside the `cafe` folder, in `../hotfix`.',
            setup: G5_WT, code: `git worktree add -b hotfix ../hotfix main\ngit worktree list` },
          { t: 'learn', h: 'Working in the other folder',
            md: 'In `../hotfix` you’re on hotfix, with its own files. Commit there, and the commit is in the one repository that both folders share: back in `cafe`, the log of hotfix shows it, and your half-done specials haven’t moved.',
            setup: G5_WT, code: G5_HOT + `\ncd ../cafe\ngit status\ngit log --oneline hotfix` },
          { t: 'choice', q: 'What do two worktrees of one repository share?',
            opts: ['Commits and branches; each has its own files and HEAD', 'Everything: a change in one shows in the other’s files', 'Nothing: each is a separate copy, like a clone', 'Only the files, and never the branches or the commits'], a: 0,
            why: 'There’s one history, so a commit made in either is seen at once in both. The files, the staging area and the branch you’re on belong to each folder.' },
          { t: 'learn', h: 'One branch, one place', oops: true,
            md: 'A branch can be checked out in one worktree at a time. Git refuses a second, and `git branch` marks a branch that’s checked out somewhere else with a plus.',
            setup: G5_WT, code: `git worktree add ../tea main\ngit worktree add ../again main\ngit branch` },
          { t: 'learn', h: 'Tidying up',
            md: 'When the job is done, `git worktree remove` deletes the folder. The branch and its commits stay. If the folder has changes that aren’t committed, Git refuses, so that nothing is lost by accident.',
            setup: G5_WT + '\n' + G5_HOT + '\ncd ../cafe', code: `git worktree remove ../hotfix\ngit worktree list\ngit branch` },
          { t: 'blank', q: 'Open main on a new branch, hotfix, in a folder beside this one', setup: G5_WT, code: `git worktree ___ -b hotfix ../hotfix main\ngit worktree list`, gaps: ['add'],
            opts: ['add', 'new', 'make', 'clone'],
            why: '`add` makes the folder and checks a branch out in it. `list` shows them all, and `remove` takes one away.' },
          { t: 'choice', q: 'Why use a worktree, and not a second clone of the repository?',
            opts: ['It shares one history, so a commit in one is seen at once in the other', 'A second clone can’t be made on the same computer', 'Clones can’t push to the same repository on GitHub', 'A second clone would delete the first one’s branches'], a: 0,
            why: 'A second clone works, but it’s a separate repository: you’d push from one and fetch in the other to move work between them. Worktrees need none of that.' },
          { t: 'type', q: 'Type the command that lists the worktrees of this repository.', answers: ['git worktree list'],
            why: 'Each line has the folder, the commit it’s on, and the branch checked out there.' },
          { t: 'code', q: 'Leave your half-done specials as they are. Add a worktree at `../hotfix` on a new branch, hotfix, starting from main. There, make `prices.txt` say `Tea 2`, commit it as “Fix the price of tea”, push the branch with `-u`, and come back to the `cafe` folder.', setup: G5_WT, starter: ``,
            nudge: '`git worktree add` with `-b`, then `cd ../hotfix`. After the push, `cd ../cafe` takes you back.',
            hint: '`git worktree add -b hotfix ../hotfix main`, `cd ../hotfix`, `echo "Tea 2" > prices.txt`, `git commit -am "Fix the price of tea"`, `git push -u origin hotfix`, `cd ../cafe`.',
            sol: G5_HOT + `\ngit push -u origin hotfix\ncd ../cafe` },
          { t: 'fix', q: 'Git won’t remove the hotfix worktree: it still holds a change that matters. Commit it there as “Fix the price of tea”, then come back and remove the worktree.', setup: G5_WT2,
            starter: `git worktree remove ../hotfix`,
            mustNot: [[/--force|\s-f\b/, 'Don’t force it: that would throw the change away. Commit it first.']],
            nudge: 'Go into `../hotfix`, commit, come back to the `cafe` folder, and then remove it.',
            hint: '`cd ../hotfix`, `git commit -am "Fix the price of tea"`, `cd ../cafe`, `git worktree remove ../hotfix`.',
            sol: `cd ../hotfix\ngit commit -am "Fix the price of tea"\ncd ../cafe\ngit worktree remove ../hotfix` }
        ]
      },
      {
        id: 'g18l3', title: 'Build: an interruption, handled', blurb: 'Three stages: an urgent fix beside your work, catching up, and tidying away', build: true,
        steps: [
          { t: 'learn', h: 'In the middle of something',
            md: 'You’re on specials, with one commit made and more under way: a line added to `menu.txt`, and a new file, `soup.txt`. Then the café calls: the tea price on the website is wrong. This build fixes it without disturbing your work, brings the fix into your branch, and tidies up.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: G5_JOB, code: `git status\ngit log --oneline` },
          { t: 'code', q: 'Stage 1. Add a worktree at `../urgent` on a new branch, tea-price, starting from main. There, make `prices.txt` `Tea 2` then `Toast 1`, commit it as “Fix the price of tea”, push the branch with `-u`, and come back to `cafe`.', setup: G5_JOB, starter: ``,
            nudge: '`git worktree add -b` with the branch, the folder and main. Write `prices.txt` with `>` and then `>>`.',
            hint: '`git worktree add -b tea-price ../urgent main`, `cd ../urgent`, `echo "Tea 2" > prices.txt`, `echo "Toast 1" >> prices.txt`, `git commit -am "Fix the price of tea"`, `git push -u origin tea-price`, `cd ../cafe`.',
            sol: G5_J1 },
          { t: 'code', carry: true, q: 'Stage 2. Your branch needs the fix as well. Put your half-done work away, new file and all, in a stash called “specials, half done”. Rebase specials onto tea-price, then bring your work back.', setup: G5_JOB,
            starter: G5_J1 + `\n`,
            must: [[/stash[^\n]*(\s-u\b|--include-untracked)/, 'soup.txt is a new file, so the stash needs `-u` to take it.'], [/\brebase\b/, 'Bring the fix in with `git rebase tea-price`.']],
            nudge: 'A rebase won’t start with changes lying around. Stash with `-u` and `-m`, rebase, then pop.',
            hint: '`git stash push -u -m "specials, half done"`, `git rebase tea-price`, `git stash pop`.',
            sol: G5_J2 },
          { t: 'code', carry: true, q: 'Stage 3. The urgent job is done. Remove the `../urgent` worktree, then commit your work, both files, as “Add soup of the day”.', setup: G5_JOB,
            starter: G5_J2 + `\n`,
            nudge: '`git worktree remove`, then `git add .` and a commit.',
            hint: '`git worktree remove ../urgent`, `git add .`, `git commit -m "Add soup of the day"`.',
            sol: G5_J3,
            why: 'The fix went out from its own folder while your work sat untouched, your branch picked it up, and nothing half-done was ever committed by accident. Worktrees for the interruption, and a named stash for the moment in between.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 19 ───────────────────────── */
  {
    id: 'g19', title: 'How a team works',
    lessons: [
      {
        id: 'g19l1', title: 'Rules for main', blurb: 'Protected branches, pull requests from the terminal, and code owners',
        steps: [
          { t: 'learn', h: 'Main says no', oops: true,
            md: 'On this team’s repository, main is protected. On GitHub that’s set under the repository’s Settings, with a branch protection rule or a ruleset: changes must arrive through a pull request, and a pull request needs an approving review before it can be merged.\n\nA push straight to main is turned away. A ruleset applies to everyone it doesn’t name as an exception; a branch protection rule lets the repository’s administrators past, unless it’s set not to.',
            setup: G5_TEAM, code: `echo "Tea 2" > prices.txt\necho "Toast 1" >> prices.txt\ngit commit -am "Fix the price of tea"\ngit push` },
          { t: 'choice', q: 'Why does GitHub turn that push away?',
            opts: ['main is protected, so changes must come through a pull request', 'The commit has a mistake in it that GitHub has spotted', 'You need to pull first, because main has moved on', 'Nobody is allowed to change `prices.txt` on GitHub'], a: 0,
            why: 'The rule is about the route, not the change. The same commit is welcome on a branch of its own, offered in a pull request.' },
          { t: 'learn', h: 'Through the front door',
            md: 'Put the change on a branch and push that. `gh pr create` then opens the pull request without leaving the terminal: `--title` and `--body` give it a title and a description. It prints the pull request’s address.',
            setup: G5_TEAM, code: G5_TEA + '\n' + G5_PR },
          { t: 'learn', h: 'Who is asked to review',
            md: 'A file called `CODEOWNERS`, here in `.github`, says who looks after what: a pattern, then the people. GitHub asks them to review any pull request that changes their files. When several lines match a file, the last one wins.\n\n`gh pr view` shows the pull request, and who has been asked.',
            setup: G5_ASKED, code: `cat .github/CODEOWNERS\ngh pr view` },
          { t: 'choice', q: 'With this `CODEOWNERS`, who is asked to review a change to `prices.txt`?', code: `*            @grace\nprices.txt   @alan`,
            opts: ['Only alan, because the last line that matches wins', 'Only grace, because her line matches every file', 'Both grace and alan, since both lines match it', 'Nobody, until somebody chooses reviewers by hand'], a: 0,
            why: 'Both lines match `prices.txt`, and the later one wins. That’s why the catch-all line goes first, and the more particular ones after it.' },
          { t: 'learn', h: 'Not yet', oops: true,
            md: 'The pull request is open, and nobody has approved it, so the rule on main still says no. `gh pr merge` needs a way to merge, here `--squash`, and is refused all the same.',
            setup: G5_ASKED, code: `gh pr merge --squash` },
          { t: 'learn', h: 'Approved',
            md: 'Alan has read the change and approved it. Now `gh pr view` shows his approval, and the merge goes through. A teammate’s approval is the second pair of eyes the rule was asking for.\n\nOn GitHub a repository can also require a review from the code owners in particular, and passing checks, before the merge button works.',
            setup: G5_OKAYED, code: `gh pr view\ngh pr merge --squash` },
          { t: 'blank', q: 'Open a pull request with a title and a description', setup: G5_TEAM + '\n' + G5_TEA, code: `gh pr create ___ "Fix the price of tea" --body "Tea is 2."`, gaps: ['--title'],
            opts: ['--title', '--name', '-m', '--subject'],
            why: '`--title` and `--body`. Without both, gh would ask for them, and in a script it stops and says so.' },
          { t: 'code', q: 'main is protected. Put scones on the menu through the front door: on a branch called scones, add `Scones` to the end of `menu.txt`, commit it as “Add scones”, push the branch, and open a pull request titled “Add scones”, with a description of your choice.', setup: G5_TEAM, starter: ``,
            nudge: 'Branch, change, commit, push with `-u`, and then `gh pr create` with `--title` and `--body`.',
            hint: '`git switch -c scones`, `echo "Scones" >> menu.txt`, `git commit -am "Add scones"`, `git push -u origin scones`, `gh pr create --title "Add scones" --body "For the menu."`.',
            sol: `git switch -c scones\necho "Scones" >> menu.txt\ngit commit -am "Add scones"\ngit push -u origin scones\ngh pr create --title "Add scones" --body "For the menu."` },
          { t: 'code', q: 'This repository has no code owners yet. On a branch called owners, write `.github/CODEOWNERS` so that grace owns everything and alan owns `prices.txt`: two lines, `* @grace` then `prices.txt @alan`. Commit it as “Add code owners”, push the branch, and open a pull request with the same title.', setup: G5_PLAIN, starter: ``,
            nudge: 'Write the file with `cat > … << \'EOF\'`, the catch-all line first. Then add, commit, push and `gh pr create`.',
            hint: '`git switch -c owners`, `mkdir -p .github`, `cat > .github/CODEOWNERS << \'EOF\'`, the two lines, `EOF`, then `git add .`, `git commit -m "Add code owners"`, `git push -u origin owners`, `gh pr create --title "Add code owners" --body "Owners."`.',
            sol: `git switch -c owners\nmkdir -p .github\ncat > .github/CODEOWNERS << 'EOF'\n* @grace\nprices.txt @alan\nEOF\ngit add .\ngit commit -m "Add code owners"\ngit push -u origin owners\ngh pr create --title "Add code owners" --body "Owners."` }
        ]
      },
      {
        id: 'g19l2', title: 'Merge, squash or rebase', blurb: 'Three ways to merge, messages a program can read, and a changelog',
        steps: [
          { t: 'learn', h: 'Three ways in',
            md: 'This pull request has two commits, and both code owners have approved it. GitHub can merge it in three ways, and `gh pr merge` names them: `--merge`, `--squash` and `--rebase`. Each leaves main with a different shape of history. The next three cards try each one on the same pull request.',
            setup: G5_SCONES, code: `gh pr view` },
          { t: 'learn', h: 'A merge commit',
            md: '`--merge` keeps both commits and adds a merge commit that joins the branch to main. Everything is kept, and the history has a fork and a join in it.',
            setup: G5_SCONES, code: `gh pr merge --merge\ngit switch main\ngit pull\ngit log --oneline` },
          { t: 'learn', h: 'Squash and merge',
            md: '`--squash` turns the whole pull request into one new commit on main. With more than one commit, its message is the pull request’s title, with its number after it. main reads as one commit per change.',
            setup: G5_SCONES, code: `gh pr merge --squash\ngit switch main\ngit pull\ngit log --oneline` },
          { t: 'learn', h: 'Rebase and merge',
            md: '`--rebase` replays each commit onto main, one after another, with no merge commit. They’re new commits with new IDs, so the commits on your own copy of the branch aren’t the ones on main.',
            setup: G5_SCONES, code: `gh pr merge --rebase\ngit switch main\ngit pull\ngit log --oneline` },
          { t: 'choice', q: 'Which way leaves one commit on main for the whole pull request?',
            opts: ['Squash and merge', 'Create a merge commit', 'Rebase and merge', 'All three of them do'], a: 0,
            why: 'A squash folds everything into one commit. A merge commit adds one, and keeps the branch’s commits too; a rebase keeps them all, replayed.' },
          { t: 'choice', q: 'A repository’s rules require a linear history. Which way of merging won’t be allowed?',
            opts: ['A merge commit, which joins two lines of history', 'Squash and merge, which makes one new commit', 'Rebase and merge, which replays the commits', 'None: linear history is about pushes, not merges'], a: 0,
            why: 'A linear history is one straight line, with no commit that has two parents. Squash and rebase both keep the line straight.' },
          { t: 'learn', h: 'Messages a program can read',
            md: 'Conventional Commits is a common way of writing messages: a type, a colon, then what changed. `feat:` adds something, `fix:` mends something, `docs:` changes only the documentation, and `chore:` is housekeeping. A `!` after the type, as in `feat!:`, marks a change that breaks something.\n\nThe types match semantic versioning from Level 4: a fix is a patch, a feature is a minor version, and a breaking change is a major one. When a team squashes, the pull request’s title becomes the message, so the title is where the type goes.',
            setup: G5_CONV, code: `git log --oneline v1.0..main` },
          { t: 'choice', q: 'Version 1.4.2 is out. Since then, the commits are a `fix:` and a `feat:`, and nothing breaks. What’s the next version?', mono: true,
            opts: ['1.5.0', '1.4.3', '2.0.0', '1.4.4'], a: 0,
            why: 'The biggest kind of change decides. A feature raises the minor number, and the patch goes back to 0.' },
          { t: 'learn', h: 'A changelog from the log',
            md: '`--grep` takes a pattern, and `^` means the start of the message, so `--grep="^feat"` keeps the commits whose message starts with feat. With a range and a format, that’s a changelog: what changed since the last release, sorted by kind.',
            setup: G5_CONV, code: `git log v1.0..main --grep="^feat" --format="- %s"\ngit log v1.0..main --grep="^fix" --format="- %s"` },
          { t: 'code', q: 'Squash and merge pull request 1, and delete its branch, both here and on GitHub.', setup: G5_SCONES, starter: ``,
            nudge: '`gh pr merge`, with the way of merging and the option that deletes the branch afterwards.',
            hint: '`gh pr merge 1 --squash --delete-branch`.',
            sol: `gh pr merge 1 --squash --delete-branch` },
          { t: 'code', q: 'Write `CHANGELOG.md` for the next release: a line `## Features`, the feat commits since `v1.0` as lines that start “- ”, then a line `## Fixes` and the fix commits the same way.', setup: G5_CONV, starter: ``,
            nudge: '`echo` writes the headings, and `git log` with a range, `--grep` and `--format` writes the lines. `>` starts the file, and `>>` adds to it.',
            hint: '`echo "## Features" > CHANGELOG.md`, `git log v1.0..main --grep="^feat" --format="- %s" >> CHANGELOG.md`, then the same for `## Fixes` and `^fix`.',
            sol: G5_LOG }
        ]
      },
      {
        id: 'g19l3', title: 'Build: a change through the front door', blurb: 'Three stages: a branch, a pull request, and a squash', build: true,
        steps: [
          { t: 'learn', h: 'The team’s way',
            md: 'The tea price is wrong again, and main is protected. This build takes the fix the way the team works: a branch with a conventional message, a pull request that asks the code owner, and a squash merge once it’s approved. Alan looks after `prices.txt`, and he’s quick.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: G5_FRONT, code: `cat prices.txt\ncat .github/CODEOWNERS` },
          { t: 'code', q: 'Stage 1. On a branch called fix-tea, make `prices.txt` `Tea 2` then `Toast 1`. Commit it as “fix: correct the price of tea”, and push the branch.', setup: G5_FRONT, starter: ``,
            nudge: 'Branch, two `echo` lines, a commit, and a first push with `-u`.',
            hint: '`git switch -c fix-tea`, `echo "Tea 2" > prices.txt`, `echo "Toast 1" >> prices.txt`, `git commit -am "fix: correct the price of tea"`, `git push -u origin fix-tea`.',
            sol: G5_F1 },
          { t: 'code', carry: true, q: 'Stage 2. Open a pull request titled “fix: correct the price of tea”, with a line of description, and look at it to see who was asked to review.', setup: G5_FRONT,
            starter: G5_F1 + `\n`,
            must: [[/gh\s+pr\s+view/, 'Look at it with `gh pr view`.']],
            nudge: '`gh pr create` with `--title` and `--body`, then `gh pr view`.',
            hint: '`gh pr create --title "fix: correct the price of tea" --body "Tea is 2."`, then `gh pr view`.',
            sol: G5_F2 },
          { t: 'code', carry: true, q: 'Stage 3. Alan has approved it. Squash and merge it, deleting the branch, then show the newest commit on main, on one line.', setup: G5_FRONT,
            starter: G5_F2 + `\n`,
            must: [[/--squash/, 'Merge it with `--squash`.']],
            nudge: '`gh pr merge` with `--squash` and `--delete-branch` takes you back to main. Then a one-line log of one commit.',
            hint: '`gh pr merge --squash --delete-branch`, then `git log --oneline -n 1`.',
            sol: G5_F3,
            why: 'One commit on main, named in the team’s style, with the pull request’s number after it, reviewed by the person who looks after that file. Nobody had to be trusted not to push to main, because nobody could.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 20 ───────────────────────── */
  {
    id: 'g20', title: 'Hooks and signed work',
    lessons: [
      {
        id: 'g20l1', title: 'Hooks', blurb: 'Scripts that run before a commit, and can stop it',
        steps: [
          { t: 'learn', h: 'Scripts Git runs for you',
            md: 'A hook is a script that Git runs at a moment of its own. They live in `.git/hooks`, named after the moment. `pre-commit` runs just before each commit is made, and if it finishes with an error, there’s no commit.\n\nThis one asks Git for the staged changes, `git diff --cached`, and looks for a line being added, marked with `+`, that begins with `password`. `chmod +x` lets it run.',
            setup: G5_HK, code: G5_PRE + `\nchmod +x .git/hooks/pre-commit\necho "password=hunter2" >> settings.txt\ngit commit -am "Add a password"\ngit log --oneline` },
          { t: 'learn', h: 'Clean work goes through',
            md: 'The hook runs before every commit, and says nothing unless it finds something. A commit with no password in it is made as usual.',
            setup: G5_HOOKED, code: `echo "sound=on" >> settings.txt\ngit commit -am "Turn the sound on"\ngit log --oneline` },
          { t: 'choice', q: 'What makes a pre-commit hook stop a commit?',
            opts: ['It finishes with an exit code other than 0', 'It prints a message containing “error”', 'It deletes the files that are staged', 'It runs for longer than a few seconds'], a: 0,
            why: '`exit 1`, or any command that fails at the end, stops the commit. What the hook prints is only for you to read.' },
          { t: 'learn', h: 'A hook that can’t run', oops: true,
            md: 'Without `chmod +x`, Git won’t run the script. It says so, and makes the commit anyway, so the check you meant to have isn’t there.',
            setup: G5_HK, code: G5_PRE + `\necho "password=hunter2" >> settings.txt\ngit commit -am "Add a password"` },
          { t: 'learn', h: 'Checking the message',
            md: '`commit-msg` runs once the message is written. Git hands it the name of a file holding the message, as `$1`, and the hook can turn the message down.\n\nThis one asks for a Conventional Commits type at the start.',
            setup: G5_HK, code: G5_MSG + `\nchmod +x .git/hooks/commit-msg\necho "sound=on" >> settings.txt\ngit commit -am "stuff"\ngit commit -am "feat: turn the sound on"` },
          { t: 'learn', h: 'A safety net, not a lock',
            md: '`git commit --no-verify` skips both hooks. And `.git` isn’t part of what’s committed, so hooks aren’t pushed or cloned: each person has their own.\n\nSo a hook is a help to you, and not a rule for the team. Rules for the team live on GitHub: checks on every push, and protected branches.',
            setup: G5_HOOKED, code: `echo "password=x" >> settings.txt\ngit commit --no-verify -am "Skip the hook"\ngit log --oneline -n 1` },
          { t: 'learn', h: 'Hooks the whole team can have',
            md: 'To share hooks, commit them in a folder of the project, often called `.githooks`. Each person then runs `git config core.hooksPath .githooks` once, and Git runs the hooks from there, the same for everybody.',
            setup: G5_HK, code: `mkdir -p .githooks\n` + G5_PRE.replace('.git/hooks/', '.githooks/') + `\nchmod +x .githooks/pre-commit\ngit add .githooks\ngit commit -m "chore: share a pre-commit hook"\ngit config core.hooksPath .githooks\necho "password=x" >> settings.txt\ngit commit -am "Add a password"` },
          { t: 'blank', q: 'Let Git run the hook', setup: G5_HK, code: G5_PRE + `\nchmod ___ .git/hooks/pre-commit`, gaps: ['+x'],
            opts: ['+x', '-x', '+w', '+r'],
            why: '`+x` makes the file executable. Git skips a hook that isn’t.' },
          { t: 'code', q: 'Add a pre-commit hook, at `.git/hooks/pre-commit`, that stops any commit adding a line that starts with `password`, and make it executable.', setup: G5_HK, starter: ``,
            verify: [G5_TRY_PW, G5_TRY_OK],
            nudge: 'Write it with `cat > … << \'EOF\'`: `#!/bin/sh`, then an `if` that pipes `git diff --cached` into `grep -q "^+password"`, and `exit 1` inside. Then `chmod +x`.',
            hint: 'The lines are `#!/bin/sh`, `if git diff --cached | grep -q "^+password"; then`, `  echo "Stop: that adds a password."`, `  exit 1`, `fi`. Then `chmod +x .git/hooks/pre-commit`.',
            sol: G5_PRE + `\nchmod +x .git/hooks/pre-commit` },
          { t: 'code', q: 'Add a commit-msg hook that turns down any message that doesn’t start with `feat:`, `fix:`, `docs:` or `chore:`. Make it executable, then commit the staged change as “feat: turn the sound on”.', setup: G5_HK + '\necho "sound=on" >> settings.txt\ngit add .', starter: ``,
            verify: [G5_TRY_BAD, G5_TRY_GOOD],
            nudge: 'The message is in the file named by `$1`. `grep -qE` with the pattern `^(feat|fix|docs|chore): ` tells you whether it starts right, and `!` turns that round.',
            hint: 'The lines are `#!/bin/sh`, `if ! grep -qE "^(feat|fix|docs|chore): " "$1"; then`, `  echo "Start with a type, such as fix:"`, `  exit 1`, `fi`. Then `chmod +x .git/hooks/commit-msg`, and `git commit -m "feat: turn the sound on"`.',
            sol: G5_MSG + `\nchmod +x .git/hooks/commit-msg\ngit commit -m "feat: turn the sound on"` }
        ]
      },
      {
        id: 'g20l2', title: 'Signed commits', blurb: 'Prove a commit is yours, and what Verified means',
        steps: [
          { t: 'learn', h: 'A name is only a setting',
            md: 'Git takes the author of a commit from `user.name` and `user.email`, which anybody can set to anything. Here a commit claims to be from Grace Hopper, and Git has no way to know otherwise. On GitHub it would even show her picture, because the email matches her account.\n\nA signature is what proves who made a commit.',
            setup: G5_SIGN, code: `git config user.name "Grace Hopper"\ngit config user.email grace@example.com\necho "Toast 1" >> menu.txt\ngit commit -am "Add toast"\ngit log -n 1` },
          { t: 'learn', h: 'A key you already have',
            md: 'Git can sign with the same kind of SSH key you may already use to reach GitHub. This practice computer has one, made with `ssh-keygen` as in the Linux course. The file ending in `.pub` is the public half, which is safe to share. The private half never leaves the computer.',
            setup: G5_SIGN, code: `cat ~/.ssh/id_ed25519.pub` },
          { t: 'learn', h: 'Signing a commit',
            md: 'Two settings: `gpg.format ssh`, because Git signs with GPG unless told otherwise, and `user.signingkey`, the key to sign with. Then `-S` signs the commit.\n\n`git log --show-signature` checks each signature. Checking needs a list of whose key is whose, a file named by `gpg.ssh.allowedSignersFile`, and this computer has one already, with your key in it.',
            setup: G5_SIGN, code: G5_SIGNON + `\necho "Toast 1" >> menu.txt\ngit commit -S -am "Add toast"\ngit log --show-signature -n 1` },
          { t: 'choice', q: 'What does the `-S` in `git commit -S` do?',
            opts: ['Signs the commit with your key, so it can be checked', 'Stages every changed file before committing', 'Squashes the commit into the one before it', 'Skips the hooks, as `--no-verify` does'], a: 0,
            why: 'A capital S signs. Anybody can check the signature with your public key, and nobody without your private key can make one.' },
          { t: 'learn', h: 'Forgot the format', oops: true,
            md: 'Without `gpg.format ssh`, Git hands the job to GPG, which has no key here, and the commit isn’t made at all.',
            setup: G5_SIGN, code: `git config user.signingkey ~/.ssh/id_ed25519.pub\necho "Toast 1" >> menu.txt\ngit commit -S -am "Add toast"` },
          { t: 'learn', h: 'Every commit, without asking',
            md: '`commit.gpgsign true` signs every commit, with no `-S` to remember. In `--format`, `%G?` shows each commit’s signature: G for a good one, and N for none.',
            setup: G5_SIGN, code: G5_SIGNON + `\ngit config commit.gpgsign true\necho "Toast 1" >> menu.txt\ngit commit -am "Add toast"\ngit log --format="%h %G? %s"` },
          { t: 'learn', h: 'Verified on GitHub',
            md: 'GitHub marks a signed commit Verified when it can check the signature itself. For that, add your public key on github.com, in Settings, under SSH and GPG keys, as a key of the type Signing Key. A key added only for logging in isn’t used to check signatures. The email on the commit must also be a verified email of your account.\n\nCommits GitHub makes itself, such as edits on the website, and the merge commits and squashes its buttons make, are signed by GitHub and show as Verified too. A repository can require signed commits on a protected branch, and vigilant mode in your settings marks your unsigned commits Unverified.' },
          { t: 'choice', q: 'Your signed commits show as Unverified on GitHub. What’s the likeliest reason?',
            opts: ['The key was added to GitHub for logging in, not as a signing key', 'The commits were pushed with `git push` and not with `gh`', 'GitHub only verifies commits made on its website', 'Signed commits must be merged before they’re verified'], a: 0,
            why: 'An SSH key on GitHub has a type. To check signatures, it has to be added as a Signing Key, and the commit’s email has to be one of your verified addresses.' },
          { t: 'blank', q: 'Tell Git to sign with SSH keys', setup: G5_SIGN, code: `git config gpg.format ___\ngit config user.signingkey ~/.ssh/id_ed25519.pub`, gaps: ['ssh'],
            opts: ['ssh', 'gpg', 'key', 'sign'],
            why: 'The default format is openpgp, which means GPG. `ssh` uses your SSH key, and `x509` a certificate.' },
          { t: 'type', q: 'Type the command that makes this repository sign every commit.', answers: ['git config commit.gpgsign true'],
            why: 'With `--global`, it would be every repository on the computer.' },
          { t: 'code', q: 'Set this repository up to sign with your SSH key: `gpg.format` is ssh, and `user.signingkey` is `~/.ssh/id_ed25519.pub`. Then add `Toast 1` to `menu.txt` and commit it, signed, as “Add toast”.', setup: G5_SIGN, starter: ``,
            nudge: 'Two `git config` lines, the change, then `git commit -S`.',
            hint: '`git config gpg.format ssh`, `git config user.signingkey ~/.ssh/id_ed25519.pub`, `echo "Toast 1" >> menu.txt`, `git commit -S -am "Add toast"`.',
            sol: G5_SIGNON + `\necho "Toast 1" >> menu.txt\ngit commit -S -am "Add toast"` },
          { t: 'fix', q: 'Every commit here should be signed, but this one fails. Fix it.', setup: G5_SIGN,
            starter: `git config user.signingkey ~/.ssh/id_ed25519.pub\ngit config commit.gpgsign true\necho "Toast 1" >> menu.txt\ngit commit -am "Add toast"`,
            nudge: 'Read the error: GPG was asked to sign. Which setting tells Git to use the SSH key?',
            hint: 'Add `git config gpg.format ssh` before the commit.',
            sol: `git config gpg.format ssh\ngit config user.signingkey ~/.ssh/id_ed25519.pub\ngit config commit.gpgsign true\necho "Toast 1" >> menu.txt\ngit commit -am "Add toast"` }
        ]
      },
      {
        id: 'g20l3', title: 'Build: guard rails for a project', blurb: 'Three stages: a shared hook, a message check, and signed commits', build: true,
        steps: [
          { t: 'learn', h: 'Guard rails',
            md: 'This build gives a project the habits of a careful team: a hook everybody shares that stops a password being committed, a hook that keeps messages in the Conventional Commits style, and signed commits from now on.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: G5_GUARD, code: `cat settings.txt\ngit log --oneline` },
          { t: 'code', q: 'Stage 1. Write `.githooks/pre-commit`, which stops any commit adding a line that starts with `password`. Make it executable, commit it as “chore: share a pre-commit hook”, then turn shared hooks on with `core.hooksPath`.', setup: G5_GUARD, starter: `mkdir -p .githooks\n`,
            verify: [G5_TRY_PW, G5_TRY_OK],
            nudge: 'The same hook as in the lesson, in `.githooks`. Commit it before you turn it on, then `git config core.hooksPath .githooks`.',
            hint: '`cat > .githooks/pre-commit << \'EOF\'` with the hook’s lines, `EOF`, `chmod +x .githooks/pre-commit`, `git add .githooks`, `git commit -m "chore: share a pre-commit hook"`, `git config core.hooksPath .githooks`.',
            sol: G5_G1 },
          { t: 'code', carry: true, q: 'Stage 2. Add `.githooks/commit-msg`, which turns down a message that doesn’t start with `feat:`, `fix:`, `docs:` or `chore:`. Make it executable and commit it as “chore: check commit messages”.', setup: G5_GUARD,
            starter: G5_G1 + `\n`,
            verify: [G5_TRY_BAD, G5_TRY_GOOD],
            nudge: 'The message hook from the lesson, in `.githooks`. Its own commit is checked by it, and “chore:” passes.',
            hint: '`cat > .githooks/commit-msg << \'EOF\'` with the hook’s lines, `EOF`, `chmod +x .githooks/commit-msg`, `git add .githooks`, `git commit -m "chore: check commit messages"`.',
            sol: G5_G2 },
          { t: 'code', carry: true, q: 'Stage 3. For this repository, set `gpg.format` to ssh, `user.signingkey` to `~/.ssh/id_ed25519.pub` and `commit.gpgsign` to true. Add `sound=on` to `settings.txt`, commit it as “feat: turn the sound on”, and show the last two commits as `%h %G? %s`.', setup: G5_GUARD,
            starter: G5_G2 + `\n`,
            must: [[/%G\?/, 'Show the signatures with `--format="%h %G? %s"`.']],
            nudge: 'Three `git config` lines, then the change and an ordinary commit: it’s signed without `-S`.',
            hint: '`git config gpg.format ssh`, `git config user.signingkey ~/.ssh/id_ed25519.pub`, `git config commit.gpgsign true`, `echo "sound=on" >> settings.txt`, `git commit -am "feat: turn the sound on"`, `git log --format="%h %G? %s" -n 2`.',
            sol: G5_G3,
            why: 'That completes Level 5, and the Git & GitHub course. Hooks catch mistakes before they’re made, conventional messages write the changelog, and signatures prove each commit is yours. From your first `git init` to a project with guard rails, you’ve used the tools that teams depend on every day.' }
        ]
      }
    ]
  }
);
