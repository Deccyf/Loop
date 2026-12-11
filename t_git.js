/* Direct tests of the Git simulator (src/core/07-git.js), with no browser:   node t_git.js
   Each test runs commands against a set-up and looks at what one of them printed, or at where things ended up. */
const fs = require('fs'), vm = require('vm'); const c = { console, window: {} }; vm.createContext(c);
['logic.js', 'sim-sh.js', 'sim-pc.js', 'sim-rs.js', 'core.js', 'figs.js', 'courses.all.js', 'ext-git.js', 'ext-git3.js'].filter(f => fs.existsSync(__dirname + '/' + f)).forEach(f => vm.runInContext(fs.readFileSync(__dirname + '/' + f, 'utf8'), c, { filename: f }));
const G = vm.runInContext('CORE.git', c), V = n => vm.runInContext(n, c);
let pass = 0, fail = 0;
// out(setup, commands) -> what each command printed, in order
const out = (setup, cmds) => { const r = G.run(cmds.join('\n'), { setup }); const parts = r.screen.split(/^\$ .*$/m).slice(1).map(x => x.replace(/^\n/, '').replace(/\n$/, '')); parts.sim = r.sim; parts.err = r.err; return parts; };
const t = (name, ok, extra) => { if (ok) pass++; else { fail++; console.log('FAIL ' + name + (extra !== undefined ? '\n     got: ' + JSON.stringify(extra).slice(0, 400) : '')); } };
const has = (name, text, want) => t(name, String(text).indexOf(want) >= 0, text);
const lacks = (name, text, want) => t(name, String(text).indexOf(want) < 0, text);
const SHOP = V('G3_SHOP'), ONE = V('GIT_ONE'), CLONED = V('GIT_CLONED'), URL = V('GIT_URL'), FORK = V('G3_FORK'), SYNCED = V('G3_SYNCED');
let o;

// ── the basics still hold
o = out('', ['git status', 'git init', 'echo "a" > a.txt', 'git status', 'git add a.txt', 'git commit -m "First"', 'git log --oneline', 'git commit -m "Again"']);
has('status outside a repository', o[0], 'not a git repository');
has('untracked file listed', o[3], 'Untracked files');
has('commit reports the branch', o[5], '[main ');
has('log shows the commit', o[6], 'First');
has('nothing to commit', o[7], 'nothing to commit');
o = out(ONE, ['git switch -c side', 'echo "x" > x.txt', 'git add .', 'git commit -m "Side"', 'git switch main', 'git merge side', 'git branch -d side', 'git branch']);
has('fast-forward merge', o[5], 'Fast-forward');
has('merged branch deletes', o[6], 'Deleted branch side');
t('only main is left', o[7].trim() === '* main', o[7]);

// ── log: searching
o = out(SHOP, ['git log --oneline', 'git log --oneline --grep=scones', 'git log --oneline -i --grep=PRICE', 'git log --oneline -S "Tea 20"', 'git log --oneline -- prices.txt', 'git log --oneline -n 2', 'git log --oneline -3', 'git log -n 1 --stat', 'git log -p -n 1', 'git log --oneline hours.txt', 'git log --oneline --since=x', 'git log --oneline HEAD~6..HEAD~4', 'git log --oneline nothing..HEAD']);
t('log has eight commits', o[0].split('\n').length === 8, o[0]);
t('--grep finds two', o[1].split('\n').length === 2 && /Price the scones/.test(o[1]), o[1]);
t('-i ignores capitals', o[2].split('\n').length === 3, o[2]);
t('-S finds the one commit', o[3].split('\n').length === 1 && /Tidy the price list/.test(o[3]), o[3]);
t('-- file finds three', o[4].split('\n').length === 3, o[4]);
t('-n 2', o[5].split('\n').length === 2, o[5]);
t('-3', o[6].split('\n').length === 3, o[6]);
has('--stat lists files, with lines changed', o[7], ' menu.txt | 1 +\n 1 file changed, 1 insertion(+)');
has('-p shows the change', o[8], '+Soup');
has('a file without the dashes is explained', o[9], "git log -- hours.txt");
has('an unknown option names the known ones', o[10], 'This practice repository knows');
t('a range gives what the second has and the first lacks', o[11].split('\n').length === 2 && /Price the scones/.test(o[11]) && /Add scones to the menu/.test(o[11]), o[11]);
has('a range with an unknown end fails', o[12], 'unknown revision');

