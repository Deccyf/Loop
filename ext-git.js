/* Git & GitHub, Level 2 (units 5 to 8). Uses the same pretend terminal as Level 1, which now also knows
   .gitignore, commit --amend, tag, show, stash, revert, reset, rebase, cherry-pick and merge --abort. */
var G2_LOG = GIT_ONE + '\necho "error at 9am" > debug.log';
var G2_TYPO = GIT_ONE + '\necho "Jam" >> menu.txt\ngit commit -am "Add jsm"';
var G2_RB = GIT_ONE + '\ngit switch -c drinks\necho "Cola" > drinks.txt\ngit add .\ngit commit -m "Add cola"\ngit switch main\necho "Jam" >> menu.txt\ngit commit -am "Add jam"\ngit switch drinks';
var G2_CP = GIT_ONE + '\ngit switch -c experiments\necho "Tea 3" > prices.txt\ngit add .\ngit commit -m "Fix the tea price"\necho "Glitter" > ideas.txt\ngit add .\ngit commit -m "Try glitter"\ngit switch main';
var G2_BEHIND = GIT_CLONED + '\n!teammate ' + GIT_URL + ' "Add scones" cakes.txt "Scones"';
var G2_MERGED = GIT_CLONED + '\ngit switch -c cakes\necho "Scones" > cakes.txt\ngit add .\ngit commit -m "Add cakes"\ngit switch main\ngit merge cakes\ngit push';
var G2_MESS = GIT_ONE + '\necho "error at 9am" > debug.log\necho "Jam" >> menu.txt\ngit add .\ngit commit -m "Add jsm"';
var G2_MESS2 = GIT_ONE + '\necho "error at 9am" > debug.log\necho "Jam" >> menu.txt\ngit add .\ngit commit -m "Add jam"';
var G2_MESS3 = G2_MESS2 + '\ngit rm --cached debug.log\necho "*.log" > .gitignore\ngit add .\ngit commit -m "Stop tracking logs"\necho "Soup" >> menu.txt\ngit commit -am "Add soup"';
var G2_SHIP1 = GIT_CLONED + '\ngit switch -c specials\necho "Soup of the day" > specials.txt\ngit add .\ngit commit -m "Add specials"';
var G2_SHIP2 = G2_SHIP1 + '\n!teammate ' + GIT_URL + ' "Add scones" cakes.txt "Scones"';
var G2_SHIP3 = G2_SHIP2 + '\ngit switch main\ngit pull\ngit switch specials\ngit rebase main';
COURSE_GIT.units.push(
  /* ───────────────────────── Unit 5 ───────────────────────── */
  {
    id: 'g5', title: 'A tidy history',
    lessons: [
      {
        id: 'g5l1', title: 'Ignoring files', blurb: 'Keep secrets and clutter out',
        steps: [
          { t: 'learn', h: 'Not everything belongs in a repository',
            md: 'Some files should never be committed: passwords and keys, files that your tools generate, and logs. A file called `.gitignore` lists the names Git should leave alone.\n\nOnce a name is in it, Git stops mentioning that file.',
            setup: G2_LOG, code: `git status\necho "debug.log" > .gitignore\ngit status` },
          { t: 'choice', q: 'Which of these belongs in `.gitignore`?',
            opts: ['A file of passwords and keys', 'The project’s README', 'The source code', 'The list of commits'], a: 0,
            why: 'A repository is copied to everyone who clones it, so a secret that’s committed is a secret that’s shared.' },
          { t: 'learn', h: 'Patterns',
            md: 'A star matches anything, so `*.log` ignores every file whose name ends in .log.\n\nThe `.gitignore` file itself is committed like any other file. That way everyone on the project ignores the same things.',
            setup: G2_LOG + '\necho "slow at 10am" > speed.log', code: `echo "*.log" > .gitignore\ngit status\ngit add .\ngit commit -m "Ignore log files"` },
          { t: 'blank', q: 'Ignore every file ending in .tmp', code: `echo "___" > .gitignore`, gaps: ['*.tmp'],
            opts: ['*.tmp', 'tmp', 'all.tmp', '.tmp.*'],
            why: 'The star stands for any name, and the rest has to match exactly.' },
          { t: 'learn', h: 'Already committed?',
            md: 'Ignoring only affects files Git isn’t tracking yet. If a file was committed by mistake, adding it to `.gitignore` changes nothing until you tell Git to stop tracking it.\n\n`git rm --cached` does that. It removes the file from the repository and leaves your own copy on the disk.',
            setup: G2_LOG + '\ngit add .\ngit commit -m "Add a log by mistake"', code: `git rm --cached debug.log\necho "debug.log" > .gitignore\ngit add .\ngit commit -m "Stop tracking the log"\nls` },
          { t: 'choice', q: 'A password was committed and pushed last week. Besides removing the file, what must you do?',
            opts: ['Change the password, because it’s in the history for good', 'Nothing: removing the file removes it everywhere', 'Rename the repository', 'List the file in .gitignore twice'], a: 0,
            why: 'Old commits still hold the file, and anyone who cloned the repository has a copy. Treat a committed secret as leaked.' },
          { t: 'code', q: 'This project has a file of secrets, keys.env, which must never be committed. Make a .gitignore that holds the name keys.env, and commit it with the message Ignore secrets.',
            setup: GIT_ONE + '\necho "KEY=abc123" > keys.env', starter: ``,
            hint: '`echo "keys.env" > .gitignore`, then `git add .` and `git commit -m "Ignore secrets"`.',
            sol: `echo "keys.env" > .gitignore\ngit add .\ngit commit -m "Ignore secrets"` }
        ]
      },
      {
        id: 'g5l2', title: 'Better commits', blurb: 'Messages, amending and looking inside',
        steps: [
          { t: 'learn', h: 'A history people can read',
            md: 'A project’s history is read far more often than it’s written: by teammates, and by you in six months. `git log --oneline` shows it at one line per commit.',
            setup: GIT_TWO, code: `git log --oneline` },
          { t: 'learn', h: 'What makes a good commit',
            md: 'A good message says what the commit does, in a few words, as an instruction: Add jam to the menu. Fix the price of tea. Not “stuff”, and not “changes”.\n\nA good commit also does one thing. Then it can be understood by itself, and undone by itself.' },
          { t: 'choice', q: 'Which is the best commit message?',
            opts: ['Fix the total on the receipt page', 'fixed stuff on the page', 'Changes from this afternoon', 'final version 2 (really final)'], a: 0,
            why: 'It says what changed and where. The others will mean nothing to anyone in a month.' },
          { t: 'learn', h: 'Fixing the last commit',
            md: 'A typing mistake in the message, or a file you forgot? `git commit --amend` replaces the last commit with a corrected one.',
            setup: G2_TYPO, code: `git log --oneline\ngit commit --amend -m "Add jam"\ngit log --oneline` },
          { t: 'choice', q: 'When is it safe to amend a commit?',
            opts: ['Before it has been pushed', 'At any time at all', 'Only after it has been merged', 'Only on the main branch'], a: 0,
            why: 'Amending makes a new commit with a new ID. If other people already have the old one, their history and yours no longer match.' },
          { t: 'learn', h: 'Looking inside a commit',
            md: '`git show` prints one commit in full: its message, and exactly what it changed. Lines that start with a plus were added, and lines with a minus were removed.',
            setup: GIT_TWO, code: `git show` },
          { t: 'code', q: 'The last commit’s message has a typing mistake: it says Add jsm. Replace it with a commit whose message is Add jam.',
            setup: G2_TYPO, starter: ``,
            hint: '`git commit --amend -m "Add jam"`.',
            sol: `git commit --amend -m "Add jam"` }
        ]
      },
      {
        id: 'g5l3', title: 'Tags', blurb: 'Mark a release',
        steps: [
          { t: 'learn', h: 'A name that stays put',
            md: 'A branch moves on every time you commit. A tag doesn’t. It’s a permanent name for one commit, and it’s how releases are marked: v1.0 is the exact code that went out.',
            setup: GIT_TWO, code: `git tag v1.0\ngit tag\ngit log --oneline` },
          { t: 'choice', q: 'How does a tag differ from a branch?',
            opts: ['A tag stays on one commit, and a branch moves with each new one', 'A tag can’t be seen by your teammates on GitHub', 'A tag holds a copy of every file', 'A tag is deleted when it’s merged'], a: 0,
            why: 'Both are names for a commit. Only the branch moves.' },
          { t: 'learn', h: 'Version numbers',
            md: 'Many projects number their releases in three parts: major, minor and patch, as in 2.3.1.\n\nRaise the last number for a bug fix. Raise the middle one for a new feature that breaks nothing. Raise the first when a change will break things for people who rely on the old behaviour.' },
          { t: 'choice', q: 'Version 2.3.1 gets a small bug fix and nothing else. What’s the next version?', mono: true,
            opts: ['2.3.2', '2.4.0', '3.0.0', '2.3.1.1'], a: 0,
            why: 'A fix raises the last number, the patch.' },
          { t: 'choice', q: 'Version 2.3.1 gains a new feature that breaks nothing. What’s the next version?', mono: true,
            opts: ['2.4.0', '2.3.2', '3.0.0', '2.4.1'], a: 0,
            why: 'A feature raises the middle number, and the patch number goes back to zero.' },
          { t: 'learn', h: 'Naming an earlier commit',
            md: 'HEAD means the commit you’re on. `HEAD~1` means the one before it, and `HEAD~2` the one before that. A tag can be put on any of them.',
            setup: GIT_TWO, code: `git tag v0.9 HEAD~1\ngit log --oneline` },
          { t: 'code', q: 'This project is ready for its first release. Tag the latest commit v1.0.',
            setup: GIT_TWO, starter: ``,
            hint: '`git tag v1.0`.',
            sol: `git tag v1.0` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 6 ───────────────────────── */
  {
    id: 'g6', title: 'Undoing, properly',
    lessons: [
      {
        id: 'g6l1', title: 'Stash', blurb: 'Put work aside for a moment',
        steps: [
          { t: 'learn', h: 'Half-finished, and interrupted',
            md: 'You’re in the middle of a change, and something else needs doing now. The work isn’t ready to commit. `git stash` puts your uncommitted changes away and leaves the folder clean.',
            setup: GIT_TWO, code: `echo "Soup" >> menu.txt\ngit stash\ngit status\ncat menu.txt` },
          { t: 'learn', h: 'Bringing it back',
            md: '`git stash list` shows what’s been put away. `git stash pop` brings the newest one back and removes it from the list.',
            setup: GIT_TWO, code: `echo "Soup" >> menu.txt\ngit stash\ngit stash list\ngit stash pop\ncat menu.txt` },
          { t: 'choice', q: 'What does `git stash pop` do?',
            opts: ['Brings the stashed changes back, and takes them off the stash', 'Throws the stashed changes away for good', 'Commits the stashed changes to the branch', 'Lists everything that’s in the stash'], a: 0,
            why: 'Pop is apply followed by drop. The changes land back in your files, uncommitted, as they were.' },
          { t: 'learn', h: 'Why you need it',
            md: 'Git won’t let you switch branches if that would overwrite changes you haven’t saved. Stash first, switch, do the other job, come back and pop.',
            setup: GIT_SIDE, code: `echo "Soup" >> menu.txt\ngit switch drinks\ngit stash\ngit switch drinks\ngit switch main\ngit stash pop` },
          { t: 'blank', q: 'Bring the newest stashed changes back', code: `git stash ___`, gaps: ['pop'],
            opts: ['pop', 'list', 'back', 'undo'],
            why: '`pop` restores the changes and clears them from the stash.' },
          { t: 'choice', q: 'What kind of work is the stash for?',
            opts: ['Uncommitted changes you need out of the way for a while', 'Commits you want to delete from history', 'Files that should never be tracked by Git', 'Branches that have already been merged'], a: 0,
            why: 'It’s a short-term shelf. Anything you want to keep for long belongs in a commit on a branch.' },
          { t: 'code', q: 'You’ve started adding Soup to the menu on main, and a job has come up on the drinks branch. Stash your change. Switch to drinks, add Lemonade to the end of menu.txt and commit it with the message Add lemonade. Then switch back to main, and bring your change back.',
            setup: GIT_SIDE + '\necho "Soup" >> menu.txt', starter: ``,
            hint: '`git stash`, `git switch drinks`, `echo "Lemonade" >> menu.txt`, `git commit -am "Add lemonade"`, `git switch main`, then `git stash pop`.',
            sol: `git stash\ngit switch drinks\necho "Lemonade" >> menu.txt\ngit commit -am "Add lemonade"\ngit switch main\ngit stash pop` }
        ]
      },
      {
        id: 'g6l2', title: 'Revert and reset', blurb: 'Two ways to undo a commit',
        steps: [
          { t: 'learn', h: 'Undo by adding',
            md: '`git revert` makes a new commit that does the opposite of an earlier one. Nothing is erased: the history shows the mistake, and then the fix.\n\nThat makes it safe for commits other people already have.',
            setup: GIT_TWO, code: `git revert HEAD\ncat menu.txt\ngit log --oneline` },
          { t: 'choice', q: 'What does `git revert` do to the history?',
            opts: ['Adds a new commit that undoes an earlier one', 'Deletes the earlier commit', 'Moves the branch back by one commit', 'Hides the earlier commit from the log'], a: 0,
            why: 'The old commit stays where it is. A new one cancels it out.' },
          { t: 'learn', h: 'Undo by going back',
            md: '`git reset` moves the branch back to an earlier commit, as though the later ones had never happened.\n\nWith `--soft`, the changes from the dropped commits stay staged, ready to be committed again in a better way.',
            setup: GIT_TWO, code: `git reset --soft HEAD~1\ngit log --oneline\ngit status` },
          { t: 'learn', h: 'The dangerous one',
            md: 'With `--hard`, the changes are thrown away as well: the files go back to how they were at the earlier commit. Nothing asks whether you’re sure.',
            setup: GIT_TWO, code: `git reset --hard HEAD~1\ngit log --oneline\ncat menu.txt` },
          { t: 'choice', q: 'A bad commit was pushed yesterday, and teammates have pulled it. How should you undo it?',
            opts: ['With `git revert`, which adds a new commit', 'With `git reset --hard`, then a push', 'By amending the commit', 'By deleting the branch'], a: 0,
            why: 'Reset and amend rewrite history that others already have. Revert only adds to it, so everyone’s copy stays in step.' },
          { t: 'choice', q: 'What’s the difference between `reset --soft` and `reset --hard`?',
            opts: ['Soft keeps the changes staged, and hard throws them away', 'Soft undoes one commit, and hard undoes them all', 'Soft is for main, and hard is for other branches', 'Soft asks first, and hard doesn’t'], a: 0,
            why: 'Both move the branch back. Only `--hard` also wipes the work.' },
          { t: 'code', q: 'The last commit, Add jam, turned out to be a mistake, and it has already been shared. Undo it safely, with a new commit.',
            setup: GIT_TWO, starter: ``,
            mustNot: [[/\breset\b/, 'This commit has been shared, so don’t rewrite history with `reset`. Use `git revert`.']],
            hint: '`git revert HEAD`.',
            sol: `git revert HEAD` }
        ]
      },
      {
        id: 'g6l3', title: 'Build: tidy a messy repository', blurb: 'Three stages, three kinds of fix', build: true,
        steps: [
          { t: 'learn', h: 'Someone was in a hurry',
            md: 'You’ve inherited a repository with three problems: a commit message with a typing mistake, a log file that should never have been committed, and a commit that has to be undone.\n\nEach needs a different tool. It’s built in three stages, and each stage starts from where the last one finished.',
            setup: G2_MESS, code: `git log --oneline\nls` },
          { t: 'code', q: 'Stage 1. The last commit hasn’t been pushed, and its message says Add jsm. Replace it with a commit whose message is Add jam.',
            setup: G2_MESS, starter: ``,
            hint: '`git commit --amend -m "Add jam"`.',
            sol: `git commit --amend -m "Add jam"` },
          { t: 'code', q: 'Stage 2. That commit also included debug.log. Stop tracking it, make a .gitignore that holds *.log, and commit both changes with the message Stop tracking logs.',
            setup: G2_MESS2, starter: ``,
            hint: '`git rm --cached debug.log`, `echo "*.log" > .gitignore`, `git add .`, then `git commit -m "Stop tracking logs"`.',
            sol: `git rm --cached debug.log\necho "*.log" > .gitignore\ngit add .\ngit commit -m "Stop tracking logs"` },
          { t: 'code', q: 'Stage 3. The newest commit, Add soup, was a mistake, and this one has been shared. Undo it with a new commit. Then tag the result v1.0.',
            setup: G2_MESS3, starter: ``,
            mustNot: [[/\breset\b/, 'This commit has been shared, so don’t rewrite history with `reset`. Use `git revert`.']],
            hint: '`git revert HEAD`, then `git tag v1.0`.',
            sol: `git revert HEAD\ngit tag v1.0`,
            why: 'Amend for the unshared commit, revert for the shared one, and an ignore file so that it can’t happen again. Choosing the right kind of undo is most of working safely with Git.' }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 7 ───────────────────────── */
  {
    id: 'g7', title: 'Reshaping history',
    lessons: [
      {
        id: 'g7l1', title: 'Conflicts, calmly', blurb: 'Read them, fix them, or back out',
        steps: [
          { t: 'learn', h: 'Reading the markers',
            md: 'When two branches change the same lines, Git stops the merge and writes both versions into the file. Your branch’s version sits between `<<<<<<< HEAD` and `=======`. The other branch’s sits between `=======` and the `>>>>>>>` line.',
            setup: GIT_CLASH, code: `git merge hot\ncat menu.txt` },
          { t: 'choice', q: 'In a conflicted file, whose version comes straight after the `<<<<<<< HEAD` line?',
            opts: ['The branch you’re on', 'The branch being merged in', 'The commit both branches started from', 'Git’s own suggestion'], a: 0,
            why: 'HEAD is where you are. The incoming branch’s version follows the row of equals signs.' },
          { t: 'learn', h: 'Backing out',
            md: 'A conflict isn’t an emergency. If you’re not ready to deal with it, `git merge --abort` puts everything back exactly as it was before the merge began.',
            setup: GIT_CLASH, code: `git merge hot\ngit merge --abort\ngit status\ncat menu.txt` },
          { t: 'choice', q: 'What does `git merge --abort` do?',
            opts: ['Puts everything back as it was before the merge', 'Keeps your version of every file', 'Deletes the other branch', 'Finishes the merge without the clashing files'], a: 0,
            why: 'Nothing is lost on either branch. You can try the merge again whenever you like.' },
          { t: 'learn', h: 'Fixing it',
            md: 'To resolve a conflict, edit the file into the version you want, with the marker lines gone. Stage it, and commit. Here both drinks are kept.',
            setup: GIT_CLASH, code: `git merge hot\necho "Juice" > menu.txt\necho "Coffee" >> menu.txt\ngit add menu.txt\ngit commit -m "Merge hot"\ngit log --oneline` },
          { t: 'order', q: 'Put the steps for resolving a conflict in order.',
            lines: ['git merge hot', 'echo "Juice and coffee" > menu.txt', 'git add menu.txt', 'git commit -m "Merge hot"'],
            why: 'Merge, fix the file, stage it to say it’s resolved, and commit to finish the merge.' },
          { t: 'code', q: 'Merge the branch hot into main. It will clash. Resolve it so that menu.txt has Juice on its first line and Coffee on its second, and finish the merge with the message Merge hot.',
            setup: GIT_CLASH, starter: ``,
            hint: '`git merge hot`, then `echo "Juice" > menu.txt` and `echo "Coffee" >> menu.txt`. Stage the file, and `git commit -m "Merge hot"`.',
            sol: `git merge hot\necho "Juice" > menu.txt\necho "Coffee" >> menu.txt\ngit add menu.txt\ngit commit -m "Merge hot"` }
        ]
      },
      {
        id: 'g7l2', title: 'Rebase', blurb: 'Replay your work on top of the latest',
        steps: [
          { t: 'learn', h: 'Catching up without a merge commit',
            md: 'While you worked on the drinks branch, main moved on. A merge would join the two with a merge commit. `git rebase main` does something else: it lifts your commits off, moves to the tip of main, and replays them there.\n\nThe result is one straight line, as though you’d started from the newest main.',
            setup: G2_RB, code: `git log --oneline\ngit rebase main\ngit log --oneline` },
          { t: 'choice', q: 'What does `git rebase main` do with your branch’s commits?',
            opts: ['Replays them on top of main’s newest commit', 'Deletes them', 'Copies them onto main', 'Squashes them into one merge commit'], a: 0,
            why: 'Your branch ends up with everything main has, followed by your own commits. Main itself doesn’t change.' },
          { t: 'learn', h: 'The golden rule',
            md: 'Rebased commits are new commits. They make the same changes with the same messages, but they have new IDs, because what they’re built on has changed.\n\nSo never rebase commits that other people already have. Rebase your own unshared branch as often as you like.' },
          { t: 'choice', q: 'Which branch is safe to rebase?',
            opts: ['Your own branch, which nobody else has pulled', 'The shared main branch', 'A branch a teammate is also committing to', 'Any branch, as long as you push afterwards'], a: 0,
            why: 'Rebasing rewrites history. That’s harmless when the history is only yours, and chaos when others have copies.' },
          { t: 'learn', h: 'Then a clean merge',
            md: 'After a rebase, your branch sits directly ahead of main. Merging it is a fast-forward: main simply moves up, with no merge commit.',
            setup: G2_RB, code: `git rebase main\ngit switch main\ngit merge drinks\ngit log --oneline` },
          { t: 'choice', q: 'What does the history look like after a branch is rebased and then merged?',
            opts: ['One straight line of commits', 'Two lines joined by a merge commit', 'A single commit holding everything', 'Two separate histories'], a: 0,
            why: 'That tidiness is the reason people rebase. A merge keeps the true shape of events, and a rebase keeps the history easy to read.' },
          { t: 'code', q: 'The branch drinks was started before main’s latest commit. Rebase drinks onto main. Then switch to main, and merge drinks in.',
            setup: G2_RB, starter: ``,
            must: [[/\brebase\b/, 'Use `git rebase main` first, so that the merge is a fast-forward.']],
            hint: 'You start on drinks. `git rebase main`, `git switch main`, then `git merge drinks`.',
            sol: `git rebase main\ngit switch main\ngit merge drinks` }
        ]
      },
      {
        id: 'g7l3', title: 'Cherry-pick', blurb: 'Take one commit, and leave the rest',
        steps: [
          { t: 'learn', h: 'One commit from another branch',
            md: 'A branch of experiments holds one commit you want now, a fix, and another that isn’t ready. `git cherry-pick` copies a single commit onto the branch you’re on.\n\nA branch’s name means its newest commit. Add `~1` for the one before it.',
            setup: G2_CP, code: `git log --oneline experiments\ngit cherry-pick experiments~1\ngit log --oneline\nls` },
          { t: 'choice', q: 'What does `git cherry-pick` do?',
            opts: ['Copies one chosen commit onto the current branch', 'Merges a whole branch', 'Moves a branch to another commit', 'Deletes a commit from another branch'], a: 0,
            why: 'The original commit stays on its own branch. Yours gets a copy with the same change and message.' },
          { t: 'learn', h: 'Ways to name a commit',
            md: 'You can name a commit by the first few characters of its ID, as shown by `git log --oneline`. You can also count back from a name: `HEAD~2` is two commits before where you are, and `experiments~1` is one before the tip of experiments.',
            setup: G2_CP, code: `git show experiments~1` },
          { t: 'choice', q: 'What does `HEAD~2` mean?',
            opts: ['The commit two before the one you’re on', 'The second branch', 'The two newest commits together', 'Two commits ahead of where you are'], a: 0,
            why: 'The number after the tilde counts back through the history from HEAD.' },
          { t: 'choice', q: 'A bug fix was committed on a feature branch that isn’t ready to merge. How do you get only the fix onto main?',
            opts: ['Cherry-pick that one commit', 'Merge the whole branch', 'Rebase main onto the feature branch', 'Reset main to the feature branch'], a: 0,
            why: 'Merging or rebasing would bring the unfinished work too. Cherry-pick takes exactly one commit.' },
          { t: 'blank', q: 'Copy the commit before the tip of experiments onto this branch', code: `git ___ experiments~1`, gaps: ['cherry-pick'],
            opts: ['cherry-pick', 'merge', 'rebase', 'stash'],
            why: '`cherry-pick` takes a single commit. `merge` and `rebase` work with whole branches.' },
          { t: 'code', q: 'The branch experiments has two commits. Bring only the older one, Fix the tea price, onto main.',
            setup: G2_CP, starter: ``,
            hint: 'The older commit is one before the tip of the branch: `git cherry-pick experiments~1`.',
            sol: `git cherry-pick experiments~1` }
        ]
      }
    ]
  },

  /* ───────────────────────── Unit 8 ───────────────────────── */
  {
    id: 'g8', title: 'Working in a team',
    lessons: [
      {
        id: 'g8l1', title: 'Keeping in step', blurb: 'Fetch, pull and a rejected push',
        steps: [
          { t: 'learn', h: 'Look before you merge',
            md: '`git fetch` downloads new commits from GitHub without touching your files. They wait under the name origin/main, where you can inspect them first.',
            setup: G2_BEHIND, code: `git fetch\ngit log --oneline origin/main\ngit log --oneline` },
          { t: 'choice', q: 'How do `git fetch` and `git pull` differ?',
            opts: ['Pull is a fetch followed by a merge', 'Fetch is faster, and otherwise the same', 'Fetch uploads, and pull downloads', 'Pull only works on the main branch'], a: 0,
            why: 'Fetch only downloads. Pull downloads and then merges straight into the branch you’re on.' },
          { t: 'learn', h: 'Bringing it in',
            md: 'Once you’ve fetched, `git merge origin/main` brings the downloaded commits into your branch. Fetch and then merge is exactly what `git pull` does in one go.',
            setup: G2_BEHIND, code: `git fetch\ngit merge origin/main\nls` },
          { t: 'learn', h: 'When a push is rejected',
            md: 'If a teammate pushed while you were working, GitHub has commits that you don’t. Git refuses your push, so that their work isn’t overwritten. Pull to merge their commits with yours, and push again.',
            setup: G2_BEHIND + '\necho "Jam" >> menu.txt\ngit commit -am "Add jam"', code: `git push\ngit pull\ngit push` },
          { t: 'choice', q: 'Your push is rejected because the remote contains work that you don’t have. What now?',
            opts: ['Pull, and then push again', 'Push again with `--force`', 'Delete your commits and start over', 'Make a new repository'], a: 0,
            why: 'Forcing a push would wipe out your teammate’s commits on GitHub. Pulling first keeps both sets of work.' },
          { t: 'choice', q: 'Why pull before you start work each day?',
            opts: ['So that you build on the latest code, and meet fewer conflicts', 'Because Git deletes branches that aren’t pulled', 'To back up your own commits', 'Because pushing isn’t allowed until you do'], a: 0,
            why: 'The longer two copies drift apart, the more likely they are to clash. Small, frequent pulls keep merges easy.' },
          { t: 'code', q: 'A teammate has pushed a commit to GitHub. You’ve committed too, so your push would be rejected. Get their work, and then push yours.',
            setup: G2_BEHIND + '\necho "Jam" >> menu.txt\ngit commit -am "Add jam"', starter: ``,
            hint: '`git pull`, then `git push`.',
            sol: `git pull\ngit push` }
        ]
      },
      {
        id: 'g8l2', title: 'Pull requests and review', blurb: 'How changes reach main on a team',
        steps: [
          { t: 'learn', h: 'Nothing goes straight to main',
            md: 'On a team, every change travels the same road. You make a branch, commit to it and push it. On GitHub you open a pull request: a page that shows the change and asks for it to be merged. Teammates read it, comment, and approve it. Only then is it merged.' },
          { t: 'order', q: 'Put the steps of a pull request in order.',
            lines: ['git switch -c cakes', 'git commit -am "Add cakes"', 'git push -u origin cakes', '# open a pull request, and get it reviewed', 'git switch main', 'git pull'],
            why: 'Branch, commit, push, review. Once it’s merged on GitHub, you switch back to main and pull the result.' },
          { t: 'learn', h: 'A request that’s easy to review',
            md: 'Reviewers are busy. A small pull request that does one thing is read carefully and merged quickly. A huge one gets skimmed, or sits for a week.\n\nSay in the description what changes, why, and how to check that it works.' },
          { t: 'choice', q: 'Which pull request will get the quickest and most useful review?',
            opts: ['A small one that does a single thing', 'One holding a month of changes', 'One with no description, so that the code speaks for itself', 'One that mixes a fix with a tidy-up of every file'], a: 0,
            why: 'People can hold a small change in their head and spot what’s wrong with it. Nobody reviews two thousand lines well.' },
          { t: 'learn', h: 'Checks and protection',
            md: 'Many teams have their tests run automatically on every pull request, which is called continuous integration, or CI. A red cross means that something broke.\n\nThey also protect main: nobody can push to it directly, and a pull request needs an approval and passing checks before the merge button works.' },
          { t: 'choice', q: 'Why do teams protect the main branch?',
            opts: ['So that every change is reviewed and tested before it lands', 'So that only one person can read the code', 'To make the repository smaller', 'To stop branches being created'], a: 0,
            why: 'Main is what gets released. Protection means nothing reaches it without a second pair of eyes and a passing test run.' },
          { t: 'learn', h: 'Afterwards, clean up',
            md: 'Once a branch is merged, its work lives on in main and the branch itself is clutter. Delete it. `git branch -d` only deletes a branch that has been fully merged, so it can’t lose work.',
            setup: G2_MERGED, code: `git branch\ngit branch -d cakes\ngit branch` },
          { t: 'code', q: 'The cakes branch has been merged into main and pushed. Delete the branch.',
            setup: G2_MERGED, starter: ``,
            hint: '`git branch -d cakes`.',
            sol: `git branch -d cakes` }
        ]
      },
      {
        id: 'g8l3', title: 'Build: ship a release', blurb: 'Three stages, from a branch to a tagged release', build: true,
        steps: [
          { t: 'learn', h: 'The whole loop',
            md: 'This build runs a feature from first commit to tagged release, with a teammate pushing to main along the way.\n\nIt’s built in three stages, and each stage starts from where the last one finished.',
            setup: GIT_CLONED, code: `git log --oneline\ngit branch` },
          { t: 'code', q: 'Stage 1. You’re inside a cloned repository. Create a branch called specials and switch to it. Make a file called specials.txt that holds the words Soup of the day, and commit it with the message Add specials.',
            setup: GIT_CLONED, starter: ``,
            hint: '`git switch -c specials`, `echo "Soup of the day" > specials.txt`, `git add .`, then `git commit -m "Add specials"`.',
            sol: `git switch -c specials\necho "Soup of the day" > specials.txt\ngit add .\ngit commit -m "Add specials"` },
          { t: 'code', q: 'Stage 2. Meanwhile, a teammate has pushed a commit to main. Switch to main and pull it. Then switch back to specials, and rebase it onto main.',
            setup: G2_SHIP2, starter: ``,
            must: [[/\brebase\b/, 'Bring specials up to date with `git rebase main`.']],
            hint: '`git switch main`, `git pull`, `git switch specials`, then `git rebase main`.',
            sol: `git switch main\ngit pull\ngit switch specials\ngit rebase main` },
          { t: 'code', q: 'Stage 3. The work has been approved. Switch to main, merge specials in, tag the result v1.0, and push main.',
            setup: G2_SHIP3, starter: ``,
            hint: '`git switch main`, `git merge specials`, `git tag v1.0`, then `git push`.',
            sol: `git switch main\ngit merge specials\ngit tag v1.0\ngit push`,
            why: 'That completes Level 2. Branch, rebase onto the latest main, merge, tag and push: it’s the loop behind most software releases, and you’ve now run all of it.' }
        ]
      }
    ]
  }
);
