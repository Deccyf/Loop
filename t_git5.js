// Tests for what the practice Git gained for Level 5: rebase --onto, commit --fixup and --autosquash, switching that carries changes,
// the stash in depth, worktrees, log --grep patterns, signing with an SSH key, hooks, protected branches, and gh pr.  Run: node t_git5.js
const fs = require('fs'), vm = require('vm'); const c = { console, window: {} }; vm.createContext(c);
['sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js'].forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const G = vm.runInContext('CORE.git', c);
let pass = 0, fail = 0;
const out = (setup, cmds) => { const r = G.run(cmds.join('\n'), { setup }); r.outs.err = r.err; r.outs.sim = r.sim; return r.outs; };
const t = (name, ok, got) => { if (ok) pass++; else { fail++; console.log('FAIL ' + name + '\n     got: ' + JSON.stringify(got)); } };
const ONE = 'git init\necho "Tea" > menu.txt\necho "Mon-Fri" > hours.txt\ngit add .\ngit commit -m "Start"';
const ONTO = ONE + '\ngit switch -c side\necho "Cocoa" >> menu.txt\ngit commit -am "Cocoa"\ngit switch -c mine\necho "a" > a.txt\ngit add .\ngit commit -m "A"\necho "b" > b.txt\ngit add .\ngit commit -m "B"\ngit switch main\necho "x" > x.txt\ngit add .\ngit commit -m "X"\ngit switch mine';
const URL = 'https://github.com/team/cafe';
const HUB = '!hub ' + URL + '\nmkdir -p .github\ncat > .github/CODEOWNERS << \'EOF\'\n*   @grace\nprices.txt   @alan\nEOF\necho "Tea" > menu.txt\necho "Tea 3" > prices.txt\ngit add .\ngit commit -m "Start"\n!end\n!protect ' + URL + ' main\ngit clone ' + URL + '\ncd cafe';
const KEY = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIK7v2qXh9LwG3dTs8mRbE1nYc5Fz0pUoJ4kAi6VeSyQd';
const log1 = o => o.split('\n').map(l => l.replace(/^\w{7} (\([^)]*\) )?/, ''));

// ── rebase --onto, fixups and --autosquash
let o = out(ONTO, ['git log --oneline main..mine', 'git rebase --onto main side mine', 'git log --format=%s', 'git rebase --onto main side', 'git rebase --onto nothing side', 'git rebase main nowhere']);
t('the range shows the borrowed commit', log1(o[0]).join(',') === 'B,A,Cocoa', o[0]);
t('--onto reports a rebase', o[1] === 'Successfully rebased and updated refs/heads/mine.', o[1]);
t('--onto leaves the borrowed commit behind', o[2] === 'B\nA\nX\nStart', o[2]);
t('a second --onto has nothing to do', o[3] === 'Current branch mine is up to date.', o[3]);
t('an --onto that names nothing', o[4] === "fatal: Does not point to a valid commit 'nothing'", o[4]);
t('a branch that isn\'t there', o[5] === "fatal: no such branch/commit 'nowhere'", o[5]);
o = out(ONTO, ['git switch main', 'git rebase --onto main side mine', 'git branch']);
t('naming the branch switches to it first', /\* mine/.test(o[2]), o[2]);
o = out(ONTO, ['git rebase --onto HEAD~2 HEAD~1', 'git log --format=%s', 'ls']);
t('--onto drops a commit from the middle', o[1] === 'B\nCocoa\nStart' && !/a\.txt/.test(o[2]), o);
o = out(ONTO, ['echo "aa" > a.txt', 'git add a.txt', 'git commit --fixup=HEAD~1', 'git rebase side', 'git log --format=%s -n 1', 'git rebase --autosquash side', 'git log --format=%s', 'git show HEAD~1:a.txt', 'git commit --fixup=nothing']);
t('a fixup is named after the commit it mends', /^\[mine \w{7}\] fixup! A\n 1 file changed$/.test(o[2]), o[2]);
t('a plain rebase leaves the fixup where it is', o[4] === 'fixup! A', o[4]);
t('--autosquash folds it in, even with nothing else to do', o[5] === 'Successfully rebased and updated refs/heads/mine.' && o[6] === 'B\nA\nCocoa\nStart', o.slice(5, 7));
t('the mend is in the right commit', o[7] === 'aa', o[7]);
t('a fixup of nothing', o[8] === "fatal: could not lookup commit 'nothing'", o[8]);