// ── blame, show, diff
o = out(SHOP, ['git blame prices.txt', 'git blame nothing.txt', 'git show HEAD~3', 'git show HEAD~4:prices.txt', 'git show HEAD:nothing.txt', 'git diff HEAD~4 HEAD~3', 'git diff HEAD~4 HEAD --stat', 'git diff HEAD~4..HEAD --name-only', 'git diff HEAD~1']);
t('blame gives a commit to each line', o[0].split('\n').length === 3 && new Set(o[0].split('\n').map(l => l.split(' ')[0])).size === 3, o[0]);
has('blame on a missing file', o[1], 'no such path');
has('show gives the change', o[2], '+Tea 20');
t('show REV:file prints the old version', o[3].trim() === 'Tea 2\nCoffee 3\nScones 4', o[3]);
t('show REV:file for a missing file fails', /does not exist|exists on disk|fatal/.test(o[4]), o[4]);
has('diff between two commits', o[5], '-Tea 2');
has('diff --stat', o[6], ' hours.txt  | 1 +\n menu.txt   | 2 ++\n prices.txt | 2 +-\n 3 files changed, 4 insertions(+), 1 deletion(-)');
t('diff --name-only', o[7].split('\n').sort().join(',') === 'hours.txt,menu.txt,prices.txt', o[7]);
has('diff against one commit', o[8], '+Soup');

// ── visiting the past
o = out(SHOP, ['git checkout HEAD~4', 'cat prices.txt', 'git status', 'git commit --allow-empty -m "x"', 'git revert HEAD', 'git switch -', 'git status', 'git switch --detach HEAD~1', 'git switch -c from-here', 'git log --oneline -n 1']);
has('checkout of a commit explains itself', o[0], 'detached HEAD');
has('files are the old ones', o[1], 'Tea 2');
has('status says detached', o[2], 'HEAD detached at');
t('no commits while looking at the past', /not on a branch|detached|git switch/.test(o[3]) && !!o.err, o[3]);
t('no revert while looking at the past', /not on a branch|detached|git switch/.test(o[4]), o[4]);
has('switch - goes back', o[5], "Switched to branch 'main'");
has('back on main', o[6], 'On branch main');
has('a branch can start from a visit', o[8], "Switched to a new branch 'from-here'");
has('and it starts at the visited commit', o[9], 'Add juice');
o = out(SHOP, ['git restore --source HEAD~4 prices.txt', 'git status', 'cat prices.txt', 'git restore prices.txt', 'cat prices.txt', 'git restore --source=HEAD~4 prices.txt', 'git checkout HEAD -- prices.txt', 'cat prices.txt', 'git restore --source nothing prices.txt']);
has('restore --source leaves an unstaged change', o[1], 'Changes not staged for commit');
t('with the old contents', o[2].split('\n')[0] === 'Tea 2', o[2]);
has('plain restore undoes it', o[4], 'Tea 20');
has('checkout REV -- file brings a file back', o[7], 'Tea 20');
t('restore from an unknown commit fails', /fatal|could not resolve|unknown/.test(o[8]), o[8]);
o = out(SHOP, ['git branch old HEAD~4', 'git log --oneline -n 1 old', 'git switch -c older HEAD~6', 'git log --oneline', 'git tag first HEAD~1', 'git log --oneline -n 1 first', 'git branch bad nothing']);
has('branch NAME START', o[1], 'Price the scones');
t('switch -c NAME START', o[3].split('\n').length === 2, o[3]);
has('tag NAME REV', o[5], 'Add menu');
has('a branch from an unknown commit fails', o[6], 'not a valid object name');

