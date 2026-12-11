/* Git and GitHub, Level 3 (units 9 to 12): searching history, visiting the past, the reflog and bisect, amending and squashing,
   rewriting safely, and contributing to somebody else's project through a fork.
   The simulator gained git log --grep / -S / -- file / --stat / -p, git blame, git diff between commits, git show REV:file,
   git restore --source, looking at old commits (a detached HEAD), git reflog and HEAD@{n}, git bisect, git merge --squash,
   pushes that are forced with a lease, and remotes other than origin, for this level. */
var G3_SHOP = 'git init\necho "Tea" > menu.txt\necho "Coffee" >> menu.txt\ngit add .\ngit commit -m "Add menu"\necho "Tea 2" > prices.txt\necho "Coffee 3" >> prices.txt\ngit add .\ngit commit -m "Add prices"\necho "Scones" >> menu.txt\ngit commit -am "Add scones to the menu"\necho "Scones 4" >> prices.txt\ngit commit -am "Price the scones"\necho "Tea 20" > prices.txt\necho "Coffee 3" >> prices.txt\necho "Scones 4" >> prices.txt\ngit commit -am "Tidy the price list"\necho "Open 9 to 5" > hours.txt\ngit add .\ngit commit -m "Add opening hours"\necho "Juice" >> menu.txt\ngit commit -am "Add juice"\necho "Soup" >> menu.txt\ngit commit -am "Add soup"';
var G3_LOST = G3_SHOP + '\ngit reset --hard HEAD~3';
var G3_GONE = GIT_ONE + '\ngit switch -c drinks\necho "Cola" > drinks.txt\ngit add .\ngit commit -m "Add cola"\necho "Lemonade" >> drinks.txt\ngit commit -am "Add lemonade"\ngit switch main\ngit branch -D drinks';
var G3_DAY = G3_SHOP + '\ngit switch -c specials\necho "Soup of the day" > specials.txt\ngit add .\ngit commit -m "Add specials"\ngit switch main\ngit branch -D specials\ngit reset --hard HEAD~2';
var G3_D1 = 'git reflog -n 4\ngit reset --hard HEAD@{1}';
var G3_D2 = G3_D1 + '\ngit reflog -n 5\ngit branch specials HEAD@{3}';
var G3_D3 = G3_D2 + '\ngit log --oneline -S "Tea 20"\ngit revert HEAD~3';
var G3_TYPO = GIT_ONE + '\necho "Scones" >> menu.txt\ngit commit -am "Add scnoes"';
var G3_FORGOT = G3_SHOP + '\necho "Soup 5" >> prices.txt';
var G3_MESSY = GIT_ONE + '\ngit switch -c cakes\necho "Scones" > cakes.txt\ngit add .\ngit commit -m "wip"\necho "Brownies" >> cakes.txt\ngit commit -am "more"\necho "Flapjacks" >> cakes.txt\ngit commit -am "oops, forgot one"\ngit switch main';
var G3_WIP = GIT_ONE + '\ngit switch -c hours\necho "Open 9" > hours.txt\ngit add .\ngit commit -m "wip"\necho "Open 9 to 5" > hours.txt\ngit commit -am "wip 2"\necho "Closed Sundays" >> hours.txt\ngit commit -am "done"';
var G3_PUSHED = GIT_CLONED + '\ngit switch -c cakes\necho "Scones" > cakes.txt\ngit add .\ngit commit -m "Add scnoes"\ngit push -u origin cakes';
var G3_BADMAIN = GIT_CLONED + '\necho "Tea 2" > prices.txt\ngit add .\ngit commit -m "Add prices"\necho "Tea 9" > prices.txt\ngit commit -am "Raise all prices"\ngit push';
var G3_MINE = 'https://github.com/you/cafe.git';
var G3_HUBS = '!hub ' + GIT_URL + '\necho "Tea" > menu.txt\necho "Cofee" >> menu.txt\ngit add .\ngit commit -m "Add menu"\n!end\n!hub ' + G3_MINE + '\necho "Tea" > menu.txt\necho "Cofee" >> menu.txt\ngit add .\ngit commit -m "Add menu"\n!end\n!readonly ' + GIT_URL;
var G3_FORK = G3_HUBS + '\n!teammate ' + GIT_URL + ' "Add scones" cakes.txt "Scones"\ngit clone ' + G3_MINE + '\ncd cafe';
var G3_SYNCED = G3_FORK + '\ngit remote add upstream ' + GIT_URL + '\ngit fetch upstream\ngit merge upstream/main\ngit push';
var G3_BEHIND = G3_SYNCED + '\ngit switch -c add-juice\necho "Juice" >> menu.txt\ngit commit -am "Add juice to the menu"\ngit push -u origin add-juice\n!teammate ' + GIT_URL + ' "Add opening hours" hours.txt "Open 9 to 5"';
var G3_JAMMED = G3_SYNCED + '\ngit switch -c add-jam\necho "Jam" >> menu.txt\ngit commit -am "Add jam to the menu"\ngit push -u origin add-jam\n!merged ' + G3_MINE + ' add-jam ' + GIT_URL;
var G3_JUICED = G3_SYNCED + '\ngit switch -c add-juice\necho "Juice" >> menu.txt\ngit commit -am "Add juice to the menu"\ngit push -u origin add-juice\n!merged ' + G3_MINE + ' add-juice ' + GIT_URL;
var G3_F1 = 'git remote add upstream ' + GIT_URL + '\ngit fetch upstream\ngit merge upstream/main\ngit push';
var G3_F2 = G3_F1 + '\ngit switch -c fix-coffee\necho "Tea" > menu.txt\necho "Coffee" >> menu.txt\ngit commit -am "Fix the spelling of coffee"\ngit push -u origin fix-coffee';
var G3_F3 = G3_F2 + '\ngit commit --amend -m "menu: fix the spelling of coffee"\ngit push --force-with-lease';
COURSE_GIT.units.push(
  /* ───────────────────────── Unit 9 ───────────────────────── */
  {
    id: 'g9', title: 'Finding things in history',
    lessons: [
      {
        id: 'g9l1', title: 'Searching the log', blurb: 'By message, by content and by file',
        steps: [
          { t: 'learn', h: 'A history too long to read',
            md: 'A real project has thousands of commits, and nobody reads them top to bottom. The log can be searched instead, in three ways: by what the messages say, by what the commits changed, and by which file they touched.\n\nThis shop’s repository has eight commits. `--oneline` shows one to a line, newest first.',
            setup: G3_SHOP, code: `git log --oneline` },
          { t: 'learn', h: 'By message',
            md: '`--grep` keeps the commits whose message contains some text. This is where good commit messages pay off: you can only find what somebody bothered to say.\n\nAdd `-i` to ignore capitals.',
            setup: G3_SHOP, code: `git log --oneline --grep=scones\ngit log --oneline -i --grep=PRICE` },
          { t: 'choice', q: 'What does `git log --grep=tea` search?',
            opts: ['The messages of the commits', 'The contents of the files', 'The names of the files', 'The names of the branches'], a: 0,
            why: '`--grep` reads commit messages only. A commit that changed the tea price with the message “Tidy the price list” wouldn’t be found.' },
          { t: 'learn', h: 'By content',
            md: '`-S` finds the commits that added or removed a piece of text, whatever their message says. It’s the tool for “when did this line appear?” and “who took that out?”.\n\nAdd `-p` and each commit is shown with its changes.',
            setup: G3_SHOP, code: `git log --oneline -S "Tea 20"\ngit log -p -S "Tea 20"` },
          { t: 'learn', h: 'By file',
            md: 'Two dashes and then a file name keep only the commits that changed that file. The dashes tell Git that what follows is a file, not a branch.\n\n`--stat` adds the files each commit touched, with how many lines it changed in each.',
            setup: G3_SHOP, code: `git log --oneline -- prices.txt\ngit log -n 1 --stat` },
          { t: 'choice', q: 'The word Scones is in two files. You want the commit that first brought it into the project. Which search?',
            opts: ['`git log -S Scones`, and read the bottom line', '`git log --grep=Scones`, and read the top line', '`git log -- Scones`', '`git log -n 1 Scones`'], a: 0,
            why: '`-S` finds every commit that added or removed the word. The log runs newest first, so the first to bring it in is the last one listed.' },
          { t: 'blank', q: 'Show only the commits that changed hours.txt', setup: G3_SHOP, code: `git log --oneline ___ hours.txt`, gaps: ['--'],
            opts: ['--', '-f', '--file', '--only'],
            why: 'The two dashes separate the options and the branch from the file names. Git can often guess without them, and it can’t when a file shares its name with a branch or has since been deleted. Typing them every time is the safe habit.' },
          { t: 'code', q: 'Juice appeared on the menu at some point. Find the commit that added it, and put a tag called `juice` on that commit.', starter: ``, setup: G3_SHOP,
            nudge: 'Search by content for the word, with `-S`. A tag can be put on any commit: its name, and then the commit’s ID.',
            hint: '`git log --oneline -S Juice` shows the commit. Then `git tag juice` and its ID, or count back: it’s `HEAD~1`.',
            sol: `git log --oneline -S Juice\ngit tag juice HEAD~1` },
          { t: 'code', q: 'Which commit was the last to change prices.txt? Put a tag called `last-price-change` on it.', starter: ``, setup: G3_SHOP,
            nudge: 'Search by file, with two dashes and the file name. The newest commit is at the top of the list.',
            hint: '`git log --oneline -- prices.txt` lists three commits, newest first. Tag the top one: `git tag last-price-change HEAD~3`, or use its ID.',
            sol: `git log --oneline -- prices.txt\ngit tag last-price-change HEAD~3` }
        ]
      },
      {
        id: 'g9l2', title: 'Who wrote this line?', blurb: 'From a line in a file to the commit behind it',
        steps: [
          { t: 'learn', h: 'Every line has a commit behind it',
            md: '`git blame` goes through a file line by line, and shows which commit last changed each one. The name is unkind and the tool isn’t: it’s how you find out why a line is the way it is.\n\nThe tea price looks wrong. Blame says which commit set it.',
            setup: G3_SHOP, code: `git blame prices.txt` },
          { t: 'choice', q: 'What does `git blame` show beside each line of a file?',
            opts: ['The commit that last changed that line', 'The commit that created the file', 'The person who last opened the file', 'How many times the line has changed'], a: 0,
            why: 'Each line carries the ID of the most recent commit to touch it. Lines that have never been changed still show the commit that first wrote them.' },
          { t: 'learn', h: 'Then read the commit',
            md: 'An ID alone tells you little. `git show` and the ID gives the message and the whole change, and usually the reason too.\n\nHere the message says “tidy”, and the change shows a price altered along the way. That’s how bugs get in: inside a commit that claimed to do something else.',
            setup: G3_SHOP, code: `git show HEAD~3` },
          { t: 'learn', h: 'Comparing two moments',
            md: '`git diff` with two commits shows everything that changed between them, across all files. Lines starting with `-` were there at the first, and lines starting with `+` are there at the second.',
            setup: G3_SHOP, code: `git diff HEAD~4 HEAD~3\ngit diff HEAD~4 HEAD --stat` },
          { t: 'choice', q: 'Blame points at a commit called “Reformat every file”, which only changed spacing. How do you find who really wrote the line?',
            opts: ['Look at the file’s history from before that commit', 'Nothing more can be found out about it', 'Run blame again with `--grep` on the name', 'Delete the reformatting commit'], a: 0,
            why: 'Blame shows the last change, which isn’t always the one that matters. `git log -p -- file` walks back through every change to that file, and the real author is one step further on.' },
          { t: 'choice', q: 'What’s a fair way to use what blame tells you?',
            opts: ['To find the commit, read why it was made, and ask if it’s unclear', 'To decide who should be told off for it', 'To count how many bugs each person has written', 'To undo everything that person has written'], a: 0,
            why: 'The commit and its message are the useful part. Whoever wrote the line is the person most likely to know why, and that’s all the name is for.' },
          { t: 'code', q: 'In prices.txt, tea is down as 20 when it should be 2. Use blame to find the commit that last changed that line, and undo that whole commit with a revert.', starter: ``, setup: G3_SHOP,
            must: [[/git\s+revert/, 'Undo the commit with `git revert`, which makes a new commit that reverses it.']],
            nudge: 'Blame gives the commit’s ID at the start of the tea line. `git revert` and that ID makes a new commit undoing it.',
            hint: '`git blame prices.txt` shows the ID beside `Tea 20`. Then `git revert` and that ID. It’s also `HEAD~3`.',
            sol: `git blame prices.txt\ngit revert HEAD~3` },
          { t: 'code', q: 'Which commit wrote the line `Scones 4` in prices.txt? Put a tag called `scones-price` on it.', starter: ``, setup: G3_SHOP,
            nudge: 'Blame the file, read the ID at the start of that line, and tag that commit.',
            hint: '`git blame prices.txt`, and then `git tag scones-price` with the ID beside `Scones 4`. It’s also `HEAD~4`.',
            sol: `git blame prices.txt\ngit tag scones-price HEAD~4` }
        ]
      },
      {
        id: 'g9l3', title: 'Visiting the past', blurb: 'Look at an old commit, and bring one file back from it',
        steps: [
          { t: 'learn', h: 'Stepping back in time',
            md: '`git checkout` with a commit, not a branch, turns your files into what they were at that commit. You can look around, run things, and compare.\n\nGit calls this a detached HEAD: you’re standing on a commit, with no branch under you. Looking is safe. `git switch -` takes you back to where you were.',
            setup: G3_SHOP, code: `git checkout HEAD~4\ncat prices.txt\ngit status\ngit switch -` },
          { t: 'choice', q: 'What does “detached HEAD” mean?',
            opts: ['You’re looking at a commit directly, with no branch', 'The repository is damaged and needs fixing', 'Your last commit has been lost', 'You’re cut off from GitHub'], a: 0,
            why: 'Nothing is wrong, and nothing is lost. HEAD usually points at a branch, and for now it points straight at a commit. Go back to a branch when you’ve finished looking.' },
          { t: 'learn', h: 'One old file, without going anywhere',
            md: 'Often you only want to see one file as it used to be. `git show` with a commit, a colon and a file name prints that version, and leaves everything where it is.',
            setup: G3_SHOP, code: `git show HEAD~4:prices.txt\ncat prices.txt` },
          { t: 'learn', h: 'Bringing an old version back',
            md: '`git restore --source` copies a file out of an old commit into your folder. It arrives as an ordinary change that isn’t committed yet, so you can check it with `git diff` before you commit it.\n\nThis is the gentle way to undo: one file, back to a version you know was good.',
            setup: G3_SHOP, code: `git restore --source HEAD~4 prices.txt\ngit diff\ngit status` },
          { t: 'choice', q: 'How does `git restore --source` differ from `git revert`?',
            opts: ['Restore brings back one file; revert undoes a whole commit', 'Restore deletes the commits in between', 'Revert only works on the newest commit', 'They do the same thing in different words'], a: 0,
            why: 'Revert reverses everything one commit did, in a new commit. Restore fetches the old state of the files you name, and leaves it to you to commit. Neither removes any history.' },
          { t: 'blank', q: 'Bring back prices.txt as it was four commits ago', setup: G3_SHOP, code: `git restore ___ HEAD~4 prices.txt\ncat prices.txt`, gaps: ['--source'],
            opts: ['--source', '--from', '--staged', '--old'],
            why: '`--source` names the commit to take the file from. Without it, `git restore` takes the file from the staging area, which undoes changes you haven’t staged.' },
          { t: 'code', q: 'Somebody wants to carry on from how things stood before the price list was tidied. Start a branch called `old-prices` at the commit four back from the newest, and stay on it.', starter: ``, setup: G3_SHOP,
            nudge: '`git switch -c` makes a branch and moves to it. Give it a commit after the name, and the branch starts there.',
            hint: '`git switch -c old-prices HEAD~4`.',
            sol: `git switch -c old-prices HEAD~4` },
          { t: 'code', q: 'On main, bring prices.txt back to how it was four commits ago, and commit that with the message `Restore the prices`.', starter: ``, setup: G3_SHOP,
            nudge: 'Fetch the old version of the one file with `git restore --source`. It arrives as a change that still has to be committed.',
            hint: '`git restore --source HEAD~4 prices.txt`, and then `git commit -am "Restore the prices"`.',
            sol: `git restore --source HEAD~4 prices.txt\ngit commit -am "Restore the prices"` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 10 ───────────────────────── */
  {
    id: 'g10', title: 'Rescue',
    lessons: [
      {
        id: 'g10l1', title: 'The reflog', blurb: 'Commits that look lost almost never are',
        steps: [
          { t: 'learn', h: 'Where did my commits go?',
            md: 'In Level 2, `git reset --hard` moved a branch back and threw away what came after. Run it by mistake, and three commits vanish from the log.\n\nThey aren’t deleted. A commit stays in the repository for weeks after the last branch stops pointing at it. And Git keeps a diary of everywhere HEAD has been: the reflog. Each line is a place HEAD was, newest first, with what moved it there.',
            setup: G3_LOST, code: `git log --oneline\ngit reflog -n 4` },
          { t: 'choice', q: 'After `git reset --hard HEAD~3`, where are the three commits that left the log?',
            opts: ['Still in the repository, and listed in the reflog', 'Deleted for good, with no way back', 'Moved to GitHub for safe keeping', 'Saved in the stash, ready to pop'], a: 0,
            why: 'Reset moves the branch, and removes nothing. The commits wait, unreferenced, until Git’s housekeeping clears them weeks later. Until then, the reflog knows their IDs.' },
          { t: 'learn', h: 'Going back',
            md: '`HEAD@{1}` means “where HEAD was one move ago”: the moment before the mistake. Reset to it, and the branch is back where it was.\n\nA reset that undoes a reset. The reflog records that move too.',
            setup: G3_LOST, code: `git reset --hard HEAD@{1}\ngit log --oneline -n 3` },
          { t: 'learn', h: 'A branch deleted too soon',
            md: 'Deleting a branch deletes a name, not the commits. If the branch hadn’t been merged, its commits are out of sight, but the reflog still shows the moment each one was made.\n\nFind the last commit of the lost branch, and make a new branch that starts there.',
            setup: G3_GONE, code: `git reflog -n 4\ngit branch drinks HEAD@{1}\ngit log --oneline drinks` },
          { t: 'choice', q: 'What can the reflog not bring back?',
            opts: ['Changes that were never committed', 'A commit removed by `reset --hard`', 'A branch deleted with `-D`', 'A commit replaced by `--amend`'], a: 0,
            why: 'The reflog remembers commits. Work that was only in your files, and was wiped by a hard reset, was never in the repository. That’s the best reason to commit often, even untidily.' },
          { t: 'choice', q: 'You clone the project afresh on another machine. What does its reflog hold?',
            opts: ['Only what’s happened in that new clone', 'Everything every teammate has done', 'The same as on your first machine', 'The last 30 days of GitHub’s history'], a: 0,
            why: 'The reflog is a private diary of one copy of a repository. It’s never pushed or pulled, so a rescue has to happen on the machine where the mistake was made.' },
          { t: 'fix', q: 'Somebody ran `git reset --hard HEAD~3` on main by mistake, and three commits have gone from the log. Put main back where it was.', setup: G3_LOST,
            starter: `git reflog -n 4\n`,
            nudge: 'The top line of the reflog is the reset. The line under it is where HEAD was just before.',
            hint: '`git reset --hard HEAD@{1}` moves main back to where it was one move ago.',
            sol: `git reflog -n 4\ngit reset --hard HEAD@{1}` },
          { t: 'fix', q: 'The drinks branch was deleted before anybody merged it. Bring it back as a branch called `drinks`, holding both its commits, and stay on main.', setup: G3_GONE,
            starter: `git reflog -n 4\n`,
            nudge: 'The reflog shows the commit “Add lemonade”, the last one made on the lost branch. A branch can be started at any commit.',
            hint: '`git branch drinks HEAD@{1}`, or `git branch drinks` with the ID beside “commit: Add lemonade”.',
            sol: `git reflog -n 4\ngit branch drinks HEAD@{1}` }
        ]
      },
      {
        id: 'g10l2', title: 'Bisect', blurb: 'Find the commit that broke it, by halving',
        steps: [
          { t: 'learn', h: 'It worked last month',
            md: 'Something worked a while ago and is broken now. You don’t know which line is at fault, so there’s nothing to search for. But you do know a commit where it was right and one where it’s wrong.\n\n`git bisect` finds the first bad commit by halving. It checks out a commit in the middle and you test it: if it’s good, the fault came later, and if it’s bad, the fault is here or earlier. Each answer rules out half the suspects.',
            setup: G3_SHOP, code: `git log --oneline` },
          { t: 'choice', q: 'There are 16 commits between a version that worked and one that doesn’t. About how many tests does bisect need?',
            opts: ['4', '8', '16', '2'], a: 0,
            why: 'Sixteen halves to eight, four, two, one: four tests. A thousand commits take about ten. That’s why bisect is worth knowing.' },
          { t: 'learn', h: 'A bisect, start to finish',
            md: 'Start it, mark where you are as bad, and name a commit you know was good. Git moves you to the middle. Here the test is to read the tea price: 2 is good, and 20 is bad. Answer, and Git moves again.\n\nWhen it names the first bad commit, `git bisect reset` puts you back on your branch.',
            setup: G3_SHOP, code: `git bisect start\ngit bisect bad\ngit bisect good HEAD~7\ncat prices.txt\ngit bisect good\ncat prices.txt\ngit bisect bad\ngit bisect bad\ngit bisect reset` },
          { t: 'choice', q: 'Bisect has just named the first bad commit. You try to commit a fix and Git refuses. Why?',
            opts: ['You’re still on an old commit: run `git bisect reset` first', 'Bisect locks the repository for an hour', 'The bad commit has to be deleted first', 'Fixes can only be made on GitHub'], a: 0,
            why: 'During a bisect you’re moved from commit to commit with no branch under you. Reset the bisect to get back to your branch, and fix it there.' },
          { t: 'learn', h: 'What makes it work',
            md: 'Bisect needs two things from a project. Small commits, so that the first bad one is small enough to read and see the mistake. And a test with a clear answer: yes or no, with no “sort of”.\n\nWhen the test is a command, real Git can run the whole search for you with `git bisect run` and that command. Teams with automatic tests find the commit behind a bug in seconds.',
            setup: G3_SHOP, code: `git show HEAD~3` },
          { t: 'blank', q: 'Tell bisect that the commit seven back was fine', setup: G3_SHOP, code: `git bisect start\ngit bisect bad\ngit bisect ___ HEAD~7`, gaps: ['good'],
            opts: ['good', 'ok', 'pass', 'old'],
            why: 'A bisect needs one commit marked `bad` and one marked `good`. Everything between them is a suspect.' },
          { t: 'code', q: 'Tea should cost 2, and prices.txt says 20. Seven commits ago, at `HEAD~7`, it hadn’t gone wrong. Find the first bad commit with bisect, end the bisect, and then revert that commit.', starter: ``, setup: G3_SHOP,
            must: [[/git\s+bisect\s+start/, 'Find the commit with `git bisect`: start it, mark `bad` and `good`, and answer after each `cat prices.txt`.'], [/git\s+revert/, 'Undo the commit with `git revert`.']],
            nudge: 'Start, mark now as bad and `HEAD~7` as good. After each move, read prices.txt and answer good or bad. Reset the bisect before reverting.',
            hint: '`git bisect start`, `git bisect bad`, `git bisect good HEAD~7`. The answers then go good, bad, bad, and Git names “Tidy the price list”. `git bisect reset`, then `git revert HEAD~3`.',
            sol: `git bisect start\ngit bisect bad\ngit bisect good HEAD~7\ncat prices.txt\ngit bisect good\ncat prices.txt\ngit bisect bad\ncat prices.txt\ngit bisect bad\ngit bisect reset\ngit revert HEAD~3` }
        ]
      },
      {
        id: 'g10l3', title: 'Build: the day it all went wrong', blurb: 'Three stages: a lost branch tip, a deleted branch, and a bad commit', build: true,
        steps: [
          { t: 'learn', h: 'Three things to put right',
            md: 'Somebody had a bad afternoon in this repository. Main was reset two commits too far. A branch of specials was deleted before it was merged. And a wrong price has been sitting in the list for days.\n\nNothing is lost. This build puts all three right, in three stages, and your commands carry over from each stage to the next.',
            setup: G3_DAY, code: `git log --oneline\ngit branch\ngit reflog -n 4` },
          { t: 'code', q: 'Stage 1. Main has lost its two newest commits, “Add juice” and “Add soup”, to a reset. Put main back where it was.', starter: ``, setup: G3_DAY,
            nudge: 'The reflog’s top line is the reset. One move before that, HEAD was where main should be.',
            hint: '`git reflog -n 4` to look, and then `git reset --hard HEAD@{1}`.',
            sol: G3_D1 },
          { t: 'code', carry: true, q: 'Stage 2. The specials branch was deleted with its one commit, “Add specials”, never merged. Bring it back as a branch called `specials`, and stay on main.', setup: G3_DAY,
            starter: G3_D1 + `\n`,
            nudge: 'Find the line in the reflog that says “commit: Add specials”. A branch can be started at that commit by its ID, or by its `HEAD@{…}` name.',
            hint: '`git reflog -n 5` shows “commit: Add specials”, with its ID, `74c1e2b`, at the start of the line. Then `git branch specials 74c1e2b`. Straight after stage 1, that commit is also `HEAD@{3}`.',
            sol: G3_D2 },
          { t: 'code', carry: true, q: 'Stage 3. Tea is priced at 20 and should be 2. Find the commit that brought in `Tea 20`, and revert it on main.', setup: G3_DAY,
            starter: G3_D2 + `\n`,
            must: [[/git\s+revert/, 'Undo the commit with `git revert`.']],
            nudge: 'Search the log by content for the wrong text, with `-S`. Then revert the commit it finds.',
            hint: '`git log --oneline -S "Tea 20"` names “Tidy the price list”. Then `git revert` with its ID, or `git revert HEAD~3`.',
            sol: G3_D3,
            why: 'A branch moved back, a branch deleted, and a bug buried under later work: the three commonest disasters, and none of them cost a single commit. Once work is committed, Git is very hard to lose it from.' }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 11 ───────────────────────── */
  {
    id: 'g11', title: 'A history worth reading',
    lessons: [
      {
        id: 'g11l1', title: 'Amending the last commit', blurb: 'Fix the message, or add what you forgot',
        steps: [
          { t: 'learn', h: 'A typo in the message',
            md: 'You commit, and at once see a spelling mistake in the message. `git commit --amend` replaces the last commit with a corrected one. With `-m` it takes the new message.',
            setup: G3_TYPO, code: `git log --oneline\ngit commit --amend -m "Add scones"\ngit log --oneline` },
          { t: 'choice', q: 'Look at the IDs before and after. What has `--amend` really done?',
            opts: ['Made a new commit that takes the old one’s place', 'Edited the old commit where it stood', 'Added a second commit after the first', 'Renamed the branch'], a: 0,
            why: 'A commit can never be changed, because its ID is worked out from its contents. Amend builds a new commit and moves the branch to it. The old one is left behind, in the reflog.' },
          { t: 'learn', h: 'The file you forgot',
            md: 'The other use: you committed, and one file that belonged in that commit was left out. Stage it, and amend. `--no-edit` keeps the message as it was.\n\nThe result is one complete commit, in place of a commit and an “oops, forgot this” after it.',
            setup: G3_FORGOT, code: `git status\ngit add prices.txt\ngit commit --amend --no-edit\ngit log -n 1 --stat` },
          { t: 'learn', h: 'Not after you’ve pushed',
            md: 'Because amend makes a new commit, it’s only harmless while the old one is yours alone. Once a commit has been pushed, other people may have it. Amend it, and your history and theirs disagree: your next push is refused, and forcing it would pull the ground from under them.\n\nThe rule is short. Amend freely before you push. After you’ve pushed to a branch that others use, fix it with a new commit.',
            setup: G3_TYPO, code: `git commit --amend -m "Add scones"\ngit reflog -n 2` },
          { t: 'choice', q: 'You pushed a commit to the team’s main branch, and then spotted a typo in its message. What’s the right thing to do?',
            opts: ['Leave it, or fix anything that matters with a new commit', 'Amend it, and force the push', 'Reset main to before it, and push again', 'Delete the branch and make it again'], a: 0,
            why: 'A typo in a message isn’t worth breaking everybody else’s copy. On a shared branch, history only moves forwards.' },
          { t: 'blank', q: 'Add the staged file to the last commit, keeping its message', setup: G3_FORGOT, code: `git add prices.txt\ngit commit --amend ___`, gaps: ['--no-edit'],
            opts: ['--no-edit', '--same', '--keep', '-m'],
            why: '`--no-edit` reuses the old message. With `-m` you’d have to type the message again.' },
          { t: 'fix', q: 'The last commit’s message says “Add scnoes”. It should say `Add scones`. Nothing has been pushed.', setup: G3_TYPO,
            starter: `git log --oneline\n`,
            nudge: 'The last commit can be replaced by one with a new message, in one command.',
            hint: '`git commit --amend -m "Add scones"`.',
            sol: `git log --oneline\ngit commit --amend -m "Add scones"` },
          { t: 'fix', q: 'The last commit, “Add soup”, put soup on the menu. Its price was added to prices.txt and never committed. Make it part of that same commit, with the message unchanged.', setup: G3_FORGOT,
            starter: `git status\n`,
            nudge: 'Stage the forgotten file first. Then amend the commit, and tell Git to keep the message.',
            hint: '`git add prices.txt`, and then `git commit --amend --no-edit`.',
            sol: `git status\ngit add prices.txt\ngit commit --amend --no-edit` }
        ]
      },
      {
        id: 'g11l2', title: 'Squashing', blurb: 'Many small commits, told as one',
        steps: [
          { t: 'learn', h: 'The mess behind the work',
            md: 'While you work, commit often: “wip”, “more”, “oops”. They’re save points, and they’re yours. When the work is done, nobody else needs that story. They need one commit that says what was added.\n\n`git merge --squash` brings in everything a branch changed, as a single set of staged changes. Nothing is committed yet: you write the one message that sums it up.',
            setup: G3_MESSY, code: `git log --oneline cakes\ngit merge --squash cakes\ngit status\ngit commit -m "Add the cakes list"\ngit log --oneline` },
          { t: 'choice', q: 'After a squash merge and a commit, what does main’s history show of the branch?',
            opts: ['One new commit holding all of the branch’s changes', 'Every commit from the branch, in order', 'A merge commit with two parents', 'Nothing, until the branch is deleted'], a: 0,
            why: 'The changes arrive, and the branch’s own commits don’t. Main gains one tidy commit, with no link back to the branch.' },
          { t: 'learn', h: 'Squashing your own last commits',
            md: 'You can do the same on the branch you’re on. `git reset --soft` moves the branch back and keeps every change, staged and ready. Go back three commits, and commit once.\n\n`--soft` is what makes this safe. The `--hard` kind throws the changes away.',
            setup: G3_WIP, code: `git log --oneline\ngit reset --soft HEAD~3\ngit status\ngit commit -m "Add opening hours"\ngit log --oneline` },
          { t: 'choice', q: 'How do `git reset --soft HEAD~3` and `git reset --hard HEAD~3` differ?',
            opts: ['Soft keeps the three commits’ changes, staged; hard discards them', 'Soft moves back one commit, and hard moves back three', 'Soft works on files, and hard on branches', 'Soft can be undone, and hard can’t'], a: 0,
            why: 'Both move the branch back three commits. Soft leaves your files and the staging area as they were, so the work is all still there to commit again. Hard resets those too.' },
          { t: 'learn', h: 'When to leave commits alone',
            md: 'Squash the noise, not the story. If a branch has three commits that each do one clear thing, such as “Add the form”, “Check the email address” and “Send the message”, they’re worth keeping apart: each can be read, tested and undone by itself.\n\nAnd like amending, squashing replaces commits with new ones. Do it to work that’s still yours alone.',
            setup: G3_MESSY, code: `git log --oneline cakes` },
          { t: 'choice', q: 'After a squash merge, `git branch -d cakes` refuses, saying the branch isn’t fully merged. Why?',
            opts: ['Git sees no merge joining it to main, though the changes are there', 'The squash didn’t work, so nothing was merged', 'The branch has to be pushed to GitHub first', 'Squashed branches can never be deleted'], a: 0,
            why: 'A squash copies the changes and leaves no link to the branch, so Git can’t tell that its work is safe. Once you’ve checked that it is, `git branch -D` deletes it anyway.' },
          { t: 'code', q: 'The cakes branch has three untidy commits. Bring its work into main as one commit with the message `Add the cakes list`, and then delete the branch.', starter: ``, setup: G3_MESSY,
            nudge: 'A squash merge stages the changes and stops. The commit is yours to make. The branch then needs the capital `-D` to delete.',
            hint: '`git merge --squash cakes`, then `git commit -m "Add the cakes list"`, then `git branch -D cakes`.',
            sol: `git merge --squash cakes\ngit commit -m "Add the cakes list"\ngit branch -D cakes` },
          { t: 'code', q: 'You’re on the hours branch, which has three commits of its own: “wip”, “wip 2” and “done”. Turn them into one commit with the message `Add opening hours`.', starter: ``, setup: G3_WIP,
            nudge: 'Move the branch back three commits, in the way that keeps all the changes staged. Then commit once.',
            hint: '`git reset --soft HEAD~3`, and then `git commit -m "Add opening hours"`.',
            sol: `git reset --soft HEAD~3\ngit commit -m "Add opening hours"` }
        ]
      },
      {
        id: 'g11l3', title: 'Rewriting, safely', blurb: 'What may be rewritten, and how to push it afterwards',
        steps: [
          { t: 'learn', h: 'One rule',
            md: 'Amend, squash and rebase all do the same thing underneath: they replace commits with new ones. That’s fine while the old commits exist only on your machine, or on a branch that only you use.\n\nOnce other people have built on a commit, replacing it leaves their work standing on something that’s gone. So the rule is: rewrite your own branches, and never a shared one. On a shared branch, a mistake is undone with `git revert`, which adds to history and takes nothing away.',
            setup: G3_BADMAIN, code: `git log --oneline\ngit revert HEAD\ngit push\ngit log --oneline` },
          { t: 'learn', h: 'Pushing a rewritten branch',
            md: 'Rewrite a branch you’ve already pushed, and GitHub refuses the next push: its copy has a commit yours no longer has. Since it’s your own branch, you may overwrite it.\n\n`git push --force-with-lease` is the careful way. It replaces GitHub’s copy only if nobody has pushed there since you last looked. Plain `--force` replaces it whatever is there.',
            setup: G3_PUSHED, code: `git commit --amend -m "Add scones"\ngit push\ngit push --force-with-lease`, oops: true },
          { t: 'choice', q: 'Why use `--force-with-lease` and not plain `--force`?',
            opts: ['It stops if somebody else has pushed since you last fetched', 'It’s faster on a big repository', 'It asks GitHub for permission first', 'It keeps a backup of the old branch on GitHub'], a: 0,
            why: 'A plain force would wipe out a colleague’s push without telling either of you. With the lease, the push fails, and you get the chance to look at what arrived.' },
          { t: 'choice', q: 'Which of these is safe to rewrite?',
            opts: ['Your own feature branch, which nobody else has used', 'The team’s main branch', 'A branch a colleague is also committing to', 'A commit with a release tag on it'], a: 0,
            why: 'Rewriting only breaks things for people who have the old commits. If that’s nobody but you, nothing is harmed.' },
          { t: 'order', norun: true, q: 'A feature branch is finished and about to be offered to the team. Put the tidying in order.',
            lines: ['Fetch the latest main from GitHub', 'Rebase the branch onto it', 'Squash the save-point commits into ones that say something', 'Push the branch with --force-with-lease'],
            why: 'Catch up first, so that you’re tidying against what’s really there. Rewrite next. The push comes last, and it has to be forced, because the branch on GitHub still holds the old commits.' },
          { t: 'fix', q: 'Your cakes branch is on GitHub, and nobody else uses it. Its one commit has the message “Add scnoes”. Change that to `Add scones`, and bring GitHub’s copy up to date.', setup: G3_PUSHED,
            starter: `git log --oneline\n`,
            must: [[/--force-with-lease/, 'Force this push the careful way, with `--force-with-lease`: it stops if somebody else has pushed since you last looked.']],
            nudge: 'Amending makes a new commit, so GitHub will refuse an ordinary push. It’s your own branch, so it can be overwritten, with care.',
            hint: '`git commit --amend -m "Add scones"`, and then `git push --force-with-lease`.',
            sol: `git log --oneline\ngit commit --amend -m "Add scones"\ngit push --force-with-lease` },
          { t: 'fix', q: 'A commit called “Raise all prices” was pushed to the team’s main by mistake. Undo it in the way that’s safe for a shared branch, and push.', setup: G3_BADMAIN,
            starter: `git log --oneline\n`,
            mustNot: [[/reset|--force|\s-f\b|amend/, 'This branch is shared, so its history mustn’t be rewritten. Undo the commit with one that adds to the history.']],
            nudge: 'On a shared branch, a mistake is undone by a new commit that reverses it. An ordinary push will then be accepted.',
            hint: '`git revert HEAD`, and then `git push`.',
            sol: `git log --oneline\ngit revert HEAD\ngit push` }
        ]
      }
    ]
  },
  /* ───────────────────────── Unit 12 ───────────────────────── */
  {
    id: 'g12', title: 'Other people’s projects',
    lessons: [
      {
        id: 'g12l1', title: 'Forks and upstream', blurb: 'Your copy of somebody else’s project, kept up to date',
        steps: [
          { t: 'learn', h: 'A copy that’s yours',
            md: 'You can’t push to a project you don’t belong to. On GitHub you **fork** it instead: one click makes a copy of the whole repository under your own name. You clone your fork, and you can push to it as much as you like.\n\nHere the original is `loop/cafe`, and the fork is `you/cafe`. After cloning, `origin` is your fork.',
            setup: G3_FORK, code: `git remote -v\ngit log --oneline` },
          { t: 'learn', h: 'A second remote',
            md: 'The original project keeps moving, and your fork doesn’t follow by itself. So give your clone a second remote that points at the original. By custom it’s called `upstream`.\n\n`git fetch upstream` brings its commits down, where they wait under the name `upstream/main`.',
            setup: G3_FORK, code: `git remote add upstream https://github.com/loop/cafe.git\ngit fetch upstream\ngit log --oneline upstream/main` },
          { t: 'choice', q: 'In a clone of your fork, what do `origin` and `upstream` usually mean?',
            opts: ['`origin` is your fork, and `upstream` is the original project', '`origin` is the original, and `upstream` is your fork', 'Both are your fork', '`upstream` is a backup of `origin`'], a: 0,
            why: '`origin` is wherever you cloned from, which is your fork. `upstream` is only a name people agree on for the project it was forked from.' },
          { t: 'learn', h: 'Catching up',
            md: 'With the original’s commits fetched, bring them into your own main, and then push, so that your fork on GitHub catches up as well. If you’ve never committed on main yourself, the merge is a simple fast-forward.\n\nThat’s the whole routine, and it’s worth doing before you start any new piece of work.',
            setup: G3_FORK + '\ngit remote add upstream ' + GIT_URL + '\ngit fetch upstream', code: `git merge upstream/main\ngit push\ngit log --oneline` },
          { t: 'learn', h: 'A door that stays shut',
            md: 'Try to push to the original, and GitHub turns you away. The number 403 means “I know who you are, and you’re not allowed”.\n\nNothing is wrong with your repository. Your work goes to your fork, and it’s offered to the project from there.',
            setup: G3_FORK + '\ngit remote add upstream ' + GIT_URL + '\ngit fetch upstream\ngit merge upstream/main', code: `git push upstream main\ngit push`, oops: true },
          { t: 'choice', q: 'You have a fix ready for a project you forked. Where do you push it?',
            opts: ['To your fork, and then you ask the project to pull it in', 'Straight to the original project', 'To both at once, with one push', 'Nowhere: you email the files to the owner'], a: 0,
            why: 'You’ve no permission to push to the original. You push to your fork, and open a pull request: a request for the project’s owners to pull your branch into theirs.' },
          { t: 'blank', q: 'Point a second remote at the original project', setup: G3_FORK, code: `git remote add ___ https://github.com/loop/cafe.git\ngit remote -v`, gaps: ['upstream'],
            opts: ['upstream', 'origin', 'fork', 'main'],
            why: 'Any name would work, and `upstream` is the one everybody expects. `origin` is already taken by your fork.' },
          { t: 'code', q: 'The original project, at `https://github.com/loop/cafe.git`, has moved on since you forked it. Add it as a remote called `upstream`, fetch it, bring its work into your main, and push so that your fork has it too.', starter: ``, setup: G3_FORK,
            nudge: 'Four commands: add the remote, fetch it, merge its main into yours, and push to your fork.',
            hint: '`git remote add upstream https://github.com/loop/cafe.git`, `git fetch upstream`, `git merge upstream/main`, and `git push`.',
            sol: G3_F1 }
        ]
      },
      {
        id: 'g12l2', title: 'A change they can accept', blurb: 'One branch, one purpose, kept up to date',
        steps: [
          { t: 'learn', h: 'A branch for each change',
            md: 'Never do your work on main in a fork. Keep main as a clean copy of the original, and give each change a branch of its own, started from an up-to-date main.\n\nPush the branch to your fork. Then, on GitHub, open a pull request from that branch to the original project’s main, with a few lines saying what it changes and why.',
            setup: G3_SYNCED, code: `git switch -c add-jam\necho "Jam" >> menu.txt\ngit commit -am "Add jam to the menu"\ngit push -u origin add-jam` },
          { t: 'choice', q: 'Why give each change a branch of its own?',
            opts: ['Each can be reviewed, accepted or turned down without the others', 'GitHub only allows one commit on each branch', 'Branches are pushed faster than main', 'It makes the fork smaller'], a: 0,
            why: 'A pull request offers a whole branch. Put two unrelated changes on it, and the owners must take both or neither. Small and single-minded is what gets merged.' },
          { t: 'learn', h: 'While you wait, the project moves',
            md: 'By the time anybody looks at your pull request, the original has new commits, and your branch starts from an old place. Bring it up to date by rebasing onto the original’s main: your commits are replayed on top of the newest work.\n\nA rebase rewrites your branch, so the push needs `--force-with-lease`. It’s your own branch, so that’s allowed.',
            setup: G3_BEHIND, code: `git fetch upstream\ngit rebase upstream/main\ngit push --force-with-lease\ngit log --oneline` },
          { t: 'choice', q: 'A reviewer asks for a small change to your pull request. How do you supply it?',
            opts: ['Commit on the same branch and push: the pull request updates itself', 'Close it, and open a new pull request', 'Email the reviewer the changed file', 'Commit the change on your main branch instead'], a: 0,
            why: 'A pull request follows its branch. Whatever you push to the branch appears in it, with the conversation still attached.' },
          { t: 'learn', h: 'After it’s merged',
            md: 'The project’s owners accept your pull request, and your commit is now part of the original. Three things are left to do.\n\nBring your main up to date from upstream, the same way as always. Push, so that your fork has it too. And delete the branch, which has done its job: `git branch -d` removes your copy, and `git push origin --delete` removes the one on your fork.',
            setup: G3_JAMMED, code: `git switch main\ngit pull upstream main\ngit push\ngit branch -d add-jam\ngit push origin --delete add-jam\ngit branch -a` },
          { t: 'code', q: 'Offer the project a new line on its menu. Make a branch called `add-juice`, add the line `Juice` to menu.txt, commit it as `Add juice to the menu`, and push the branch to your fork.', starter: ``, setup: G3_SYNCED,
            nudge: 'Make the branch and move to it, change the file, commit, and push. The first push of a new branch has to say where it’s going.',
            hint: '`git switch -c add-juice`, `echo "Juice" >> menu.txt`, `git commit -am "Add juice to the menu"`, and `git push -u origin add-juice`.',
            sol: `git switch -c add-juice\necho "Juice" >> menu.txt\ngit commit -am "Add juice to the menu"\ngit push -u origin add-juice` },
          { t: 'code', q: 'Your add-juice branch is on your fork, waiting for review, and the original project has gained a commit since. Bring the branch up to date by rebasing it onto the original’s main, and update your fork.', starter: ``, setup: G3_BEHIND,
            must: [[/--force-with-lease/, 'Force this push the careful way, with `--force-with-lease`: it stops if somebody else has pushed since you last looked.']],
            nudge: 'Fetch from upstream first. After the rebase the branch has new commits, so the push to your fork has to be forced, with a lease.',
            hint: '`git fetch upstream`, `git rebase upstream/main`, and `git push --force-with-lease`.',
            sol: `git fetch upstream\ngit rebase upstream/main\ngit push --force-with-lease` },
          { t: 'code', q: 'Good news: the project has merged your add-juice branch. Tidy up. Switch to main, bring in the original’s work, and push it to your fork. Then delete add-juice, both here and on your fork.', starter: ``, setup: G3_JUICED,
            nudge: 'You start on add-juice, so move to main first. Catch up from upstream and push. The branch then has two copies to delete: yours, and the one on your fork.',
            hint: '`git switch main`, `git pull upstream main`, `git push`, `git branch -d add-juice`, and `git push origin --delete add-juice`.',
            sol: `git switch main\ngit pull upstream main\ngit push\ngit branch -d add-juice\ngit push origin --delete add-juice` }
        ]
      },
      {
        id: 'g12l3', title: 'Build: a fix for somebody else’s project', blurb: 'Three stages: catch up, fix it on a branch, and polish', build: true,
        steps: [
          { t: 'learn', h: 'Your first contribution',
            md: 'The café’s menu has a spelling mistake: “Cofee”. It isn’t your project, and that needn’t stop you fixing it. This build goes from a fresh clone of your fork to a branch that’s ready to offer, the way thousands of people make their first contribution to open source.\n\nIt’s built in three stages, and your commands carry over from each stage to the next.',
            setup: G3_FORK, code: `cat menu.txt\ngit remote -v` },
          { t: 'code', q: 'Stage 1. Catch up. The original project is at `https://github.com/loop/cafe.git`. Add it as `upstream`, fetch it, bring its work into your main, and push to your fork.', starter: ``, setup: G3_FORK,
            nudge: 'Add the remote, fetch it, merge its main into yours, and push.',
            hint: '`git remote add upstream https://github.com/loop/cafe.git`, `git fetch upstream`, `git merge upstream/main`, and `git push`.',
            sol: G3_F1 },
          { t: 'code', carry: true, q: 'Stage 2. Fix it. On a branch called `fix-coffee`, write menu.txt again with its two lines, `Tea` and `Coffee`. Commit it as `Fix the spelling of coffee`, and push the branch to your fork.', setup: G3_FORK,
            starter: G3_F1 + `\n`,
            nudge: 'Start the branch from the up-to-date main. `echo` with `>` writes the first line afresh, and `>>` adds the second.',
            hint: '`git switch -c fix-coffee`, `echo "Tea" > menu.txt`, `echo "Coffee" >> menu.txt`, `git commit -am "Fix the spelling of coffee"`, and `git push -u origin fix-coffee`.',
            sol: G3_F2 },
          { t: 'code', carry: true, q: 'Stage 3. Polish. The project’s guide says a message should begin with the area it touches. Change the commit’s message to `menu: fix the spelling of coffee`, and bring your fork’s copy of the branch up to date.', setup: G3_FORK,
            starter: G3_F2 + `\n`,
            must: [[/--force-with-lease/, 'Force this push the careful way, with `--force-with-lease`: it stops if somebody else has pushed since you last looked.']],
            nudge: 'The last commit can be replaced by one with a new message. Since the branch was already pushed, the push that follows has to be forced, with a lease.',
            hint: '`git commit --amend -m "menu: fix the spelling of coffee"`, and then `git push --force-with-lease`.',
            sol: G3_F3,
            why: 'That completes Level 3. A fork, an upstream, one small branch, and a message in the project’s own style: what’s left is a button on GitHub marked “Open pull request”. Most projects are glad of exactly this kind of fix.' }
        ]
      }
    ]
  }
);