// ── switching with work in progress
const SIDE = ONE + '\ngit switch -c drinks\necho "Cola" >> menu.txt\ngit commit -am "Cola"\ngit switch main';
o = out(SIDE, ['echo "Sat" >> hours.txt', 'git switch drinks', 'cat hours.txt', 'echo "Soup" >> menu.txt', 'git switch main']);
t('a change to a file both branches share comes along', o[1] === "M\thours.txt\nSwitched to branch 'drinks'" && o[2] === 'Mon-Fri\nSat', o.slice(1, 3));
t('only the file that would be overwritten is named', o[4] === 'error: Your local changes to the following files would be overwritten by checkout:\n\tmenu.txt\nPlease commit your changes or stash them before you switch branches.\nAborting', o[4]);
o = out(SIDE, ['echo "new" > new.txt', 'git add new.txt', 'git switch drinks', 'git status']);
t('a staged new file comes along too', o[2] === "A\tnew.txt\nSwitched to branch 'drinks'" && /new file: +new\.txt/.test(o[3]), o.slice(2));
o = out(ONE + '\ngit switch -c other\necho "x" > x.txt\ngit add .\ngit commit -m "X"\ngit switch main', ['echo "mine" > x.txt', 'git switch other']);
t('an untracked file in the way', /^error: The following untracked working tree files would be overwritten by checkout:\n\tx\.txt\nPlease move or remove them before you switch branches\.\nAborting$/.test(o[1]), o[1]);

// ── the stash in depth
o = out(SIDE, ['echo "Soup" >> menu.txt', 'git stash push -m "soup, half done"', 'echo "Sat" >> hours.txt', 'git stash', 'git stash list', 'git stash show stash@{1}', 'git stash show -p 1', 'git stash pop stash@{1}', 'git stash list', 'git stash drop', 'git stash pop', 'git stash drop stash@{3}']);
t('a stash with a name', o[1] === 'Saved working directory and index state On main: soup, half done', o[1]);
t('the list names both kinds', /^stash@\{0\}: WIP on main: \w{7} Start\nstash@\{1\}: On main: soup, half done$/.test(o[4]), o[4]);
t('show gives a summary', o[5] === ' menu.txt | 1 +\n 1 file changed, 1 insertion(+)', o[5]);
t('show -p gives the change', /\+Soup/.test(o[6]) && !/Sat/.test(o[6]), o[6]);
t('pop with a name says which it dropped', /\nDropped stash@\{1\} \(\w{7}\)$/.test(o[7]) && o[8] === o[4].split('\n')[0], o.slice(7, 9));
t('drop on its own drops the newest', /^Dropped refs\/stash@\{0\} \(\w{7}\)$/.test(o[9]), o[9]);
t('with none left', o[10] === 'No stash entries found.', o[10]);
o = out(SIDE, ['echo "x" > new.txt', 'git stash', 'git stash -u', 'ls', 'git stash apply', 'ls', 'git stash list', 'git stash drop stash@{3}']);
t('a new file alone is not stashed', o[1] === 'No local changes to save', o[1]);
t('-u takes it', /^Saved working directory/.test(o[2]) && o[3] === 'hours.txt  menu.txt', o.slice(2, 4));
t('apply brings it back and keeps the stash', /new\.txt/.test(o[5]) && /^stash@\{0\}/.test(o[6]), o.slice(5, 7));
t('a stash that isn\'t there', o[7] === 'error: stash@{3} is not a valid reference', o[7]);
o = out(SIDE, ['echo "Sat" >> hours.txt', 'git stash', 'git switch drinks', 'git stash pop', 'cat menu.txt']);
t('a stash brings back only what it changed', o[4] === 'Tea\nCola', o[4]);