// ── reflog
o = out(SHOP, ['git reset --hard HEAD~3', 'git reflog -n 3', 'git reset --hard HEAD@{1}', 'git log --oneline -n 1', 'git reflog -n 2', 'git reset --hard HEAD@{99}']);
has('the reflog records a reset', o[1], 'HEAD@{0}: reset: moving to HEAD~3');
has('and the commit before it', o[1], 'HEAD@{1}: commit: Add soup');
has('HEAD@{1} goes back', o[3], 'Add soup');
has('the rescue is recorded too', o[4], 'reset: moving to HEAD@{1}');
t('an entry that does not exist fails', !!o.err, o[5]);
o = out(V('G3_GONE'), ['git branch', 'git reflog -n 2', 'git branch drinks HEAD@{1}', 'git log --oneline drinks']);
t('the branch is gone', o[0].trim() === '* main', o[0]);
has('the reflog still has its commit', o[1], 'commit: Add lemonade');
t('and it comes back whole', o[3].split('\n').length === 3, o[3]);
o = out(V('G3_TYPO'), ['git commit --amend -m "Add scones"', 'git reflog -n 2', 'git log --oneline']);
has('amend is in the reflog', o[1], 'commit (amend): Add scones');
t('amend replaces, and adds nothing', o[2].split('\n').length === 2 && !/scnoes/.test(o[2]), o[2]);

// ── bisect
o = out(SHOP, ['git bisect good', 'git bisect start', 'git bisect bad', 'git bisect good HEAD~7', 'git status', 'git bisect good', 'git bisect bad', 'git bisect bad', 'git bisect reset', 'git status']);
has('bisect must be started', o[0], 'git bisect start');
has('waiting for a good commit', o[2], 'waiting for good');
has('it picks the middle', o[3], 'Price the scones');
has('status says bisecting', o[4], 'bisecting');
has('second step', o[5], 'Add opening hours');
has('third step', o[6], 'Tidy the price list');
has('the first bad commit is named', o[7], 'is the first bad commit');
has('reset returns to the branch', o[8], "Switched to branch 'main'");
has('and status is ordinary again', o[9], 'On branch main');
o = out(SHOP, ['git bisect start', 'git bisect bad', 'git bisect good HEAD~7', 'git bisect bad', 'git bisect bad', 'git bisect bad']);
t('a bug in the oldest suspect is found', /Add prices|is the first bad commit/.test(o[o.length - 1]) && /first bad commit/.test(o.join('\n')), o);

// ── amend and squash
o = out(V('G3_FORGOT'), ['git add prices.txt', 'git commit --amend --no-edit', 'git log -n 1 --stat', 'git status']);
has('--no-edit keeps the message', o[1], 'Add soup');
has('the amended commit holds both files', o[2], ' prices.txt | 1 +');
has('nothing is left over', o[3], 'nothing to commit');
o = out(V('G3_MESSY'), ['git merge --squash cakes', 'git status', 'git log --oneline', 'git commit -m "Add the cakes list"', 'git branch -d cakes', 'git branch -D cakes', 'git log --oneline']);
has('a squash stops before committing', o[0], 'not updating HEAD');
has('with the changes staged', o[1], 'new file:   cakes.txt');
t('and no new commit yet', o[2].split('\n').length === 1, o[2]);
has('small d refuses after a squash', o[4], 'not fully merged');
has('capital D deletes', o[5], 'Deleted branch cakes');
t('main gained one commit', o[6].split('\n').length === 2, o[6]);
o = out(V('G3_WIP'), ['git reset --soft HEAD~3', 'git status', 'git commit -m "Add opening hours"', 'git log --oneline']);
has('a soft reset keeps the work staged', o[1], 'new file:   hours.txt');
t('three commits became one', o[3].split('\n').length === 2, o[3]);

// ── pushing a rewritten branch
o = out(V('G3_PUSHED'), ['git status', 'git commit --amend -m "Add scones"', 'git status', 'git push', 'git push --force-with-lease', 'git status']);
has('status knows the branch it follows', o[0], "up to date with 'origin/cakes'");
has('after an amend the two have diverged', o[2], 'have diverged');
has('a plain push is refused as not a fast-forward', o[3], 'non-fast-forward');
has('a push with a lease goes through', o[4], 'forced update');
has('and the two agree again', o[5], "up to date with 'origin/cakes'");
o = out(V('G3_PUSHED') + '\n!teammate ' + URL + ' "Unrelated" x.txt "x"', ['git commit --amend -m "Add scones"', 'git push --force-with-lease', 'git push -f']);
has('a lease lets an unseen branch through when nobody touched it', o[1], 'forced update');
o = out(CLONED + '\n!teammate ' + URL + ' "Theirs" t.txt "t"', ['echo "m" > m.txt', 'git add .', 'git commit -m "Mine"', 'git push', 'git push --force-with-lease', 'git status', 'git pull', 'git push']);
has('a push behind a teammate is told to fetch first', o[3], 'fetch first');
has('a lease stops when somebody else has pushed', o[4], 'stale info');
has('pull brings their commit in', o[6], 'Merge made');
t('and then the push is accepted', !/rejected/.test(o[7]) && /main -> main/.test(o[7]), o[7]);

// ── forks
o = out(FORK, ['git remote -v', 'git remote add upstream ' + URL, 'git remote add upstream ' + URL, 'git fetch upstream', 'git branch -r', 'git log --oneline main..upstream/main', 'git status', 'git merge upstream/main', 'git status', 'git push upstream main', 'git push', 'git branch -a']);
has('origin is the fork', o[0], 'github.com/you/cafe.git');
has('a remote cannot be added twice', o[2], 'already exists');
has('fetch brings a new remote branch', o[3], 'upstream/main');
t('branch -r lists both remotes', /origin\/main/.test(o[4]) && /upstream\/main/.test(o[4]), o[4]);
has('a range shows what upstream has', o[5], 'Add scones');
has('ahead after the merge', o[8], "ahead of 'origin/main' by 1 commit");
has('the original refuses a push', o[9], '403');
has('the fork accepts it', o[10], 'main -> main');
has('branch -a marks remote branches', o[11], 'remotes/upstream/main');
o = out(V('G3_BEHIND'), ['git fetch --all', 'git pull --rebase upstream main', 'git log --oneline', 'git push --force-with-lease', 'git remote rename upstream source', 'git remote', 'git fetch source', 'git remote rename nothing x']);
has('fetch --all reaches every remote', o[0], 'upstream/main');
t('pull --rebase replays the branch on top', o[2].split('\n').length === 4 && /^\w+ \(HEAD -> add-juice.*\) Add juice/.test(o[2]) && /Add opening hours/.test(o[2].split('\n')[1]), o[2]);
has('and the fork takes it with a lease', o[3], 'forced update');
t('a remote can be renamed', o[5].split('\n').sort().join(',') === 'origin,source', o[5]);
t('and still fetched', !o[6] || !/fatal/.test(o[6]), o[6]);
has('renaming a remote that is not there fails', o[7], 'No such remote');
o = out(V('G3_JUICED'), ['git branch -d add-juice', 'git switch main', 'git branch -d add-juice', 'git pull upstream main', 'git branch -d add-juice', 'git push origin --delete add-juice', 'git push origin --delete add-juice', 'git push upstream --delete main', 'git branch -a', 'git push']);
has('the current branch cannot be deleted', o[0], 'Cannot delete branch');
has('nor one whose work main lacks', o[2], 'not fully merged');
has('the merged pull request arrives from upstream', o[3], 'Fast-forward');
has('and then the branch deletes', o[4], 'Deleted branch add-juice');
has('the fork copy is deleted', o[5], '[deleted]');
has('once only', o[6], 'remote ref does not exist');
has('nothing can be deleted from the original', o[7], '403');
lacks('the branch is gone from every list', o[8], 'add-juice');