// ── worktrees
const CL = '!hub ' + URL + '\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Start"\n!end\ngit clone ' + URL + '\ncd cafe\ngit switch -c work\necho "Soup" >> menu.txt';
o = out(CL, ['git worktree add -b fix ../fix main', 'git worktree list', 'cd ../fix', 'pwd', 'cat menu.txt', 'echo "x" > x.txt', 'git add x.txt', 'git commit -m "Fix"', 'git switch work', 'cd ../cafe', 'cat menu.txt', 'git log --format=%s fix', 'git branch', 'git branch -d fix', 'git worktree add ../again fix', 'git worktree add ../fix main']);
t('add a worktree on a new branch', /^Preparing worktree \(new branch 'fix'\)\nHEAD is now at \w{7} Start$/.test(o[0]), o[0]);
t('the list lines up', /^\/home\/you\/project\/cafe {2}\w{7} \[work\]\n\/home\/you\/project\/fix {3}\w{7} \[fix\]$/.test(o[1]), o[1]);
t('cd ../fix goes beside', o[3] === '/home/you/project/fix' && o[4] === 'Tea', o.slice(3, 5));
t('a branch is open in one place at a time', o[8] === "fatal: 'work' is already used by worktree at '/home/you/project/cafe'", o[8]);
t('your own folder is untouched', o[10] === 'Tea\nSoup', o[10]);
t('a commit in one is seen from the other', o[11] === 'Fix\nStart', o[11]);
t('git branch marks the other worktree\'s branch', o[12] === '+ fix\n  main\n* work', o[12]);
t('it can\'t be deleted while it\'s checked out', o[13] === "error: cannot delete branch 'fix' used by worktree at '/home/you/project/fix'", o[13]);
t('nor checked out twice', o[14] === "fatal: 'fix' is already used by worktree at '/home/you/project/fix'", o[14]);
t('a folder that is there already', o[15] === "fatal: '../fix' already exists", o[15]);
o = out(CL, ['git worktree add ../fix', 'git worktree add ../old HEAD', 'git worktree list', 'cd ../fix', 'echo "x" >> menu.txt', 'cd ../cafe', 'git worktree remove ../fix', 'git worktree remove ../cafe', 'git worktree remove ../nowhere', 'git worktree remove --force ../fix', 'git worktree list', 'git worktree add fix']);
t('no branch named: one called after the folder', /^Preparing worktree \(new branch 'fix'\)/.test(o[0]), o[0]);
t('a commit: a detached HEAD', /^Preparing worktree \(detached HEAD \w{7}\)/.test(o[1]) && /\(detached HEAD\)/.test(o[2]), o.slice(1, 3));
t('a worktree with changes isn\'t removed', o[6] === "fatal: '../fix' contains modified or untracked files, use --force to delete it", o[6]);
t('nor the main one', o[7] === "fatal: '../cafe' is a main working tree", o[7]);
t('nor something that isn\'t one', o[8] === "fatal: '../nowhere' is not a working tree", o[8]);
t('--force removes it', o[9] === '' && !/\/fix /.test(o[10]), o.slice(9, 11));
t('a worktree goes beside the project', /starts with \.\.\//.test(o[11]), o[11]);

// ── git add with a folder, chmod
o = out(ONE, ['mkdir -p hooks', 'echo "a" > hooks/one', 'echo "b" > hooks/two', 'git add hooks', 'git status', 'chmod +x hooks/none', 'chmod +x']);
t('a folder adds every file in it', /new file: +hooks\/one\n\tnew file: +hooks\/two/.test(o[4]), o[4]);
t('chmod on a missing file', o[5] === "chmod: cannot access 'hooks/none': No such file or directory", o[5]);
t('chmod with nothing to change', o[6] === "chmod: missing operand after '+x'", o[6]);

// ── log --grep is a pattern
const CONV = 'git init\necho a > a\ngit add .\ngit commit -m "feat: one"\necho b >> a\ngit commit -am "fix: two"\necho c >> a\ngit commit -am "docs: feat is not here"\necho d >> a\ngit commit -am "Price (each)"';
o = out(CONV, ['git log --grep="^feat" --format=%s', 'git log --grep=feat --format=%s', 'git log -E --grep="^(feat|fix):" --format=%s', 'git log --grep="^feat" --grep="^fix" --format=%s', 'git log --grep="(each)" --format=%s', 'git log -E --grep="(" --format=%s', 'git log -i --grep="^FIX" --format=%s']);
t('^ means the start of the message', o[0] === 'feat: one', o[0]);
t('without it, anywhere', o[1] === 'docs: feat is not here\nfeat: one', o[1]);
t('-E for alternatives', o[2] === 'fix: two\nfeat: one', o[2]);
t('two --grep options: either one', o[3] === 'fix: two\nfeat: one', o[3]);
t('brackets are plain in a basic pattern', o[4] === 'Price (each)', o[4]);
t('a pattern that can\'t be read', /^fatal: command line, '\(': /.test(o[5]), o[5]);
t('-i ignores capitals', o[6] === 'fix: two', o[6]);

// ── signing with an SSH key
const SIGN = 'echo "you@example.com ' + KEY + '" > ~/.ssh/allowed_signers\ngit config --global gpg.ssh.allowedSignersFile ~/.ssh/allowed_signers\n' + ONE;
o = out(SIGN, ['echo "x" >> menu.txt', 'git commit -S -am "Signed"', 'git config gpg.format ssh', 'git commit -S -am "Signed"', 'git config user.signingkey ~/.ssh/id_rsa.pub', 'git commit -S -am "Signed"', 'git config user.signingkey ~/.ssh/id_ed25519.pub', 'git config user.signingkey', 'git commit -S -am "Signed"', 'git log --show-signature -n 1', 'git log --format="%G? %s"', 'git log --oneline --show-signature -n 1']);
t('GPG has no key', /^error: gpg failed to sign the data:\n[\s\S]*No secret key\n\nfatal: failed to write commit object$/.test(o[1]), o[1]);
t('no key named', o[3] === 'error: user.signingKey needs to be set for ssh signing\nfatal: failed to write commit object', o[3]);
t('a key that isn\'t there', o[5] === "error: Couldn't load public key /home/you/.ssh/id_rsa.pub: No such file or directory\nfatal: failed to write commit object", o[5]);
t('~ is the home folder', o[7] === '/home/you/.ssh/id_ed25519.pub', o[7]);
t('the signature is checked', /^commit \w{7} \(HEAD -> main\)\nGood "git" signature for you@example\.com with ED25519 key SHA256:\S+\nAuthor: You <you@example\.com>/.test(o[9]), o[9]);
t('%G? is G or N', o[10] === 'G Signed\nN Start', o[10]);
t('with --oneline, the signature comes first', /^Good "git" signature[^\n]*\n\w{7} \(HEAD -> main\) Signed$/.test(o[11]), o[11]);
o = out(SIGN, ['git config gpg.format ssh', 'git config user.signingkey ~/.ssh/id_ed25519.pub', 'git config commit.gpgsign true', 'echo "x" >> menu.txt', 'git commit -am "Auto"', 'git log --format=%G? -n 1', 'git commit --amend --no-gpg-sign --no-edit', 'git log --format=%G? -n 1']);
t('commit.gpgsign signs every commit', o[5] === 'G', o[5]);
t('a signed commit and an unsigned one are different commits', o[4].slice(6, 13) !== o[6].slice(6, 13) && o[7] === 'N', o);
o = out(ONE + '\ngit config gpg.format ssh\ngit config user.signingkey ~/.ssh/id_ed25519.pub', ['echo x >> menu.txt', 'git commit -S -am "S"', 'git log --show-signature -n 1', 'cat ~/.ssh/id_ed25519.pub']);
t('checking needs the allowed signers', /\nerror: gpg\.ssh\.allowedSignersFile needs to be configured and exist for ssh signature verification\nNo signature\n/.test(o[2]), o[2]);
t('the public key can be read', o[3] === KEY + ' you@example.com', o[3]);

// ── hooks
const HOOK = (name, body) => 'cat > .git/hooks/' + name + " << 'EOF'\n#!/bin/sh\n" + body + '\nEOF';
const hk = G.run([HOOK('pre-commit', 'if git diff --cached | grep -q "^+password"; then\n  echo "No passwords"\n  exit 1\nfi'), 'echo "password=x" > s.txt', 'git add s.txt', 'git commit -m "S"', 'chmod +x .git/hooks/pre-commit', 'git reset --soft HEAD~1', 'git commit -m "S"', 'git status', 'git commit --no-verify -m "S"', 'ls', 'git rm s.txt', 'git commit -m "Gone"'].join('\n'), { setup: ONE }).outs;
t('a hook that can\'t run is skipped, with a hint', /^hint: The '\.git\/hooks\/pre-commit' hook was ignored because it's not set as executable\.\nhint: You can disable this warning with `git config advice\.ignoredHook false`\.\n\[main \w{7}\] S/.test(hk[3]), hk[3]);
t('a failing pre-commit stops the commit', hk[6] === 'No passwords' && /new file: +s\.txt/.test(hk[7]), hk.slice(6, 8));
t('--no-verify skips it', /^\[main \w{7}\] S/.test(hk[8]), hk[8]);
t('the hook is no file of the project\'s', hk[9] === 'hours.txt  menu.txt  s.txt', hk[9]);
t('a removed line doesn\'t count', /^\[main \w{7}\] Gone/.test(hk[11]), hk[11]);
const cm = G.run([HOOK('commit-msg', 'if ! grep -qE "^(feat|fix): " "$1"; then\n  echo "Say feat: or fix:"\n  exit 1\nfi'), 'chmod +x .git/hooks/commit-msg', 'echo x >> menu.txt', 'git commit -am "stuff"', 'git commit -am "feat: x"'].join('\n'), { setup: ONE });
t('commit-msg reads the message', cm.outs[3] === 'Say feat: or fix:' && /^\[main \w{7}\] feat: x/.test(cm.outs[4]), cm.outs);
t('a stopped commit is an error with a reason', /\(stopped by the commit-msg hook\)$/.test(cm.err), cm.err);
const sh = G.run(['mkdir -p .githooks', "cat > .githooks/pre-commit << 'EOF'\n#!/bin/sh\necho \"on $(git branch --show-current)\"\nexit 1\nEOF", 'chmod +x .githooks/pre-commit', 'echo x >> menu.txt', 'git commit -am "One"', 'git config core.hooksPath .githooks', 'git commit -am "Two"'].join('\n'), { setup: ONE });
t('core.hooksPath runs hooks from a folder of the project', /^\[main \w{7}\] One/.test(sh.outs[4]) && sh.outs[6] === 'on main', sh.outs);

// ── protected branches and pull requests
o = out(HUB, ['echo "Tea 2" > prices.txt', 'git commit -am "Tea 2"', 'git push', 'git switch -c fix', 'gh pr create --title "Tea" --body "2"', 'git push -u origin fix', 'gh pr create --title "Tea"', 'gh pr create --title "Tea" --body "2"', 'gh pr create --title "Tea" --body "2"', 'gh pr view', 'gh pr merge', 'gh pr merge --squash', 'gh pr list', 'gh pr view 9']);
t('a protected branch turns a push away', o[2] === 'remote: error: GH006: Protected branch update failed for refs/heads/main.\nremote: error: Changes must be made through a pull request.\nTo ' + URL + '\n ! [remote rejected] main -> main (protected branch hook declined)\nerror: failed to push some refs to \'' + URL + "'", o[2]);
t('a pull request needs the branch on GitHub', o[4] === 'aborted: you must first push the current branch to a remote, or use the --head flag', o[4]);
t('and a title and a body', o[6] === 'must provide `--title` and `--body` (or `--fill` or `fill-first` or `--fillverbose`) when not running interactively', o[6]);
t('gh pr create gives the address', o[7] === '\nCreating pull request for fix into main in team/cafe\n\nhttps://github.com/team/cafe/pull/1', o[7]);
t('one pull request for a branch', o[8] === 'a pull request for branch "fix" into branch "main" already exists:\nhttps://github.com/team/cafe/pull/1', o[8]);
t('gh pr view, with the code owner asked', o[9] === 'Tea team/cafe#1\nOpen • you wants to merge 1 commit into main from fix • less than a minute ago\n+1 -1 • No checks\nReviewers: alan (Requested)\n\n  2\n\nView this pull request on GitHub: https://github.com/team/cafe/pull/1', o[9]);
t('a way of merging has to be named', o[10] === '--merge, --rebase, or --squash required when not running interactively', o[10]);
t('no approval, no merge', /^X Pull request team\/cafe#1 is not mergeable: the base branch policy prohibits the merge\.\nTo have the pull request merged/.test(o[11]), o[11]);
t('gh pr knows three things', /gh run list and gh run view/.test(o[12]) && /gh pr create, gh pr view and gh pr merge/.test(o[12]), o[12]);
t('a number that isn\'t there', /Could not resolve to a PullRequest with the number of 9/.test(o[13]), o[13]);
const AP = HUB + '\n!approves ' + URL + ' grace\n!approves ' + URL + ' alan\ngit switch -c two\necho "Scones" >> menu.txt\ngit commit -am "Add scones"\necho "Scones 3" >> prices.txt\ngit commit -am "Price scones"\ngit push -u origin two\ngh pr create --title "Scones" --body "Yes"';
o = out(AP, ['gh pr view', 'gh pr merge --merge', 'git switch main', 'git pull', 'git log --format=%s', 'gh pr merge 1 --squash']);
t('a change to two owners\' files asks both', /Reviewers: alan \(Approved\), grace \(Approved\)/.test(o[0]), o[0]);
t('merge', o[1] === '✓ Merged pull request team/cafe#1 (Scones)' && o[4] === 'Merge pull request #1 from team/two\nPrice scones\nAdd scones\nStart', o);
t('already merged', o[5] === '! Pull request team/cafe#1 was already merged', o[5]);
o = out(AP, ['gh pr merge --squash --delete-branch', 'git log --format=%s', 'git branch']);
t('squash, and the branch deleted here and there', o[0] === '✓ Squashed and merged pull request team/cafe#1 (Scones)\n✓ Deleted local branch two and switched to branch main\n✓ Deleted remote branch two' && o[1] === 'Scones (#1)\nStart' && o[2] === '* main', o);
o = out(AP, ['gh pr merge --rebase', 'git fetch', 'git log --format=%s origin/main', 'git log --format=%h two', 'git log --format=%h origin/main']);
t('rebase: the same messages, new commits', o[0] === '✓ Rebased and merged pull request team/cafe#1 (Scones)' && o[2] === 'Price scones\nAdd scones\nStart' && o[3].split('\n')[0] !== o[4].split('\n')[0], o);
o = out(HUB + '\ngit switch -c only\necho "Soup" >> menu.txt\ngit commit -am "Add soup"\ngit push -u origin only\ngh pr create --title "Soup on the menu" --body "x"', ['gh pr view', 'gh pr merge --squash']);
t('a change only to the catch-all\'s files asks grace', /Reviewers: grace \(Requested\)/.test(o[0]), o[0]);
o = out('!hub ' + URL + '\necho a > a\ngit add .\ngit commit -m "A"\n!end\ngit clone ' + URL + '\ncd cafe\ngit switch -c same\ngit push -u origin same', ['gh pr create --title "x" --body "y"', 'gh pr merge --squash']);
t('no commits, no pull request', o[0] === 'pull request create failed: GraphQL: No commits between main and same (createPullRequest)', o[0]);
t('no pull request to merge', o[1] === 'no pull requests found for branch "same"', o[1]);

// ── judging: hooks are judged by what they do, and stashes and pull requests by name
const step = { setup: ONE, sol: HOOK('pre-commit', 'if git diff --cached | grep -q "^+password"; then\n  exit 1\nfi') + '\nchmod +x .git/hooks/pre-commit', verify: [['echo "password=x" >> menu.txt\ngit commit -am "P"\ngit log --oneline -n 1', 'lets a password through']] };
t('verify: the model answer passes', G.check(step, step.sol).ok, G.check(step, step.sol));
t('verify: a hook that does nothing fails', G.check(step, HOOK('pre-commit', 'exit 0') + '\nchmod +x .git/hooks/pre-commit').msg === 'lets a password through', G.check(step, HOOK('pre-commit', 'exit 0') + '\nchmod +x .git/hooks/pre-commit'));
t('verify: written another way, it passes', G.check(step, HOOK('pre-commit', 'git diff --cached | grep -q "^+password" && exit 1\nexit 0') + '\nchmod +x .git/hooks/pre-commit').ok, G.check(step, HOOK('pre-commit', 'git diff --cached | grep -q "^+password" && exit 1\nexit 0') + '\nchmod +x .git/hooks/pre-commit'));
const st2 = { setup: SIDE + '\necho "Soup" >> menu.txt', sol: 'git stash push -m "soup"' };
t('a stash must have the name asked for', /should be saved with the message “soup”/.test(G.check(st2, 'git stash').msg), G.check(st2, 'git stash'));

console.log((fail ? 'FAIL: ' : 'PASS: ') + pass + ' of ' + (pass + fail) + ' Git Level 5 simulator tests');
process.exit(fail ? 1 : 0);