// ── the judge: where things ended up
const chk = (setup, sol, code, extra) => G.check(Object.assign({ setup, sol }, extra || {}), code);
t('same commands pass', chk(SHOP, 'git tag v1 HEAD~1', 'git tag v1 HEAD~1').ok);
t('a tag by ID is the same tag', chk(SHOP, 'git tag v1 HEAD~1', 'git tag v1 60defde').ok);
t('a tag on another commit fails', !chk(SHOP, 'git tag v1 HEAD~1', 'git tag v1 HEAD').ok);
has('a missing tag is asked for with its commit', chk(SHOP, 'git tag v1 HEAD~1', '').msg, 'and the commit it belongs on');
lacks('a missing tag at the tip is asked for plainly', chk(SHOP, 'git tag v1', '').msg, 'belongs on');
has('finishing in the past is noticed', chk(SHOP, 'git tag v1 HEAD~1', 'git checkout HEAD~1\ngit tag v1').msg, 'git switch -');
has('finishing mid-bisect is noticed', chk(SHOP, 'git log', 'git bisect start\ngit bisect bad\ngit bisect good HEAD~7').msg, 'git bisect reset');
has('a missing remote is asked for by name and address', chk(FORK, 'git remote add upstream ' + URL, '').msg, 'git remote add upstream ' + URL);
has('a remote with the wrong address is noticed', chk(FORK, 'git remote add upstream ' + URL, 'git remote add upstream https://github.com/x/y.git').msg, 'wrong address');
t('an extra remote does no harm', chk(FORK, 'git remote add upstream ' + URL, 'git remote add upstream ' + URL + '\ngit remote add other https://github.com/x/y.git').ok);
has('a branch left on GitHub is noticed', chk(V('G3_JUICED'), 'git switch main\ngit pull upstream main\ngit push\ngit branch -d add-juice\ngit push origin --delete add-juice', 'git switch main\ngit pull upstream main\ngit push\ngit branch -d add-juice').msg, 'git push origin --delete add-juice');
has('a commit missing from the middle is named', chk(V('G3_BEHIND'), 'git fetch upstream\ngit rebase upstream/main', 'git fetch upstream').msg, 'should come before');
t('a word the task insists on', !chk(SHOP, 'git revert HEAD', 'git revert HEAD', { must: [[/--no-edit/, 'say it']] }).ok);
t('a word the task forbids', !chk(SHOP, 'git revert HEAD', 'git revert HEAD', { mustNot: [[/revert/, 'not that']] }).ok);

// ── what real Git prints, checked against git 2.43 and Git's own source (December 2026)
o = out(ONE, ['git tag v1.0', 'git branch side', 'git log --oneline -n 1']);
has('decorations: HEAD, then tags, then other branches', o[2], '(HEAD -> main, tag: v1.0, side)');
o = out(CLONED, ['git tag v2.0', 'git log --oneline -n 1']);
has('decorations: a tag comes before origin/main', o[1], '(HEAD -> main, tag: v2.0, origin/main)');
o = out(ONE, ['git switch -c side', 'echo "x" > x.txt', 'git add .', 'git commit -m "Side"', 'git switch main', 'git cherry-pick side', 'git log --oneline -n 1 side', 'git log --oneline -n 1']);
t('cherry-pick makes a copy with an ID of its own', o[6].slice(0, 7) !== o[7].slice(0, 7) && /Side/.test(o[7]), o[6] + ' / ' + o[7]);
o = out(ONE, ['git switch -c side', 'echo "x" > x.txt', 'git add .', 'git commit -m "Side"', 'git switch main', 'git merge --squash side']);
has('squash merge of a branch that is simply ahead', o[5], 'Fast-forward\nSquash commit -- not updating HEAD\n x.txt | 1 +');
o = out(ONE, ['echo "Jam" >> menu.txt', 'git commit -am "Two"', 'git checkout HEAD~1']);
has('detached HEAD: git’s own advice', o[2], "You are in 'detached HEAD' state. You can look around, make experimental");
has('detached HEAD: how to undo it', o[2], 'Or undo this operation with:\n\n  git switch -');
o = out(CLONED, ['git fetch']);
t('nothing new to fetch says nothing', o[0] === '', o[0]);
console.log((fail ? 'FAIL' : 'PASS') + ': ' + pass + ' of ' + (pass + fail) + ' Git simulator tests');
process.exit(fail ? 1 : 0);
