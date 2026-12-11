  /* ── Git: a small simulator, so version-control lessons run for real ──
     One terminal, a project folder, and a pretend GitHub. Commit ids are worked out from the content, so the same steps always give the same ids. */
  var GIT = (function () {
    function hash(s) { var a = 5381, b = 52711, i, c; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = ((a << 5) + a + c) >>> 0; b = ((b << 5) + b ^ c) >>> 0; } return (('0000000' + a.toString(16)).slice(-4) + ('0000000' + b.toString(16)).slice(-3)); }
    function words(line) {                               // splits a command line, keeping quoted text together
      var out = [], cur = '', q = '', had = false, i, c;
      for (i = 0; i < line.length; i++) {
        c = line.charAt(i);
        if (q) { if (c === q) q = ''; else cur += c; }
        else if (c === '"' || c === "'") { q = c; had = true; }
        else if (c === ' ' || c === '\t') { if (cur !== '' || had) { out.push(cur); cur = ''; had = false; } }
        else if (c === '>') { if (cur !== '' || had) { out.push(cur); cur = ''; had = false; } if (line.charAt(i + 1) === '>') { out.push('>>'); i++; } else out.push('>'); }
        else cur += c;
      }
      if (cur !== '' || had) out.push(cur);
      return out;
    }
    var keys = function (o) { return Object.keys(o).sort(); };
    var same = function (a, b) { var ka = keys(a), kb = keys(b); return ka.length === kb.length && ka.every(function (k) { return a[k] === b[k]; }); };
    var copy = function (o) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = o[k]; }); return r; };
    var treeText = function (t) { return keys(t).map(function (k) { return k + '\u0001' + t[k]; }).join('\u0002'); };
    var plural = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };

    /* The practice computer's SSH key, made earlier with ssh-keygen, which Level 5 signs commits with. Made up, like everything here. */
    var KEY = 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIK7v2qXh9LwG3dTs8mRbE1nYc5Fz0pUoJ4kAi6VeSyQd', KEYFP = 'SHA256:qX4mJ8vT2bLk9sWcR7nYd1fE5hA3uZ6pGoN0iVtKyHc';
    function Sim() {
      this.root = { name: 'project', files: {}, repo: null, sub: {} };
      this.cur = this.root; this.hub = {}; this.err = null; this.config = {}; this.outs = [];
      this.home = { files: { '.ssh/id_ed25519.pub': KEY + ' you@example.com\n' }, exec: {} };      // ~, which is /home/you
    }
    Sim.prototype.fail = function (msg) { if (!this.err) this.err = msg; return msg; };
    /* Where a path lives: your home folder (~/), the repository's own folder (.git/), or the project's files. Each place has its files and which are executable. */
    function spot(sim, p) {
      var f = sim.cur, m = /^(?:~|\/home\/you)\/(.+)$/.exec(String(p || ''));
      if (m && !/^project(\/|$)/.test(m[1])) return { o: sim.home.files, x: sim.home.exec, k: m[1] };
      if ((m = /^\.git\/(.+)$/.exec(String(p || ''))) && f.repo) { var g = f.repo.gitdir || (f.repo.gitdir = { files: {}, exec: {} }); return { o: g.files, x: g.exec, k: m[1] }; }
      return { o: f.files, x: f.exec || (f.exec = {}), k: p };
    }
    /* A second working tree (git worktree add): its own files, staging area and HEAD; the commits, branches, tags, remotes, settings and stash are shared. */
    function linkRepo(main) {
      var w = newRepo();
      main.config = main.config || {}; main.tagMsg = main.tagMsg || {}; main.gitdir = main.gitdir || { files: {}, exec: {} }; main.trees = main.trees || [];
      ['commits', 'branches', 'remotes', 'upstream', 'seen', 'tags', 'stash', 'config', 'tagMsg', 'gitdir', 'trees'].forEach(function (k) { w[k] = main[k]; });
      Object.defineProperty(w, 'seq', { get: function () { return main.seq; }, set: function (v) { main.seq = v; }, enumerable: true });
      w.main = main; return w;
    }
    var mainOf = function (r) { return r.main || r; };
    var pathOf = function (sim, f) { return '/home/you/' + (f === sim.root ? f.name : sim.root.name + '/' + f.name); };
    /* Which folder, if any, has this branch checked out: the main working tree or one added with git worktree add */
    function usedBy(sim, r, b) {
      var m = mainOf(r), list = [m.folder].concat((m.trees || []).map(function (t) { return t.folder; }));
      for (var i = 0; i < list.length; i++) if (list[i] && list[i].repo && !list[i].repo.detached && list[i].repo.head === b) return list[i];
      return null;
    }
    var newRepo = function () { return { index: {}, commits: {}, branches: {}, head: 'main', remotes: {}, upstream: {}, seen: {}, merging: null, conflicts: {}, seq: 0, tags: {}, stash: [], detached: null, reflog: [], bisect: null }; };
    /* Where HEAD is: the tip of the branch you are on, or, when you are looking at an old commit, that commit (a detached HEAD). */
    var tipOf = function (r) { return r.detached || r.branches[r.head] || null; };
    /* Settings: the repository's own, then the ones for every repository (--global). Keys don't care about capitals, as in Git. */
    var setting = function (sim, r, k) { k = k.toLowerCase(); return r && r.config && k in r.config ? r.config[k] : k in sim.config ? sim.config[k] : null; };
    var whoOf = function (sim, r) { return (setting(sim, r, 'user.name') || 'You') + ' <' + (setting(sim, r, 'user.email') || 'you@example.com') + '>'; };
    var authorOf = function (c) { return c.author || 'You <you@example.com>'; };
    var treeAt = function (r, id) { return id ? r.commits[id].tree : {}; };
    function ancestors(r, id) { var seen = {}, todo = id ? [id] : [], c; while (todo.length) { c = todo.pop(); if (seen[c] || !r.commits[c]) continue; seen[c] = true; r.commits[c].parents.forEach(function (p) { todo.push(p); }); } return seen; }
    function addCommit(r, msg, tree, parents, salt) {      // salt: what else went into the commit, such as a signature, which gives it an ID of its own
      var id = hash(parents.join(',') + '\u0003' + msg + '\u0003' + treeText(tree) + (salt ? '\u0005' + salt : ''));
      if (!r.commits[id]) r.commits[id] = { id: id, msg: msg, tree: copy(tree), parents: parents.slice(), n: ++r.seq };
      return id;
    }
    function changes(from, to) {                         // what turning tree `from` into tree `to` involves
      var out = []; keys(to).forEach(function (k) { if (!(k in from)) out.push(['new file', k]); else if (from[k] !== to[k]) out.push(['modified', k]); });
      keys(from).forEach(function (k) { if (!(k in to)) out.push(['deleted', k]); });
      return out;
    }
    function lineDiff(a, b) {
      var x = a === undefined || a === '' ? [] : a.replace(/\n$/, '').split('\n'), y = b === undefined || b === '' ? [] : b.replace(/\n$/, '').split('\n'), n = x.length, m = y.length, t = [], i, j, out = [];
      for (i = 0; i <= n; i++) { t.push([]); for (j = 0; j <= m; j++) t[i].push(0); }
      for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) t[i][j] = x[i] === y[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
      i = 0; j = 0;
      while (i < n && j < m) { if (x[i] === y[j]) { out.push(' ' + x[i]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) out.push('-' + x[i++]); else out.push('+' + y[j++]); }
      while (i < n) out.push('-' + x[i++]); while (j < m) out.push('+' + y[j++]);
      return out;
    }
    function checkoutTree(f, tree) { var r = f.repo; keys(r.index).forEach(function (k) { if (!(k in tree)) delete f.files[k]; }); keys(tree).forEach(function (k) { f.files[k] = tree[k]; }); r.index = copy(tree); }
    /* Moving HEAD to another tree the way git switch does: changes you haven't committed come along, unless the other branch has a
       different version of that file, which they would overwrite. Gives back the error, or '' when the move was made. */
    function moveTo(f, tree) {
      var r = f.repo, head = treeAt(r, tipOf(r)), bad = [], wild = [], all = keys(Object.assign({}, head, r.index, tree));
      all.forEach(function (k) {
        var H = head[k], I = r.index[k], T = tree[k], W = f.files[k], tracked = k in r.index;
        if (H === T) return;
        if (!tracked && H === undefined) { if (W !== undefined && W !== T && !ignored(f, k)) wild.push(k); return; }      // a file Git isn't tracking, where the other branch has one
        if ((I !== H && I !== T) || (tracked && W !== I)) bad.push(k);
      });
      if (bad.length) return 'error: Your local changes to the following files would be overwritten by checkout:\n' + bad.map(function (k) { return '\t' + k; }).join('\n') + '\nPlease commit your changes or stash them before you switch branches.\nAborting';
      if (wild.length) return 'error: The following untracked working tree files would be overwritten by checkout:\n' + wild.map(function (k) { return '\t' + k; }).join('\n') + '\nPlease move or remove them before you switch branches.\nAborting';
      all.forEach(function (k) { if (head[k] === tree[k]) return; if (tree[k] === undefined) { delete r.index[k]; delete f.files[k]; } else { r.index[k] = tree[k]; f.files[k] = tree[k]; } });
      return '';
    }
    /* What git switch lists after a move: each file that still differs from the new commit, as M, A or D and a tab */
    function localList(f, tree) {
      var r = f.repo, out = [];
      keys(Object.assign({}, tree, r.index)).forEach(function (k) {
        if (!(k in r.index)) out.push('D\t' + k); else if (!(k in tree)) out.push('A\t' + k); else if (!(k in f.files)) out.push('D\t' + k); else if (f.files[k] !== tree[k]) out.push('M\t' + k);
      });
      return out.length ? out.join('\n') + '\n' : '';
    }
    /* A summary of a change as git diff --stat prints it: each file, how many lines changed, a bar of + and -, then the totals */
    function diffstat(from, to) {
      var rows = changes(from, to).map(function (c) { var d = lineDiff(from[c[1]], to[c[1]]), p = d.filter(function (l) { return l.charAt(0) === '+'; }).length, m = d.filter(function (l) { return l.charAt(0) === '-'; }).length; return { k: c[1], p: p, m: m }; });
      if (!rows.length) return '';
      var wk = Math.max.apply(null, rows.map(function (x) { return x.k.length; })), wn = Math.max.apply(null, rows.map(function (x) { return String(x.p + x.m).length; })), P = 0, M = 0;
      return rows.map(function (x) { P += x.p; M += x.m; return ' ' + (x.k + new Array(wk + 1).join(' ')).slice(0, wk) + ' | ' + (new Array(wn + 1).join(' ') + (x.p + x.m)).slice(-wn) + ' ' + new Array(x.p + 1).join('+') + new Array(x.m + 1).join('-'); }).join('\n') +
        '\n ' + plural(rows.length, 'file') + ' changed' + (P ? ', ' + P + ' insertion' + (P === 1 ? '' : 's') + '(+)' : '') + (M ? ', ' + M + ' deletion' + (M === 1 ? '' : 's') + '(-)' : '');
    }
    /* git log --grep takes a basic regular expression: ^ $ . * and [ ] are special, and + ? | ( ) { } only after a backslash. -E makes it an extended one. */
    function grepRe(p, ext, nocase) {
      var out = '', i, c, d;
      if (ext) out = p;
      else for (i = 0; i < p.length; i++) { c = p.charAt(i); if (c === '\\' && i + 1 < p.length) { d = p.charAt(++i); out += '+?|(){}'.indexOf(d) >= 0 ? d : '\\' + d; } else out += '+?|(){}'.indexOf(c) >= 0 ? '\\' + c : c; }
      try { return new RegExp(out, nocase ? 'im' : 'm'); } catch (e) { return null; }
    }
    /* The names beside a commit, in the order git prints them: HEAD and the branch you're on, then tags, then remote branches,
       then any other branches, each group in reverse order of name (git collects them in order of name and lists them newest-added first). */
    /* What a fetch prints: From and the address, without the .git on its end, then a line for each branch that moved, its name padded
       to line the arrows up (at least 10 wide), as git fetch lays it out */
    function fetched(url, rows) {
      if (!rows.length) return '';
      var w = Math.max.apply(null, [10].concat(rows.map(function (x) { return x[1].length; })));
      return 'From ' + String(url).replace(/\/+$/, '').replace(/\.git$/, '') + '\n' + rows.map(function (x) { return x[0] + (x[1] + new Array(w + 1).join(' ')).slice(0, w) + ' -> ' + x[2]; }).join('\n');
    }
    function decorate(r, id) {
      var d = [], rev = function (a) { return a.slice().sort().reverse(); };
      if (r.detached === id) d.push('HEAD');
      if (!r.detached && r.branches[r.head] === id) d.push('HEAD -> ' + r.head);
      rev(keys(r.tags || {})).forEach(function (k) { if (r.tags[k] === id) d.push('tag: ' + k); });
      rev(keys(r.seen)).forEach(function (k) { if (r.seen[k] === id) d.push(k); });
      rev(keys(r.branches)).forEach(function (b) { if (r.branches[b] === id && (b !== r.head || r.detached)) d.push(b); });
      return d.length ? ' (' + d.join(', ') + ')' : '';
    }
    /* git log --format: %h and %H the commit, %s its message, %an and %ae who made it, %d its branches and tags, %n a new line */
    function fmtLine(r, c, fmt, sim) {                   // %G? is the signature: G for a good one, N for none
      var who = /^(.*) <(.*)>$/.exec(authorOf(c)) || ['', authorOf(c), ''];
      return fmt.replace(/%(G\?|an|ae|h|H|s|d|n|%)/g, function (m, k) { return k === 'G?' ? sigOf(sim, r, c).code : k === 'h' || k === 'H' ? c.id : k === 's' ? c.msg : k === 'an' ? who[1] : k === 'ae' ? who[2] : k === 'd' ? decorate(r, c.id) : k === 'n' ? '\n' : '%'; });
    }
    /* Checking a commit's signature the way Git does for an SSH key: the key has to be in the file that gpg.ssh.allowedSignersFile names. */
    function sigOf(sim, r, c) {
      if (!c.sig) return { code: 'N', line: '' };
      var file = sim && setting(sim, r, 'gpg.ssh.allowedsignersfile'), w = file ? spot(sim, file) : null, text = w ? w.o[w.k] : undefined, who = null;
      if (text === undefined) return { code: 'N', line: 'error: gpg.ssh.allowedSignersFile needs to be configured and exist for ssh signature verification\nNo signature' };
      text.split('\n').forEach(function (l) { var t = l.trim().split(/\s+/), at = t.indexOf('ssh-ed25519'); if (!who && at > 0 && t[0].charAt(0) !== '#' && 'ssh-ed25519 ' + t[at + 1] === c.sig) who = t[0]; });
      return { code: 'G', line: 'Good "git" signature ' + (who ? 'for ' + who + ' ' : '') + 'with ED25519 key ' + KEYFP };
    }
    function mergeInto(sim, f, otherId, label) {         // merges commit otherId into the current branch
      var r = f.repo, mine = tipOf(r), anc, base = null, bt, ot, tt, merged = {}, clash = [], n;
      if (ancestors(r, mine)[otherId]) return 'Already up to date.';
      if (!mine || ancestors(r, otherId)[mine]) {
        n = changes(treeAt(r, mine), treeAt(r, otherId)).length;
        r.branches[r.head] = otherId; checkoutTree(f, treeAt(r, otherId));
        return 'Updating ' + (mine || '0000000') + '..' + otherId + '\nFast-forward\n ' + plural(n, 'file') + ' changed';
      }
      anc = ancestors(r, mine); Object.keys(ancestors(r, otherId)).forEach(function (id) { if (anc[id] && (!base || r.commits[id].n > r.commits[base].n)) base = id; });
      bt = treeAt(r, base); ot = treeAt(r, mine); tt = treeAt(r, otherId);
      keys(Object.assign({}, bt, ot, tt)).forEach(function (k) {
        var b = bt[k], o = ot[k], t = tt[k];
        if (o === t) { if (o !== undefined) merged[k] = o; }
        else if (o === b) { if (t !== undefined) merged[k] = t; }
        else if (t === b) { if (o !== undefined) merged[k] = o; }
        else { clash.push(k); merged[k] = '<<<<<<< HEAD\n' + (o || '') + '=======\n' + (t || '') + '>>>>>>> ' + label + '\n'; }
      });
      if (clash.length) {
        r.merging = { id: otherId, name: label }; r.conflicts = {};
        keys(r.index).forEach(function (k) { if (!(k in merged)) delete f.files[k]; });
        keys(merged).forEach(function (k) { f.files[k] = merged[k]; if (clash.indexOf(k) < 0) r.index[k] = merged[k]; else r.conflicts[k] = true; });
        return clash.map(function (k) { return 'Auto-merging ' + k + '\nCONFLICT (content): Merge conflict in ' + k; }).join('\n') + '\nAutomatic merge failed; fix conflicts and then commit the result.';
      }
      n = changes(ot, merged).length;
      r.branches[r.head] = addCommit(r, "Merge branch '" + label + "'", merged, [mine, otherId]); checkoutTree(f, merged);
      return "Merge made by the 'ort' strategy.\n " + plural(n, 'file') + ' changed';
    }
    function hubOf(sim, url) { return sim.hub[url] || (sim.hub[url] = { commits: {}, branches: {} }); }
    /* A name for a commit: HEAD, HEAD~2, HEAD^, a branch, a tag, origin/main, or the start of a commit's id. */
    function resolve(r, ref) {
      var m = /^(.*?)(?:~(\d+)|(\^+))?$/.exec(String(ref)), base = m[1], n = m[2] ? +m[2] : m[3] ? m[3].length : 0, id, k;
      if ((k = /^HEAD@\{(\d+)\}$/.exec(String(ref)))) return r.reflog[+k[1]] ? r.reflog[+k[1]].id : null;      // where HEAD was, that many moves ago
      id = base === 'HEAD' || base === '@' ? tipOf(r) : r.branches[base] || (r.tags || {})[base] || r.seen[base] || (r.commits[base] ? base : null);
      if (!id && base.length >= 4) { k = Object.keys(r.commits).filter(function (c) { return c.indexOf(base) === 0; }); if (k.length === 1) id = k[0]; }
      while (id && n-- > 0) id = r.commits[id].parents[0] || null;
      return id || null;
    }
    /* Files that .gitignore says to leave alone: exact names, and patterns with a star such as *.log */
    function ignored(f, name) {
      var text = f.files['.gitignore'];
      if (!text || name === '.gitignore') return false;
      return text.split('\n').some(function (l) { l = l.trim().replace(/\/$/, ''); if (!l || l.charAt(0) === '#') return false; return new RegExp('^' + l.split('*').map(function (x) { return x.replace(/[.+?^${}()|[\]\\]/g, '\\$&'); }).join('.*') + '$').test(name); });
    }
    /* Applies the change from tree `bt` to tree `tt` on top of tree `ot`. Files changed on both sides differently are clashes. */
    function threeWay(bt, ot, tt) {
      var merged = {}, clash = [];
      keys(Object.assign({}, bt, ot, tt)).forEach(function (k) {
        var b = bt[k], o = ot[k], t = tt[k];
        if (o === t) { if (o !== undefined) merged[k] = o; }
        else if (o === b) { if (t !== undefined) merged[k] = t; }
        else if (t === b) { if (o !== undefined) merged[k] = o; }
        else { clash.push(k); if (o !== undefined) merged[k] = o; }
      });
      return { merged: merged, clash: clash };
    }
    function carry(from, to, id) { Object.keys(ancestors({ commits: from }, id)).forEach(function (c) { if (!to[c]) to[c] = from[c]; }); }

    /* Every move of HEAD is written down, which is what lets a commit that no branch points at be found again. */
    Sim.prototype.git = function (a) {
      var al = a[0] && !/^-/.test(a[0]) && ' init clone config status add rm commit log diff branch switch checkout merge restore remote push pull fetch stash tag revert reset show rebase cherry-pick blame reflog bisect shortlog describe grep worktree '.indexOf(' ' + a[0] + ' ') < 0 ? setting(this, this.cur.repo, 'alias.' + a[0]) : null;
      if (al !== null) {                                  // an alias stands for the start of a git command: git st is git status
        if (al.charAt(0) === '!') return this.fail('This practice terminal runs aliases that stand for git commands, not ones that start with !');
        a = words(al).concat(a.slice(1));
      }
      var f = this.cur, r0 = f.repo, before = r0 ? tipOf(r0) : null, at = r0 ? (r0.detached || r0.head) : null, out = this.git0(a), r = f.repo, after, now, what, c = a[0];
      if (!r || this.cur !== f) return out;
      after = tipOf(r); now = r.detached || r.head;
      if (after === before && now === at) return out;
      if (!after) return out;
      what = c === 'commit' ? (a.indexOf('--amend') >= 0 ? 'commit (amend): ' : !before ? 'commit (initial): ' : r.commits[after].parents.length > 1 ? 'commit (merge): ' : 'commit: ') + r.commits[after].msg
        : c === 'reset' ? 'reset: moving to ' + (a.filter(function (x, k) { return k > 0 && x.charAt(0) !== '-'; })[0] || 'HEAD')
        : c === 'switch' || c === 'checkout' || c === 'bisect' ? 'checkout: moving from ' + at + ' to ' + now
        : c === 'merge' || c === 'pull' ? c + ': ' + (r.commits[after].parents.length > 1 ? 'Merge made by the \'ort\' strategy.' : 'Fast-forward')
        : c === 'rebase' ? 'rebase (finish): returning to refs/heads/' + r.head
        : c + ': ' + r.commits[after].msg;
      r.reflog.unshift({ id: after, what: what });
      return out;
    };
    Sim.prototype.git0 = function (a) {
      var sim = this, f = this.cur, r = f.repo, cmd = a[0], rest = a.slice(1), out = [], tip, head, st, un, ut, i, name, msg, id, list, flags, plain, url, h, b, rt;
      if (!cmd) return 'usage: git <command>';
      if (cmd === '--version') return 'git version 2.44.0';
      if (cmd === 'init') {
        if (r) return 'Reinitialized existing Git repository in /home/you/' + f.name + '/.git/';
        f.repo = newRepo(); f.repo.folder = f; return 'Initialized empty Git repository in /home/you/' + f.name + '/.git/';
      }
      if (cmd === 'clone') {
        url = rest.filter(function (x) { return x.charAt(0) !== '-'; })[0];
        if (!url) return sim.fail('fatal: You must specify a repository to clone.');
        h = sim.hub[url];
        if (!h) return sim.fail("fatal: repository '" + url + "' not found");
        name = rest.filter(function (x) { return x.charAt(0) !== '-'; })[1] || url.replace(/\/+$/, '').split('/').pop().replace(/\.git$/, '');
        if (sim.root.sub[name]) return sim.fail("fatal: destination path '" + name + "' already exists and is not an empty directory.");
        b = { name: name, files: {}, repo: newRepo(), sub: {} }; b.repo.folder = b;
        b.repo.remotes.origin = url; b.repo.commits = copy(h.commits); b.repo.seq = Object.keys(h.commits).length; b.repo.tags = copy(h.tags || {}); b.repo.tagMsg = copy(h.tagMsg || {});
        if (h.branches.main) { b.repo.branches.main = h.branches.main; b.repo.seen['origin/main'] = h.branches.main; b.repo.upstream.main = 'origin/main'; checkoutTree(b, h.commits[h.branches.main].tree); }
        sim.root.sub[name] = b;
        return "Cloning into '" + name + "'...\ndone.";
      }
      if (cmd === 'config') {                            // git config [--global] key [value], --list, --unset
        var glob = rest.indexOf('--global') >= 0, args2 = rest.filter(function (x) { return x !== '--global' && x !== '--local'; }), store, kk;
        if (!glob && !r && args2[0] !== '--list' && args2[0] !== '-l') return sim.fail('fatal: not in a git directory');
        if (args2[0] === '--list' || args2[0] === '-l') { kk = []; [sim.config].concat(r && !glob ? [r.config || {}] : []).forEach(function (o) { keys(o).forEach(function (k) { kk.push(k + '=' + o[k]); }); }); return kk.join('\n'); }
        store = glob ? sim.config : (r.config = r.config || {});
        if (args2[0] === '--unset') { kk = String(args2[1] || '').toLowerCase(); if (!(kk in store)) return sim.fail(''); delete store[kk]; return ''; }
        if (!args2[0] || args2[0].indexOf('.') < 0) return sim.fail('error: key does not contain a section: ' + (args2[0] || ''));
        kk = args2[0].toLowerCase();
        if (args2.length === 1) { st = glob ? (kk in sim.config ? sim.config[kk] : null) : setting(sim, r, kk); return st === null ? sim.fail('') : st; }
        store[kk] = args2.slice(1).join(' ').replace(/^~\//, '/home/you/'); return '';      // the shell turns ~/ into the home folder before Git sees it
      }
      if (' status add rm commit log diff branch switch checkout merge restore remote push pull fetch stash tag revert reset show rebase cherry-pick blame reflog bisect shortlog describe grep worktree '.indexOf(' ' + cmd + ' ') < 0) return sim.fail("git: '" + cmd + "' is not a git command. See 'git --help'.");
      if (!r) return sim.fail('fatal: not a git repository (or any of the parent directories): .git');
      tip = tipOf(r); head = treeAt(r, tip);
      flags = rest.filter(function (x) { return x.charAt(0) === '-' && x.length > 1; }); plain = rest.filter(function (x) { return !(x.charAt(0) === '-' && x.length > 1); });
      if (r.detached && ' revert cherry-pick merge rebase reset pull stash push '.indexOf(' ' + cmd + ' ') >= 0) return sim.fail('You are looking at an old commit, with no branch (a detached HEAD), so there is nothing for git ' + cmd + ' to add to.\nGo back to a branch first: git switch ' + r.head + (r.bisect ? '\nOr, to end the search you are in the middle of: git bisect reset' : ''));
      switch (cmd) {
        case 'status':
          st = changes(head, r.index).filter(function (c) { return !r.conflicts[c[1]]; }); un = changes(r.index, f.files).filter(function (c) { return c[0] !== 'new file' && !r.conflicts[c[1]]; });
          ut = keys(f.files).filter(function (k) { return !(k in r.index) && !r.conflicts[k] && !ignored(f, k); });
          out.push(r.detached ? 'HEAD detached at ' + r.detached : 'On branch ' + r.head);
          if (!r.detached && r.upstream[r.head] && r.seen[r.upstream[r.head]] && tip) {      // how this branch stands against the one it follows on the remote
            id = r.seen[r.upstream[r.head]]; b = ancestors(r, tip); rt = ancestors(r, id);
            i = Object.keys(b).filter(function (c) { return !rt[c]; }).length; name = Object.keys(rt).filter(function (c) { return !b[c]; }).length;
            out.push(!i && !name ? "Your branch is up to date with '" + r.upstream[r.head] + "'."
              : i && !name ? "Your branch is ahead of '" + r.upstream[r.head] + "' by " + plural(i, 'commit') + '.\n  (use "git push" to publish your local commits)'
              : !i ? "Your branch is behind '" + r.upstream[r.head] + "' by " + plural(name, 'commit') + ', and can be fast-forwarded.\n  (use "git pull" to update your local branch)'
              : "Your branch and '" + r.upstream[r.head] + "' have diverged,\nand have " + i + ' and ' + name + ' different commits each, respectively.');
          }
          if (r.bisect) out.push('You are currently bisecting, started from branch \'' + r.bisect.orig + '\'.\n  (use "git bisect reset" to get back to the original branch)');
          if (!tip) out.push('', 'No commits yet');
          if (r.merging) out.push(keys(r.conflicts).length ? 'You have unmerged paths.\n  (fix conflicts and run "git commit")' : 'All conflicts fixed but you are still merging.\n  (use "git commit" to conclude merge)');
          if (st.length) out.push('', 'Changes to be committed:', st.map(function (c) { return '\t' + (c[0] + ':   ').slice(0, 12) + c[1]; }).join('\n'));
          if (keys(r.conflicts).length) out.push('', 'Unmerged paths:', keys(r.conflicts).map(function (k) { return '\tboth modified:   ' + k; }).join('\n'));
          if (un.length) out.push('', 'Changes not staged for commit:', un.map(function (c) { return '\t' + (c[0] + ':   ').slice(0, 12) + c[1]; }).join('\n'));
          if (ut.length) out.push('', 'Untracked files:', ut.map(function (k) { return '\t' + k; }).join('\n'));
          if (!st.length && !un.length && !keys(r.conflicts).length && !r.merging) out.push.apply(out, (out.length > 1 ? [''] : []).concat([ut.length ? 'nothing added to commit but untracked files present (use "git add" to track)' : tip ? 'nothing to commit, working tree clean' : 'nothing to commit (create/copy files and use "git add" to track)']));
          return out.join('\n');
        case 'add':
          if (!rest.length) return sim.fail('Nothing specified, nothing added.\nhint: Maybe you wanted to say \'git add .\'?');
          if (rest.indexOf('.') >= 0 || rest.indexOf('-A') >= 0 || rest.indexOf('--all') >= 0) { st = {}; keys(f.files).forEach(function (k) { if (k in r.index || !ignored(f, k)) st[k] = f.files[k]; }); r.index = st; r.conflicts = {}; return ''; }
          plain = [].concat.apply([], plain.map(function (p) {      // a folder: every file in it
            var d = p.replace(/\/+$/, '') + '/', inside = keys(Object.assign({}, f.files, r.index)).filter(function (k) { return k.indexOf(d) === 0 && (k in r.index || !ignored(f, k)); });
            return p in f.files || p in r.index || !inside.length ? [p] : inside;
          }));
          for (i = 0; i < plain.length; i++) if (!(plain[i] in r.index) && plain[i] in f.files && ignored(f, plain[i])) return sim.fail('The following paths are ignored by one of your .gitignore files:\n' + plain[i] + '\nhint: Use -f if you really want to add them.');
          for (i = 0; i < plain.length; i++) if (!(plain[i] in f.files) && !(plain[i] in r.index)) return sim.fail("fatal: pathspec '" + plain[i] + "' did not match any files");
          plain.forEach(function (k) { if (k in f.files) r.index[k] = f.files[k]; else delete r.index[k]; delete r.conflicts[k]; });
          return '';
        case 'rm':
          for (i = 0; i < plain.length; i++) if (!(plain[i] in r.index)) return sim.fail("fatal: pathspec '" + plain[i] + "' did not match any files");
          plain.forEach(function (k) { delete r.index[k]; if (flags.indexOf('--cached') < 0) delete f.files[k]; out.push("rm '" + k + "'"); });
          return out.join('\n');
        case 'commit':
          if (r.detached) return sim.fail('You are looking at an old commit, with no branch to add to (a detached HEAD).\nTo build on it, make a branch here first: git switch -c some-name\nTo go back to where you were: git switch ' + r.head);
          msg = null; name = null;
          for (i = 0; i < rest.length; i++) if (/^-[a-z]*m$/.test(rest[i])) { msg = rest[i + 1]; if (/a/.test(rest[i])) flags.push('-a'); }
          for (i = 0; i < rest.length; i++) if (rest[i] === '--fixup') name = rest[i + 1] || ''; else if (/^--fixup=/.test(rest[i])) name = rest[i].slice(8);      // git commit --fixup=HEAD~2: a commit that mends an older one
          if (flags.indexOf('-a') >= 0 || flags.indexOf('--all') >= 0) { keys(r.index).concat(keys(r.conflicts)).forEach(function (k) { if (k in f.files) r.index[k] = f.files[k]; else delete r.index[k]; }); r.conflicts = {}; }
          if (keys(r.conflicts).length) return sim.fail('error: Committing is not possible because you have unmerged files.\nhint: Fix them up in the work tree, and then use \'git add <file>\'');
          if (name !== null) {
            if (/^(amend|reword):/.test(name)) return sim.fail('This practice terminal knows git commit --fixup with a commit, such as --fixup=HEAD~2, and not --fixup=' + name.split(':')[0] + ':');
            id = resolve(r, name); if (!id) return sim.fail("fatal: could not lookup commit '" + name + "'");
            msg = 'fixup! ' + r.commits[id].msg;
          }
          st = { pre: '', check: flags.indexOf('--no-verify') < 0 && flags.indexOf('-n') < 0, sign: false };
          st.sign = flags.some(function (x) { return /^(-S|--gpg-sign)/.test(x); }) || (/^(true|yes|on|1)$/i.test(setting(sim, r, 'commit.gpgsign') || '') && flags.indexOf('--no-gpg-sign') < 0);
          if (st.check && (un = runHook(sim, f, r, 'pre-commit'))) { if (!un.ok) return hookStop(sim, un, 'pre-commit'); st.pre = un.out ? un.out + '\n' : ''; }      // a pre-commit hook that fails stops the commit
          if (r.merging && (msg === null || msg === undefined)) msg = "Merge branch '" + r.merging.name + "'";
          if (flags.indexOf('--amend') >= 0) {            // replaces the last commit with a new one
            if (!tip) return sim.fail('fatal: You have nothing to amend.');
            if (msg === null || msg === undefined || msg === '') msg = r.commits[tip].msg;
            if (flags.indexOf('--allow-empty') < 0 && same(treeAt(r, r.commits[tip].parents[0]), r.index) && r.commits[tip].parents.length) return sim.fail('You asked to amend the most recent commit, but doing so would make\nit empty. You can repeat your command with --allow-empty, or you can\nremove the commit entirely with "git reset HEAD^".');
            if (st.check && (un = runHook(sim, f, r, 'commit-msg', msg))) { if (!un.ok) return st.pre + hookStop(sim, un, 'commit-msg'); st.pre += un.out ? un.out + '\n' : ''; }
            if (st.sign && (un = signer(sim, r))) return st.pre + sim.fail(un);
            id = addCommit(r, msg, r.index, r.commits[tip].parents, st.sign ? 'signed' : ''); if (!r.commits[id].author) r.commits[id].author = whoOf(sim, r); if (st.sign) r.commits[id].sig = KEY; r.branches[r.head] = id;
            return st.pre + '[' + r.head + ' ' + id + '] ' + msg + '\n ' + plural(changes(treeAt(r, r.commits[tip].parents[0]), r.index).length, 'file') + ' changed';
          }
          if (msg === null || msg === undefined || msg === '') return sim.fail('error: no message given. Add one with -m "your message"');
          if (!r.merging && same(head, r.index)) return st.pre + sim.fail('On branch ' + r.head + '\n' + (keys(f.files).some(function (k) { return !(k in r.index); }) ? 'nothing added to commit but untracked files present (use "git add" to track)' : changes(r.index, f.files).length ? 'no changes added to commit (use "git add" and/or "git commit -a")' : 'nothing to commit, working tree clean'));
          if (st.check && (un = runHook(sim, f, r, 'commit-msg', msg))) { if (!un.ok) return st.pre + hookStop(sim, un, 'commit-msg'); st.pre += un.out ? un.out + '\n' : ''; }      // commit-msg reads the message, and can turn it down
          if (st.sign && (un = signer(sim, r))) return st.pre + sim.fail(un);
          i = changes(head, r.index).length;
          id = addCommit(r, msg, r.index, r.merging ? [tip, r.merging.id] : tip ? [tip] : [], st.sign ? 'signed' : '');
          if (!r.commits[id].author) r.commits[id].author = whoOf(sim, r);
          if (st.sign) r.commits[id].sig = KEY;
          r.branches[r.head] = id; r.merging = null;
          return st.pre + '[' + r.head + (tip ? ' ' : ' (root-commit) ') + id + '] ' + msg + '\n ' + plural(i, 'file') + ' changed';
        case 'log':
          if (!tip) return sim.fail("fatal: your current branch '" + r.head + "' does not have any commits yet");
          un = 0; st = { greps: [], ext: false, fixed: false, sig: false, pick: null, path: null, one: false, stat: false, patch: false, nocase: false, rev: null, fmt: null, who: null };
          for (i = 0; i < rest.length; i++) {
            b = rest[i];
            if (/^-\d+$/.test(b)) un = +b.slice(1);
            else if (b === '-n') un = +rest[++i] || 0;
            else if (b === '--oneline') st.one = true; else if (b === '--stat') st.stat = true; else if (b === '-p' || b === '--patch') st.patch = true; else if (b === '-i') st.nocase = true;
            else if (b === '--grep') st.greps.push(String(rest[++i] === undefined ? '' : rest[i])); else if (/^--grep=/.test(b)) st.greps.push(b.slice(7));
            else if (b === '-E' || b === '--extended-regexp') st.ext = true; else if (b === '-F' || b === '--fixed-strings') st.fixed = true; else if (b === '--show-signature') st.sig = true;
            else if (b === '-S') st.pick = rest[++i]; else if (/^-S./.test(b)) st.pick = b.slice(2);
            else if (b === '--') { st.path = rest[++i]; if (!st.path) return sim.fail('fatal: after -- comes the name of a file'); }
            else if (b === '--all' || b === '--graph' || b === '--decorate') continue;
            else if (/^--(format|pretty)=/.test(b)) { st.fmt = b.replace(/^--(format|pretty)=/, '').replace(/^(format|tformat):/, ''); if (st.fmt === 'oneline') { st.fmt = null; st.one = true; } }
            else if (b === '--format' || b === '--pretty') st.fmt = String(rest[++i] || '').replace(/^(format|tformat):/, '');
            else if (/^--author=/.test(b)) st.who = b.slice(9); else if (b === '--author') st.who = rest[++i];
            else if (b.charAt(0) === '-') return sim.fail("fatal: unrecognized argument: " + b + "\nThis practice repository knows git log with --oneline, -n, --grep, -S, --author, --format, --stat, -p and -- file");
            else if (st.rev === null) st.rev = b; else return sim.fail("fatal: ambiguous argument '" + b + "': unknown revision or path not in the working tree.\nUse '--' to separate paths from revisions, like this:\n'git log -- " + b + "'");
          }
          name = null;
          if (st.rev && st.rev.indexOf('..') >= 0 && st.rev.indexOf('...') < 0) {      // A..B: what B has that A hasn't
            b = st.rev.split('..'); name = resolve(r, b[0] || 'HEAD'); id = resolve(r, b[1] || 'HEAD');
            if (!name || !id) return sim.fail("fatal: ambiguous argument '" + st.rev + "': unknown revision or path not in the working tree.");
            tip = id; name = ancestors(r, name);
          } else if (st.rev) { id = resolve(r, st.rev); if (!id) return sim.fail("fatal: ambiguous argument '" + st.rev + "': unknown revision or path not in the working tree." + (st.rev in f.files ? "\nUse '--' to separate paths from revisions, like this:\n'git log -- " + st.rev + "'" : '')); tip = id; }
          list = Object.keys(ancestors(r, tip)).filter(function (c) { return !name || !name[c]; }).map(function (c) { return r.commits[c]; }).sort(function (x, y) { return y.n - x.n; });
          rt = function (c) { return treeAt(r, c.parents[0]); };                                     // the tree a commit started from
          ut = function (t, word) { var n = 0; keys(t).forEach(function (k) { n += t[k].split(word).length - 1; }); return n; };
          if (st.greps.length) {                         // --grep: messages that match a pattern (any of them, when there are several)
            b = st.greps.map(function (g) { return st.fixed ? null : grepRe(g, st.ext, st.nocase); });
            for (i = 0; i < b.length; i++) if (!st.fixed && !b[i]) return sim.fail("fatal: command line, '" + st.greps[i] + "': Invalid regular expression");
            list = list.filter(function (c) { return st.greps.some(function (g, k) { return st.fixed ? (st.nocase ? c.msg.toLowerCase().indexOf(g.toLowerCase()) >= 0 : c.msg.indexOf(g) >= 0) : b[k].test(c.msg); }); });
          }
          if (st.who) list = list.filter(function (c) { return authorOf(c).indexOf(st.who) >= 0; });
          if (st.pick) list = list.filter(function (c) { return ut(c.tree, st.pick) !== ut(rt(c), st.pick); });      // -S: the commits that added or removed that text
          if (st.path) list = list.filter(function (c) { return c.tree[st.path] !== rt(c)[st.path]; });
          if (un) list = list.slice(0, un);
          return list.map(function (c) {
            var sg = st.sig && c.sig ? sigOf(sim, r, c).line + '\n' : '', head1 = st.fmt !== null ? sg + fmtLine(r, c, st.fmt, sim) : st.one ? sg + c.id + decorate(r, c.id) + ' ' + c.msg : 'commit ' + c.id + decorate(r, c.id) + '\n' + sg + 'Author: ' + authorOf(c) + '\n\n    ' + c.msg, ch = changes(rt(c), c.tree), extra = [];
            if (st.stat) extra.push(diffstat(rt(c), c.tree));      // each file, how many lines changed, a bar of + and -, then the totals
            if (st.patch) ch.forEach(function (x) { extra.push('diff --git a/' + x[1] + ' b/' + x[1] + '\n--- a/' + x[1] + '\n+++ b/' + x[1] + '\n' + lineDiff(rt(c)[x[1]], c.tree[x[1]]).join('\n')); });
            return head1 + (extra.length ? '\n' + (st.one ? '' : '\n') + extra.join('\n') : '');
          }).join((st.one || st.fmt !== null) && !st.stat && !st.patch ? '\n' : '\n\n');
        case 'blame':
          name = plain[0];
          if (!name) return sim.fail('usage: git blame <file>');
          if (!tip || !(name in head)) return sim.fail("fatal: no such path '" + name + "' in HEAD");
          list = []; id = tip; while (id) { list.unshift(r.commits[id]); id = r.commits[id].parents[0]; }      // oldest first, following the first parent
          st = []; un = undefined;
          list.forEach(function (c) {
            var next = [], k = 0;
            lineDiff(un, c.tree[name]).forEach(function (l) { if (l.charAt(0) === ' ') next.push(st[k++]); else if (l.charAt(0) === '-') k++; else next.push(c); });
            st = next; un = c.tree[name];
          });
          i = String(st.length).length;
          return head[name].replace(/\n$/, '').split('\n').map(function (l, k) { return (st[k] ? st[k].id : '0000000') + ' (You ' + (new Array(i + 1).join(' ') + (k + 1)).slice(-i) + ') ' + l; }).join('\n');
        case 'reflog':
          un = 0; rest.forEach(function (x, k) { if (/^-\d+$/.test(x)) un = +x.slice(1); else if (x === '-n') un = +rest[k + 1] || 0; });
          return r.reflog.slice(0, un || r.reflog.length).map(function (e, k) { return e.id + ' HEAD@{' + k + '}: ' + e.what; }).join('\n');
        case 'bisect':
          b = r.bisect; name = plain[0];
          if (name === 'start') {
            if (!tip) return sim.fail('fatal: there are no commits to search through yet');
            if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: commit or stash your changes before a bisect: it has to move between commits');
            r.bisect = { orig: r.head, good: [], bad: null }; return 'status: waiting for both good and bad commits';
          }
          if (!b) return sim.fail('You need to start by "git bisect start"');
          if (name === 'reset') { checkoutTree(f, treeAt(r, r.branches[b.orig])); id = r.detached; r.detached = null; r.head = b.orig; r.bisect = null; return (id && id !== r.branches[r.head] ? 'Previous HEAD position was ' + id + ' ' + r.commits[id].msg + '\n' : '') + "Switched to branch '" + r.head + "'"; }
          if (name !== 'good' && name !== 'bad') return sim.fail('usage: git bisect start | good [commit] | bad [commit] | reset');
          id = plain[1] ? resolve(r, plain[1]) : tip;
          if (!id) return sim.fail("fatal: bad revision '" + plain[1] + "'");
          if (name === 'bad') b.bad = id; else b.good.push(id);
          if (!b.bad) return 'status: waiting for bad commit, ' + b.good.length + ' good commit known';
          if (!b.good.length) return 'status: waiting for good commit(s), bad commit known';
          st = {}; b.good.forEach(function (g) { Object.keys(ancestors(r, g)).forEach(function (c) { st[c] = true; }); });
          if (st[b.bad]) return sim.fail('error: that makes no sense: the bad commit is one that a good commit was built on.\nA bisect needs the fault to have come in after the good commit.');
          list = Object.keys(ancestors(r, b.bad)).filter(function (c) { return !st[c] && c !== b.bad; }).map(function (c) { return r.commits[c]; }).sort(function (x, y) { return x.n - y.n; });      // the suspects still untested, oldest first
          if (!list.length) return b.bad + ' is the first bad commit\ncommit ' + b.bad + '\nAuthor: ' + authorOf(r.commits[b.bad]) + '\n\n    ' + r.commits[b.bad].msg + '\n\n' + diffstat(treeAt(r, r.commits[b.bad].parents[0]), r.commits[b.bad].tree);      // with what it changed, as git shows it
          i = list[Math.floor((list.length - 1) / 2)]; un = Math.floor(list.length / 2);
          checkoutTree(f, i.tree); r.detached = i.id;
          return 'Bisecting: ' + plural(un, 'revision') + ' left to test after this (roughly ' + plural(Math.ceil(Math.log(un + 1) / Math.LN2), 'step') + ')\n[' + i.id + '] ' + i.msg;
        case 'diff':
          list = flags.indexOf('--staged') >= 0 || flags.indexOf('--cached') >= 0 ? [head, r.index] : [r.index, f.files];
          if (plain.length) {                                // git diff A B, git diff A..B, or git diff A (against the files as they are now)
            name = plain.length === 1 && plain[0].indexOf('..') > 0 ? plain[0].split(/\.{2,3}/) : plain.slice(0, 2);
            id = resolve(r, name[0]); st = name[1] ? resolve(r, name[1]) : null;
            if (!id || (name[1] && !st)) return sim.fail("fatal: ambiguous argument '" + (id ? name[1] : name[0]) + "': unknown revision or path not in the working tree.");
            list = [treeAt(r, id), name[1] ? treeAt(r, st) : f.files];
            if (flags.indexOf('--name-only') >= 0) return changes(list[0], list[1]).map(function (c) { return c[1]; }).join('\n');
            if (flags.indexOf('--stat') >= 0) return diffstat(list[0], list[1]);
            changes(list[0], list[1]).forEach(function (c) { out.push('diff --git a/' + c[1] + ' b/' + c[1], '--- a/' + c[1], '+++ b/' + c[1], lineDiff(list[0][c[1]], list[1][c[1]]).join('\n')); });
            return out.join('\n');
          }
          changes(list[0], list[1]).forEach(function (c) { if (c[0] === 'new file' && list[1] === f.files) return; out.push('diff --git a/' + c[1] + ' b/' + c[1], '--- a/' + c[1], '+++ b/' + c[1], lineDiff(list[0][c[1]], list[1][c[1]]).join('\n')); });
          return out.join('\n');
        case 'branch':
          if (flags.indexOf('-m') >= 0 || flags.indexOf('-M') >= 0) {
            name = plain[plain.length - 1]; i = plain.length > 1 ? plain[0] : r.head;
            if (!name) return sim.fail('fatal: branch name required');
            if (name in r.branches) return sim.fail("fatal: a branch named '" + name + "' already exists");
            if (i in r.branches) { r.branches[name] = r.branches[i]; delete r.branches[i]; } if (r.head === i) r.head = name; return '';
          }
          if (flags.indexOf('-d') >= 0 || flags.indexOf('-D') >= 0 || flags.indexOf('--delete') >= 0) {
            name = plain[0];
            if (!(name in r.branches)) return sim.fail("error: branch '" + name + "' not found.");
            if (name === r.head) return sim.fail("error: Cannot delete branch '" + name + "' checked out at '/home/you/" + f.name + "'");
            if ((b = usedBy(sim, r, name)) && b !== f) return sim.fail("error: cannot delete branch '" + name + "' used by worktree at '" + pathOf(sim, b) + "'");
            if (flags.indexOf('-D') < 0 && !ancestors(r, tip)[r.branches[name]]) return sim.fail("error: The branch '" + name + "' is not fully merged.\nIf you are sure you want to delete it, run 'git branch -D " + name + "'.");
            id = r.branches[name]; delete r.branches[name]; delete r.upstream[name];
            return 'Deleted branch ' + name + ' (was ' + id + ').';
          }
          if (!plain.length && (flags.indexOf('-r') >= 0 || flags.indexOf('--remotes') >= 0)) return keys(r.seen).sort().map(function (x) { return '  ' + x; }).join('\n');
          if (!plain.length && (flags.indexOf('-a') >= 0 || flags.indexOf('--all') >= 0)) { list = keys(r.branches); if (list.indexOf(r.head) < 0 && tip) list.push(r.head); return list.sort().map(function (x) { return (x === r.head && !r.detached ? '* ' : '  ') + x; }).concat(keys(r.seen).sort().map(function (x) { return '  remotes/' + x; })).join('\n'); }
          if (!plain.length) { list = keys(r.branches); if (list.indexOf(r.head) < 0 && tip) list.push(r.head); return list.sort().map(function (x) { return (x === r.head ? '* ' : usedBy(sim, r, x) ? '+ ' : '  ') + x; }).join('\n'); }      // + : checked out in another worktree
          name = plain[0];
          if (!tip) return sim.fail("fatal: not a valid object name: '" + r.head + "'");
          if (name in r.branches) return sim.fail("fatal: a branch named '" + name + "' already exists");
          id = plain[1] ? resolve(r, plain[1]) : tip;        // git branch rescue 3f2a9c1: a branch that starts at that commit
          if (!id) return sim.fail("fatal: not a valid object name: '" + plain[1] + "'");
          r.branches[name] = id; return '';
        case 'switch': case 'checkout':
          i = flags.indexOf('-c') >= 0 || flags.indexOf('-b') >= 0 || flags.indexOf('--create') >= 0; name = plain[0];
          if (!name) return sim.fail('fatal: missing branch or commit argument');
          if (i) {
            if (name in r.branches) return sim.fail("fatal: a branch named '" + name + "' already exists");
            id = plain[1] ? resolve(r, plain[1]) : tip;
            if (plain[1] && !id) return sim.fail("fatal: not a valid object name: '" + plain[1] + "'");
            if (plain[1] && (un = moveTo(f, treeAt(r, id)))) return sim.fail(un);      // changes you haven't committed come along, if they can
            if (id) r.branches[name] = id;
            r.prev = r.detached ? r.prev : r.head; r.head = name; r.detached = null; return (plain[1] && id !== tip ? localList(f, treeAt(r, id)) : '') + "Switched to a new branch '" + name + "'";
          }
          if (cmd === 'checkout' && rest.indexOf('--') > 0 && rest[rest.indexOf('--') + 1]) {      // git checkout REV -- file: the older way to bring back an old version of a file, staged
            id = resolve(r, rest[0]); name = rest[rest.indexOf('--') + 1];
            if (!id) return sim.fail("fatal: invalid reference: " + rest[0]);
            if (!(name in r.commits[id].tree)) return sim.fail("error: pathspec '" + name + "' did not match any file(s) known to git");
            f.files[name] = r.commits[id].tree[name]; r.index[name] = r.commits[id].tree[name]; return 'Updated 1 path from ' + id;
          }
          if (name === '-') name = r.prev || r.head;
          if (r.detached && name in r.branches) {            // back from an old commit to a branch
            rt = treeAt(r, r.branches[name]); checkoutTree(f, rt); id = r.detached; r.detached = null; r.head = name;
            return (id !== r.branches[name] ? 'Previous HEAD position was ' + id + ' ' + r.commits[id].msg + '\n' : '') + "Switched to branch '" + name + "'";      // git says where it left, when that wasn't the branch's own commit
          }
          if (!(name in r.branches) && !(cmd === 'checkout' && name in r.index) && (id = resolve(r, name))) {      // an old commit: look, don't touch
            if (cmd === 'switch' && flags.indexOf('--detach') < 0) return sim.fail("fatal: a branch is expected, got commit '" + name + "'\nhint: If you want to detach HEAD at the commit, try again with the --detach option.");
            if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: Your local changes would be overwritten by checkout.\nPlease commit your changes or stash them before you switch.\nAborting');
            checkoutTree(f, treeAt(r, id)); r.detached = id;
            return "Note: switching to '" + name + "'.\n\nYou are in 'detached HEAD' state. You can look around, make experimental\nchanges and commit them, and you can discard any commits you make in this\nstate without impacting any branches by switching back to a branch.\n\nIf you want to create a new branch to retain commits you create, you may\ndo so (now or later) by using -c with the switch command. Example:\n\n  git switch -c <new-branch-name>\n\nOr undo this operation with:\n\n  git switch -\n\nTurn off this advice by setting config variable advice.detachedHead to false\n\nHEAD is now at " + id + ' ' + r.commits[id].msg;
          }
          if (cmd === 'checkout' && !(name in r.branches) && (name in r.index)) { f.files[name] = r.index[name]; return 'Updated 1 path from the index'; }
          if (!(name in r.branches)) return sim.fail(cmd === 'switch' ? 'fatal: invalid reference: ' + name : "error: pathspec '" + name + "' did not match any file(s) known to git");
          if (name === r.head) return "Already on '" + name + "'";
          if ((b = usedBy(sim, r, name)) && b !== f) return sim.fail("fatal: '" + name + "' is already used by worktree at '" + pathOf(sim, b) + "'");      // a branch can be checked out in one working tree at a time
          id = r.branches[name]; rt = treeAt(r, id);
          if ((un = moveTo(f, rt))) return sim.fail(un);      // changes you haven't committed come along, unless the other branch would overwrite them
          r.prev = r.head; r.head = name; return (id !== tip ? localList(f, rt) : '') + "Switched to branch '" + name + "'";
        case 'merge':
          if (flags.indexOf('--abort') >= 0) {
            if (!r.merging) return sim.fail('fatal: There is no merge to abort (MERGE_HEAD missing).');
            keys(Object.assign({}, r.index, r.conflicts)).forEach(function (k) { if (!(k in head)) delete f.files[k]; }); keys(head).forEach(function (k) { f.files[k] = head[k]; });
            r.index = copy(head); r.conflicts = {}; r.merging = null; return '';
          }
          name = plain[0];
          if (!name) return sim.fail('fatal: No commit specified.');
          if (r.merging) return sim.fail('fatal: You have not concluded your merge (MERGE_HEAD exists).\nPlease, commit your changes before you merge.');
          id = r.branches[name] || r.seen[name] || resolve(r, name);      // a branch, a remote's branch, or any commit by its ID
          if (!id) return sim.fail('merge: ' + name + ' - not something we can merge');
          if (!same(head, r.index)) return sim.fail('error: Your local changes would be overwritten by merge.\nPlease commit your changes before you merge.');
          if (flags.indexOf('--squash') >= 0) {              // bring the branch's changes in as one set of staged changes, with no commit and no link back to the branch
            if (ancestors(r, tip)[id]) return 'Already up to date.';
            st = Object.keys(ancestors(r, tip)); b = null; Object.keys(ancestors(r, id)).forEach(function (c) { if (st.indexOf(c) >= 0 && (!b || r.commits[c].n > r.commits[b].n)) b = c; });
            list = threeWay(treeAt(r, b), head, treeAt(r, id));
            if (list.clash.length) return sim.fail('error: this practice repository can only squash a branch that merges cleanly.\nConflict in ' + list.clash.join(', '));
            keys(r.index).forEach(function (k) { if (!(k in list.merged)) delete f.files[k]; }); keys(list.merged).forEach(function (k) { f.files[k] = list.merged[k]; }); r.index = copy(list.merged);
            if (b === tip) return 'Updating ' + tip + '..' + id + '\nFast-forward\nSquash commit -- not updating HEAD\n' + diffstat(head, list.merged);      // the branch was simply ahead
            return 'Squash commit -- not updating HEAD\nAutomatic merge went well; stopped before committing as requested';
          }
          return mergeInto(sim, f, id, name);
        case 'restore':
          st = null; for (i = 0; i < rest.length; i++) { if (rest[i] === '--source' || rest[i] === '-s') { st = rest[i + 1]; plain = plain.filter(function (x) { return x !== st; }); } else if (/^--source=/.test(rest[i])) st = rest[i].slice(9); }
          if (st !== null) {                                 // an old version of a file, brought back as a change that isn't staged yet
            id = resolve(r, st || '');
            if (!id) return sim.fail("fatal: could not resolve '" + st + "'");
            if (!plain.length) return sim.fail('fatal: you must specify path(s) to restore');
            for (i = 0; i < plain.length; i++) if (!(plain[i] in r.commits[id].tree)) return sim.fail("error: pathspec '" + plain[i] + "' did not match any file(s) known to git");
            plain.forEach(function (k) { f.files[k] = r.commits[id].tree[k]; if (flags.indexOf('--staged') >= 0) r.index[k] = r.commits[id].tree[k]; });
            return '';
          }
          if (!plain.length) return sim.fail('fatal: you must specify path(s) to restore');
          list = plain[0] === '.' ? keys(flags.indexOf('--staged') >= 0 ? Object.assign({}, head, r.index) : r.index) : plain;
          for (i = 0; i < list.length; i++) if (!(list[i] in r.index) && !(list[i] in head)) return sim.fail("error: pathspec '" + list[i] + "' did not match any file(s) known to git");
          list.forEach(function (k) { if (flags.indexOf('--staged') >= 0) { if (k in head) r.index[k] = head[k]; else delete r.index[k]; } else if (k in r.index) f.files[k] = r.index[k]; });
          return '';
        case 'shortlog':                                   // who made how many commits
          list = Object.keys(ancestors(r, tip)).map(function (c) { return r.commits[c]; }).sort(function (x, y) { return x.n - y.n; });
          st = {}; list.forEach(function (c) { var w = /e/.test(flags.join('')) ? authorOf(c) : authorOf(c).replace(/ <.*>$/, ''); (st[w] = st[w] || []).push(c.msg); });
          un = keys(st);
          if (/n/.test(flags.join(''))) un.sort(function (x, y) { return st[y].length - st[x].length || (x < y ? -1 : 1); });
          if (/s/.test(flags.join(''))) return un.map(function (w) { return ('      ' + st[w].length).slice(-6) + '\t' + w; }).join('\n');
          return un.map(function (w) { return w + ' (' + st[w].length + '):\n' + st[w].map(function (m) { return '      ' + m; }).join('\n') + '\n'; }).join('\n').replace(/\n$/, '');
        case 'describe':                                   // the nearest tag, and how far HEAD has moved on from it
          id = plain[0] ? resolve(r, plain[0]) : tip;
          if (!id) return sim.fail("fatal: Not a valid object name " + plain[0]);
          b = ancestors(r, id); name = null; un = Infinity;
          keys(r.tags).forEach(function (t) {
            if (flags.indexOf('--tags') < 0 && !(r.tagMsg && r.tagMsg[t])) return;
            if (!b[r.tags[t]]) return;
            var gap = Object.keys(b).filter(function (c) { return !ancestors(r, r.tags[t])[c]; }).length;
            if (gap < un || (gap === un && t > name)) { un = gap; name = t; }
          });
          if (name === null) return sim.fail(keys(r.tags).length ? "fatal: No annotated tags can describe '" + id + "'.\nHowever, there were unannotated tags: try --tags." : "fatal: No names found, cannot describe anything.");
          return un === 0 ? name : name + '-' + un + '-g' + id;
        case 'grep':                                       // search the files Git is tracking
          name = plain[0]; if (name === undefined) return sim.fail('usage: git grep [-n] [-i] [-l] <pattern>');
          un = flags.indexOf('-i') >= 0; list = [];
          keys(r.index).forEach(function (k) {
            if (!(k in f.files)) return;
            var hits = f.files[k].replace(/\n$/, '').split('\n').map(function (l, n) { return [l, n + 1]; }).filter(function (x) { return un ? x[0].toLowerCase().indexOf(name.toLowerCase()) >= 0 : x[0].indexOf(name) >= 0; });
            if (!hits.length) return;
            if (flags.indexOf('-l') >= 0) { list.push(k); return; }
            hits.forEach(function (x) { list.push(k + ':' + (flags.indexOf('-n') >= 0 ? x[1] + ':' : '') + x[0]); });
          });
          if (!list.length) return sim.fail('');
          return list.join('\n');
        case 'tag':
          if (flags.indexOf('-n') >= 0) return keys(r.tags).map(function (t) { return (t + '                ').slice(0, Math.max(16, t.length + 1)) + (r.tagMsg && r.tagMsg[t] ? r.tagMsg[t].msg : r.commits[r.tags[t]].msg); }).join('\n');
          if (flags.indexOf('-a') >= 0 || rest.indexOf('-m') >= 0) {      // an annotated tag: a message, and who made it
            i = rest.indexOf('-m'); msg = i >= 0 ? rest[i + 1] : null;
            if (msg === null || msg === undefined) return sim.fail('fatal: an annotated tag needs a message: -m "…"');
            list = rest.filter(function (x, k) { return x.charAt(0) !== '-' && k !== i + 1; });
            if (!list.length) return sim.fail('usage: git tag -a <name> -m <message> [<commit>]');
            if (!tip) return sim.fail("fatal: Failed to resolve 'HEAD' as a valid ref.");
            if (list[0] in r.tags) return sim.fail("fatal: tag '" + list[0] + "' already exists");
            id = list[1] ? resolve(r, list[1]) : tip; if (!id) return sim.fail("fatal: Failed to resolve '" + list[1] + "' as a valid ref.");
            r.tags[list[0]] = id; r.tagMsg = r.tagMsg || {}; r.tagMsg[list[0]] = { msg: msg, who: whoOf(sim, r) }; return '';
          }
          if (flags.indexOf('-d') >= 0) { if (!(plain[0] in r.tags)) return sim.fail("error: tag '" + plain[0] + "' not found."); id = r.tags[plain[0]]; delete r.tags[plain[0]]; if (r.tagMsg) delete r.tagMsg[plain[0]]; return "Deleted tag '" + plain[0] + "' (was " + id + ')'; }
          if (!plain.length) return keys(r.tags).join('\n');
          if (!tip) return sim.fail("fatal: Failed to resolve 'HEAD' as a valid ref.");
          if (plain[0] in r.tags) return sim.fail("fatal: tag '" + plain[0] + "' already exists");
          id = plain[1] ? resolve(r, plain[1]) : tip; if (!id) return sim.fail("fatal: Failed to resolve '" + plain[1] + "' as a valid ref.");
          r.tags[plain[0]] = id; return '';
        case 'show':
          if (plain[0] && plain[0].indexOf(':') > 0) {       // git show REV:file prints that file as it was then
            id = resolve(r, plain[0].split(':')[0]); name = plain[0].split(':').slice(1).join(':');
            if (!id) return sim.fail("fatal: invalid object name '" + plain[0].split(':')[0] + "'.");
            if (!(name in r.commits[id].tree)) return sim.fail("fatal: path '" + name + "' does not exist in '" + plain[0].split(':')[0] + "'");
            return r.commits[id].tree[name].replace(/\n$/, '');
          }
          id = plain[0] ? resolve(r, plain[0]) : tip;
          if (!id) return sim.fail(plain[0] ? "fatal: ambiguous argument '" + plain[0] + "': unknown revision or path not in the working tree." : "fatal: your current branch '" + r.head + "' does not have any commits yet");
          st = treeAt(r, r.commits[id].parents[0]); out.push((r.tagMsg && r.tagMsg[plain[0]] ? 'tag ' + plain[0] + '\nTagger: ' + r.tagMsg[plain[0]].who + '\n\n' + r.tagMsg[plain[0]].msg + '\n\n' : '') + 'commit ' + id + decorate(r, id) + '\nAuthor: ' + authorOf(r.commits[id]) + '\n\n    ' + r.commits[id].msg + '\n');
          changes(st, r.commits[id].tree).forEach(function (c) { out.push('diff --git a/' + c[1] + ' b/' + c[1], '--- a/' + c[1], '+++ b/' + c[1], lineDiff(st[c[1]], r.commits[id].tree[c[1]]).join('\n')); });
          return out.join('\n');
        case 'stash':
          msg = null; b = [];                            // b: what is left once -m and its message are taken out
          for (i = 0; i < rest.length; i++) { if (rest[i] === '-m' || rest[i] === '--message') msg = rest[++i] === undefined ? '' : rest[i]; else if (/^--message=/.test(rest[i])) msg = rest[i].slice(10); else b.push(rest[i]); }
          name = b[0] && b[0].charAt(0) !== '-' ? b.shift() : 'push';
          un = function (x) { return x.msg !== null && x.msg !== undefined ? 'On ' + x.branch + ': ' + x.msg : 'WIP on ' + x.on; };      // how a stash is named in the list
          if (name === 'list') return r.stash.map(function (x, k) { return 'stash@{' + k + '}: ' + un(x); }).join('\n');
          if (name === 'clear') { r.stash.length = 0; return ''; }
          if (name === 'push' || name === 'save') {
            if (name === 'save' && b.filter(function (x) { return x.charAt(0) !== '-'; }).length) msg = b.filter(function (x) { return x.charAt(0) !== '-'; }).join(' ');
            if (!tip) return sim.fail('You do not have the initial commit yet');
            list = b.indexOf('-u') >= 0 || b.indexOf('--include-untracked') >= 0 ? keys(f.files).filter(function (k) { return !(k in r.index) && !ignored(f, k); }) : [];      // -u: new files Git isn't tracking go too
            if (same(head, r.index) && !changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; }) && !list.length) return 'No local changes to save';
            st = { on: (r.detached ? '(no branch)' : r.head) + ': ' + tip + ' ' + r.commits[tip].msg, branch: r.detached ? '(no branch)' : r.head, msg: msg, base: tip, index: copy(r.index), files: {}, untracked: {} };
            keys(Object.assign({}, head, r.index)).forEach(function (k) { if (k in f.files) st.files[k] = f.files[k]; else st.files[k] = null; });
            r.stash.unshift(st); keys(r.index).forEach(function (k) { if (!(k in head)) delete f.files[k]; }); keys(head).forEach(function (k) { f.files[k] = head[k]; }); r.index = copy(head);
            list.forEach(function (k) { st.untracked[k] = f.files[k]; delete f.files[k]; });
            st.id = hash('stash\u0003' + un(st) + '\u0003' + JSON.stringify(st.files) + JSON.stringify(st.untracked));
            return 'Saved working directory and index state ' + un(st);
          }
          if (name === 'pop' || name === 'apply' || name === 'drop' || name === 'show') {
            if (!r.stash.length) return sim.fail('No stash entries found.');
            id = b.filter(function (x) { return x.charAt(0) !== '-'; })[0];      // which stash: stash@{1}, or just 1; the newest if none is named
            i = id === undefined ? 0 : /^stash@\{\d+\}$/.test(id) ? +id.slice(7, -1) : /^\d+$/.test(id) ? +id : -1;
            if (i < 0 || i >= r.stash.length) return sim.fail('error: ' + id + ' is not a valid reference');
            st = r.stash[i]; ut = id === undefined ? 'refs/stash@{0}' : /^\d+$/.test(id) ? 'refs/stash@{' + id + '}' : id;
            if (name === 'show') {                       // what the stash changed: a summary, or with -p the changes themselves
              rt = copy(treeAt(r, st.base)); keys(st.files).forEach(function (k) { if (st.files[k] === null) delete rt[k]; else rt[k] = st.files[k]; });
              if (b.indexOf('-p') < 0 && b.indexOf('--patch') < 0) return diffstat(treeAt(r, st.base), rt);
              changes(treeAt(r, st.base), rt).forEach(function (c) { out.push('diff --git a/' + c[1] + ' b/' + c[1], '--- a/' + c[1], '+++ b/' + c[1], lineDiff(treeAt(r, st.base)[c[1]], rt[c[1]]).join('\n')); });
              return out.join('\n');
            }
            if (name !== 'drop') {
              if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: Your local changes would be overwritten by the stash.\nPlease commit your changes first.');
              list = keys(st.untracked || {}).filter(function (k) { return k in f.files; });
              if (list.length) return sim.fail(list.map(function (k) { return k + ' already exists, no checkout'; }).join('\n') + '\nerror: could not restore untracked files from stash');
              rt = treeAt(r, st.base);                  // only what the stash changed comes back, so work committed since stays as it is
              keys(st.files).forEach(function (k) { if (st.base && st.files[k] === (k in rt ? rt[k] : null)) return; if (st.files[k] === null) delete f.files[k]; else f.files[k] = st.files[k]; });
              keys(st.index).forEach(function (k) { if (!(k in head)) r.index[k] = st.index[k]; });
              keys(st.untracked || {}).forEach(function (k) { f.files[k] = st.untracked[k]; });
            }
            if (name !== 'apply') r.stash.splice(i, 1);
            return name === 'drop' ? 'Dropped ' + ut + ' (' + st.id + ')' : sim.git(['status']) + (name === 'pop' ? '\nDropped ' + ut + ' (' + st.id + ')' : '');
          }
          return sim.fail('fatal: this practice terminal knows git stash (with -m and -u), and git stash list, show, pop, apply, drop and clear');
        case 'reset':
          i = flags.indexOf('--hard') >= 0 ? 'hard' : flags.indexOf('--soft') >= 0 ? 'soft' : 'mixed';
          if (plain.length && !resolve(r, plain[0]) && plain[0] in Object.assign({}, head, r.index)) plain.unshift('HEAD');
          if (plain.length > 1) { plain.slice(1).forEach(function (k) { if (k in head) r.index[k] = head[k]; else delete r.index[k]; }); return ''; }
          id = resolve(r, plain[0] || 'HEAD');
          if (!id) return sim.fail("fatal: ambiguous argument '" + (plain[0] || 'HEAD') + "': unknown revision or path not in the working tree.");
          if (r.merging) { r.merging = null; r.conflicts = {}; }
          r.branches[r.head] = id; rt = treeAt(r, id);
          if (i === 'soft') return '';
          if (i === 'hard') { checkoutTree(f, rt); return 'HEAD is now at ' + id + ' ' + r.commits[id].msg; }
          r.index = copy(rt); un = changes(rt, f.files).filter(function (c) { return c[0] !== 'new file'; });
          return un.length ? 'Unstaged changes after reset:\n' + un.map(function (c) { return (c[0] === 'deleted' ? 'D' : 'M') + '\t' + c[1]; }).join('\n') : '';
        case 'revert': case 'cherry-pick':
          if (!plain[0]) return sim.fail('usage: git ' + cmd + ' <commit>');
          id = resolve(r, plain[0]);
          if (!id) return sim.fail("fatal: bad revision '" + plain[0] + "'");
          if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: your local changes would be overwritten by ' + cmd + '.\nhint: commit your changes or stash them to proceed.');
          st = cmd === 'revert' ? threeWay(r.commits[id].tree, head, treeAt(r, r.commits[id].parents[0])) : threeWay(treeAt(r, r.commits[id].parents[0]), head, r.commits[id].tree);
          if (st.clash.length) return sim.fail('error: could not ' + (cmd === 'revert' ? 'revert' : 'apply') + ' ' + id + '... ' + r.commits[id].msg + '\nThe change touches lines that have changed since, in ' + st.clash.join(', ') + '. This practice terminal can’t do that step by hand: make the change in the file and commit it.');
          if (same(st.merged, head)) return sim.fail('On branch ' + r.head + '\nnothing to commit, working tree clean');
          msg = cmd === 'revert' ? 'Revert "' + r.commits[id].msg + '"' : r.commits[id].msg;
          // a cherry-picked commit is a copy with an ID of its own: a real one differs by when it was committed, even on the same parent
          i = changes(head, st.merged).length; id = addCommit(r, msg, st.merged, [tip], cmd === 'cherry-pick' ? 'picked ' + id : undefined); r.branches[r.head] = id; checkoutTree(f, st.merged);
          return '[' + r.head + ' ' + id + '] ' + msg + '\n ' + plural(i, 'file') + ' changed';
        case 'rebase':
          st = { onto: null, squash: flags.indexOf('--autosquash') >= 0 };
          for (i = 0; i < rest.length; i++) if (rest[i] === '--onto') { st.onto = rest[i + 1] === undefined ? '' : rest[i + 1]; if (plain.indexOf(st.onto) >= 0) plain.splice(plain.indexOf(st.onto), 1); } else if (/^--onto=/.test(rest[i])) st.onto = rest[i].slice(7);
          if (!plain[0]) return sim.fail('usage: git rebase <branch>');
          if (plain[1] !== undefined && plain[1] !== r.head) {      // git rebase main topic: switch to topic first
            if (!(plain[1] in r.branches)) return sim.fail("fatal: no such branch/commit '" + plain[1] + "'");
            if ((b = usedBy(sim, r, plain[1])) && b !== f) return sim.fail("fatal: '" + plain[1] + "' is already used by worktree at '" + pathOf(sim, b) + "'");
          }
          id = resolve(r, plain[0]);
          if (!id) return sim.fail("fatal: invalid upstream '" + plain[0] + "'");
          name = st.onto !== null ? resolve(r, st.onto) : id;      // where the commits go: --onto, or the upstream itself
          if (!name) return sim.fail("fatal: Does not point to a valid commit '" + st.onto + "'");
          if (r.merging) return sim.fail('fatal: You have not concluded your merge (MERGE_HEAD exists).');
          if (!same(head, r.index) || changes(r.index, f.files).some(function (c) { return c[0] !== 'new file'; })) return sim.fail('error: cannot rebase: You have unstaged changes.\nerror: Please commit or stash them.');
          if (plain[1] !== undefined && plain[1] !== r.head) { if ((un = moveTo(f, treeAt(r, r.branches[plain[1]])))) return sim.fail(un); r.prev = r.head; r.head = plain[1]; r.detached = null; tip = tipOf(r); head = treeAt(r, tip); }
          un = ancestors(r, id); ut = ancestors(r, name); list = Object.keys(ancestors(r, tip)).filter(function (c) { return !un[c] && !ut[c] && r.commits[c].parents.length < 2; }).map(function (c) { return r.commits[c]; }).sort(function (x, y) { return x.n - y.n; });      // what is already where the commits are going is left out
          if (!st.squash && st.onto === null && ancestors(r, tip)[id]) return 'Current branch ' + r.head + ' is up to date.';
          if (!st.squash && st.onto !== null && (list.length ? list[0].parents[0] === name : tip === name)) return 'Current branch ' + r.head + ' is up to date.';
          list = list.map(function (c) { return { c: c, fixes: [] }; });
          if (st.squash) {                               // --autosquash: each "fixup! …" commit goes straight after the commit it mends, and is folded into it
            ut = [];
            list.forEach(function (x) {
              var m = /^(?:fixup! )+(.*)$/.exec(x.c.msg), t = null;
              if (m) t = ut.filter(function (y) { return y.c.msg === m[1]; })[0] || ut.filter(function (y) { return m[1].length >= 4 && y.c.id.indexOf(m[1]) === 0; })[0] || ut.filter(function (y) { return y.c.msg.indexOf(m[1]) === 0; })[0];
              if (t) t.fixes.push(x.c); else ut.push(x);
            });
            list = ut;
          }
          rt = name;
          for (i = 0; i < list.length; i++) {
            [list[i].c].concat(list[i].fixes).forEach(function (c, k) {
              if (st.err) return;
              var m = threeWay(treeAt(r, c.parents[0]), treeAt(r, rt), c.tree), was = r.commits[rt];
              if (st.onto !== null && same(m.merged, treeAt(r, rt))) return;      // a commit whose change is already there is dropped
              if (m.clash.length) { st.err = 'error: could not apply ' + c.id + '... ' + c.msg + '\nBoth branches changed the same lines of ' + m.clash.join(', ') + '. This practice terminal can’t rebase through a conflict, so nothing has been changed. Use `git merge ' + plain[0] + '` here instead, and fix the conflict there.'; return; }
              rt = k ? addCommit(r, was.msg, m.merged, was.parents) : addCommit(r, c.msg, m.merged, [rt]);      // a fixup replaces the commit before it, keeping that one's message
              if (!r.commits[rt].author && (k ? was : c).author) r.commits[rt].author = (k ? was : c).author;
            });
            if (st.err) return sim.fail(st.err);
          }
          r.branches[r.head] = rt; checkoutTree(f, treeAt(r, rt));
          return 'Successfully rebased and updated refs/heads/' + r.head + '.';
        case 'worktree':                                 // more than one working tree: each its own folder, files and HEAD, sharing one history
          name = plain[0]; b = mainOf(r); b.trees = b.trees || []; if (!b.folder && !r.main) b.folder = f;
          if (name === 'list') {
            list = [b.folder].concat(b.trees.map(function (t) { return t.folder; })).filter(Boolean);
            i = Math.max.apply(null, list.map(function (x) { return pathOf(sim, x).length; }));
            return list.map(function (x) { var p = pathOf(sim, x); return p + new Array(i - p.length + 2).join(' ') + ' ' + (tipOf(x.repo) || '0000000') + ' ' + (x.repo.detached ? '(detached HEAD)' : '[' + x.repo.head + ']'); }).join('\n');
          }
          if (name === 'add') {
            un = rest.slice(rest.indexOf('add') + 1); st = { nb: null, det: false, w: [] };
            for (i = 0; i < un.length; i++) { if (un[i] === '-b' || un[i] === '-B') { st.nb = un[++i]; if (st.nb === undefined) return sim.fail("error: switch `b' requires a value"); } else if (un[i] === '--detach' || un[i] === '-d') st.det = true; else if (un[i].charAt(0) === '-') return sim.fail('error: unknown option `' + un[i].replace(/^-+/, '') + "'\nusage: git worktree add [-b <new-branch>] <path> [<commit-ish>]"); else st.w.push(un[i]); }
            if (!st.w[0]) return sim.fail('usage: git worktree add [-b <new-branch>] <path> [<commit-ish>]');
            ut = /^\.\.\/([\w.-]+)\/?$/.exec(st.w[0]);
            if (f === sim.root || !ut) return sim.fail('This practice terminal puts a new worktree beside the project’s own folder, so its path starts with ../, as in git worktree add ../hotfix');
            if (sim.root.sub[ut[1]]) return sim.fail("fatal: '" + st.w[0] + "' already exists");
            if (!tip) return sim.fail("fatal: invalid reference: " + (st.w[1] || r.head));
            if (st.nb) {                                 // -b: a new branch, starting where you say, or at HEAD
              if (st.nb in r.branches) return sim.fail("fatal: a branch named '" + st.nb + "' already exists");
              id = resolve(r, st.w[1] || 'HEAD'); if (!id) return sim.fail('fatal: invalid reference: ' + st.w[1]);
              name = st.nb; msg = "new branch '" + name + "'"; r.branches[name] = id;
            } else if (st.w[1] && !st.det && st.w[1] in r.branches) { name = st.w[1]; id = r.branches[name]; msg = "checking out '" + name + "'"; }
            else if (st.w[1] || st.det) { id = resolve(r, st.w[1] || 'HEAD'); if (!id) return sim.fail('fatal: invalid reference: ' + st.w[1]); name = null; msg = 'detached HEAD ' + id; }
            else if (ut[1] in r.branches) { name = ut[1]; id = r.branches[name]; msg = "checking out '" + name + "'"; }      // no branch named: one called after the folder, made if it isn't there
            else { name = ut[1]; id = tip; msg = "new branch '" + name + "'"; }
            if (name && (h = usedBy(sim, r, name))) return sim.fail("fatal: '" + name + "' is already used by worktree at '" + pathOf(sim, h) + "'");
            if (name && !(name in r.branches)) r.branches[name] = id;
            h = { name: ut[1], files: {}, repo: linkRepo(b), sub: {} }; h.repo.folder = h;
            if (name) h.repo.head = name; else { h.repo.head = b.head; h.repo.detached = id; }
            checkoutTree(h, treeAt(r, id)); b.trees.push({ folder: h }); sim.root.sub[ut[1]] = h;
            return 'Preparing worktree (' + msg + ')\nHEAD is now at ' + id + ' ' + r.commits[id].msg;
          }
          if (name === 'remove') {
            ut = /^\.\.\/([\w.-]+)\/?$/.exec(plain[1] || '');
            if (!plain[1]) return sim.fail('usage: git worktree remove [<options>] <worktree>');
            h = ut && sim.root.sub[ut[1]];
            if (h && h === b.folder) return sim.fail("fatal: '" + plain[1] + "' is a main working tree");
            i = b.trees.map(function (t) { return t.folder; }).indexOf(h);
            if (!h || i < 0) return sim.fail("fatal: '" + plain[1] + "' is not a working tree");
            if (h === f) return sim.fail('This practice terminal can’t remove the folder you’re standing in. Go to another one first, such as with cd ../' + b.folder.name);
            if (flags.indexOf('--force') < 0 && flags.indexOf('-f') < 0 && (!same(treeAt(h.repo, tipOf(h.repo)), h.repo.index) || changes(h.repo.index, h.files).some(function (c) { return c[0] !== 'new file' || !ignored(h, c[1]); }))) return sim.fail("fatal: '" + plain[1] + "' contains modified or untracked files, use --force to delete it");
            b.trees.splice(i, 1); delete sim.root.sub[ut[1]]; return '';
          }
          if (name === 'prune') return '';
          return sim.fail('fatal: this practice terminal knows git worktree add, list, remove and prune');
        case 'remote':
          if (plain[0] === 'add') {
            if (!plain[1] || !plain[2]) return sim.fail('usage: git remote add <name> <url>');
            if (r.remotes[plain[1]]) return sim.fail('error: remote ' + plain[1] + ' already exists.');
            r.remotes[plain[1]] = plain[2]; hubOf(sim, plain[2]); return '';
          }
          if (plain[0] === 'rename') {
            if (!plain[1] || !plain[2]) return sim.fail('usage: git remote rename <old> <new>');
            if (!r.remotes[plain[1]]) return sim.fail("error: No such remote: '" + plain[1] + "'");
            if (r.remotes[plain[2]]) return sim.fail('error: remote ' + plain[2] + ' already exists.');
            r.remotes[plain[2]] = r.remotes[plain[1]]; delete r.remotes[plain[1]];
            keys(r.seen).forEach(function (k) { if (k.indexOf(plain[1] + '/') === 0) { r.seen[plain[2] + k.slice(plain[1].length)] = r.seen[k]; delete r.seen[k]; } });
            keys(r.upstream).forEach(function (k) { if (r.upstream[k].indexOf(plain[1] + '/') === 0) r.upstream[k] = plain[2] + r.upstream[k].slice(plain[1].length); });
            return '';
          }
          if (plain[0] === 'remove' || plain[0] === 'rm') { if (!r.remotes[plain[1]]) return sim.fail("error: No such remote: '" + plain[1] + "'"); delete r.remotes[plain[1]]; return ''; }
          return keys(r.remotes).map(function (n) { return flags.indexOf('-v') >= 0 ? n + '\t' + r.remotes[n] + ' (fetch)\n' + n + '\t' + r.remotes[n] + ' (push)' : n; }).join('\n');
        case 'push':
          name = plain[1] || r.head;
          if (!plain.length && !r.upstream[r.head] && flags.indexOf('-u') < 0 && flags.indexOf('--set-upstream') < 0) {
            if (!r.remotes.origin) return sim.fail('fatal: No configured push destination.\nEither specify the URL from the command-line or configure a remote repository using\n\n    git remote add <name> <url>');
            return sim.fail('fatal: The current branch ' + r.head + ' has no upstream branch.\nTo push the current branch and set the remote as upstream, use\n\n    git push --set-upstream origin ' + r.head);
          }
          un = plain[0] || (r.upstream[r.head] || 'origin/').split('/')[0];          // which remote: the one named, or the one this branch follows
          url = r.remotes[un];
          if (!url) return sim.fail("fatal: '" + un + "' does not appear to be a git repository\nfatal: Could not read from remote repository.");
          h = hubOf(sim, url);
          if (flags.indexOf('--delete') >= 0 || flags.indexOf('-d') >= 0) {      // git push origin --delete NAME: take a branch off the remote
            name = plain[1];
            if (!name) return sim.fail('fatal: --delete doesn\'t make sense without any refs');
            if (h.locked) return sim.fail('remote: Permission to ' + url.replace(/^https?:\/\/[^\/]+\//, '') + ' denied to you.\nfatal: unable to access \'' + url + "/': The requested URL returned error: 403");
            if (!h.branches[name]) return sim.fail("error: unable to delete '" + name + "': remote ref does not exist\nerror: failed to push some refs to '" + url + "'");
            delete h.branches[name]; delete r.seen[un + '/' + name]; if (r.upstream[name] === un + '/' + name) delete r.upstream[name];
            return 'To ' + url + '\n - [deleted]         ' + name;
          }
          if (flags.indexOf('--tags') >= 0 || (plain[1] && !(plain[1] in r.branches) && plain[1] in r.tags)) {      // pushing tags: git push origin v1.0, or --tags for all of them
            if (h.locked) return sim.fail('remote: Permission to ' + url.replace(/^https?:\/\/[^\/]+\//, '') + ' denied to you.\nfatal: unable to access \'' + url + "/': The requested URL returned error: 403");
            list = flags.indexOf('--tags') >= 0 ? keys(r.tags) : [plain[1]]; h.tags = h.tags || {}; h.tagMsg = h.tagMsg || {};
            list.forEach(function (t) { if (h.tags[t] === r.tags[t]) return; carry(r.commits, h.commits, r.tags[t]); out.push(' * [new tag]         ' + t + ' -> ' + t); h.tags[t] = r.tags[t]; if (r.tagMsg && r.tagMsg[t]) h.tagMsg[t] = r.tagMsg[t]; });
            return out.length ? 'To ' + url + '\n' + out.join('\n') : 'Everything up-to-date';
          }
          id = r.branches[name];
          if (!id) return sim.fail('error: src refspec ' + name + ' does not match any\nerror: failed to push some refs to \'' + url + "'");
          rt = h.branches[name];
          if (h.locked) return sim.fail('remote: Permission to ' + url.replace(/^https?:\/\/[^\/]+\//, '') + ' denied to you.\nfatal: unable to access \'' + url + "/': The requested URL returned error: 403");      // somebody else's project: you can read it, and not write to it
          st = flags.indexOf('-u') >= 0 || flags.indexOf('--set-upstream') >= 0;
          if (st) r.upstream[name] = un + '/' + name;
          if (rt === id) { r.seen[un + '/' + name] = id; return 'Everything up-to-date' + (st ? "\nbranch '" + name + "' set up to track '" + un + '/' + name + "'." : ''); }
          if (rt && !ancestors(r, id)[rt] && flags.indexOf('--force-with-lease') >= 0 && r.seen[un + '/' + name] !== rt) return sim.fail('To ' + url + '\n ! [rejected]        ' + name + ' -> ' + name + ' (stale info)\nerror: failed to push some refs to \'' + url + "'\nhint: somebody else has pushed since you last fetched, so the push was stopped. Fetch, look, and decide again.");
          i = flags.indexOf('-f') >= 0 || flags.indexOf('--force') >= 0 || flags.indexOf('--force-with-lease') >= 0;
          if (h.protect && h.protect[name] && (!rt || ancestors(r, id)[rt] || i)) return sim.fail('remote: error: GH006: Protected branch update failed for refs/heads/' + name + '.\nremote: error: Changes must be made through a pull request.\nTo ' + url + '\n ! [remote rejected] ' + name + ' -> ' + name + ' (protected branch hook declined)\nerror: failed to push some refs to \'' + url + "'");      // a protected branch on GitHub: changes arrive through pull requests only
          if (rt && !ancestors(r, id)[rt] && i) {      // replace what the remote has with what you have
            carry(r.commits, h.commits, id); h.branches[name] = id; r.seen[un + '/' + name] = id;
            return 'To ' + url + '\n + ' + rt + '...' + id + ' ' + name + ' -> ' + name + ' (forced update)';
          }
          if (rt && !ancestors(r, id)[rt]) {
            if (r.commits[rt]) return sim.fail('To ' + url + '\n ! [rejected]        ' + name + ' -> ' + name + ' (non-fast-forward)\nerror: failed to push some refs to \'' + url + "'\nhint: Updates were rejected because the tip of your current branch is behind\nhint: its remote counterpart. If you want to integrate the remote changes,\nhint: use 'git pull' before pushing again.\nhint: See the 'Note about fast-forwards' in 'git push --help' for details.");      // you have its commit and have left it behind: the branch was rewritten here
            return sim.fail('To ' + url + '\n ! [rejected]        ' + name + ' -> ' + name + ' (fetch first)\nerror: failed to push some refs to \'' + url + "'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: 'git pull' before pushing again.\nhint: See the 'Note about fast-forwards' in 'git push --help' for details.");
          }
          carry(r.commits, h.commits, id); h.branches[name] = id; r.seen[un + '/' + name] = id;
          runWorkflows(sim, h, r.commits[id].tree, name, r.commits[id].msg, id);
          return 'To ' + url + '\n' + (rt ? '   ' + rt + '..' + id + '  ' + name + ' -> ' + name : ' * [new branch]      ' + name + ' -> ' + name) + (st ? "\nbranch '" + name + "' set up to track '" + un + '/' + name + "'." : '');
        case 'pull': case 'fetch':
          if (cmd === 'fetch' && flags.indexOf('--all') >= 0) return keys(r.remotes).map(function (n) { return sim.git0(['fetch', n]); }).filter(Boolean).join('\n');
          url = r.remotes[plain[0] || 'origin'];
          if (!url) return sim.fail("fatal: '" + (plain[0] || 'origin') + "' does not appear to be a git repository\nfatal: Could not read from remote repository.");
          un = plain[0] || 'origin';
          name = plain[1] || (r.upstream[r.head] ? r.upstream[r.head].replace(/^[^\/]+\//, '') : r.head);
          h = hubOf(sim, url);
          if (cmd === 'fetch' && !plain[1]) {                // a fetch with no branch named brings news of every branch the remote has
            list = [];
            keys(h.branches).forEach(function (bn) {
              var was = r.seen[un + '/' + bn], now = h.branches[bn];
              carry(h.commits, r.commits, now); r.seen[un + '/' + bn] = now;
              if (was !== now) list.push([was ? '   ' + was + '..' + now + '  ' : ' * [new branch]      ', bn, un + '/' + bn]);
            });
            Object.keys(r.commits).forEach(function (c) { r.seq = Math.max(r.seq, r.commits[c].n); });
            return fetched(url, list);
          }
          rt = h.branches[name];
          if (!rt) return sim.fail("fatal: couldn't find remote ref " + name);
          carry(h.commits, r.commits, rt); Object.keys(r.commits).forEach(function (c) { r.seq = Math.max(r.seq, r.commits[c].n); });
          i = r.seen[un + '/' + name]; r.seen[un + '/' + name] = rt;
          if (cmd === 'fetch') return i === rt ? '' : fetched(url, [['   ' + (i || '0000000') + '..' + rt + '  ', name, un + '/' + name]]);
          if (!same(head, r.index)) return sim.fail('error: Your local changes would be overwritten by merge.\nPlease commit your changes before you merge.');
          if (flags.indexOf('--rebase') >= 0 || flags.indexOf('-r') >= 0) return (i === rt ? '' : fetched(url, [['   ' + (i || '0000000') + '..' + rt + '  ', name, un + '/' + name]]) + '\n') + sim.git0(['rebase', un + '/' + name]);      // replay your commits on top of theirs, in place of a merge
          return (i === rt ? '' : fetched(url, [['   ' + (i || '0000000') + '..' + rt + '  ', name, un + '/' + name]]) + '\n') + mergeInto(sim, f, rt, un + '/' + name);
      }
      return sim.fail("git: '" + cmd + "' is not a git command. See 'git --help'.");
    };
    /* ── GitHub Actions, in practice. A push to the pretend GitHub runs the workflows in .github/workflows on the practice Linux
       machine: each job starts from an empty folder, actions/checkout puts the project's files in it, and each run: step goes
       through bash -e, so the first command that fails ends the step, and a failed step ends the job. ── */
    function yaml(text) {                                // the part of YAML a workflow needs: maps, lists, | blocks, [a, b] and quotes
      var lines = String(text).replace(/\t/g, '  ').split('\n').map(function (l) { return { ind: l.search(/\S/), t: l.replace(/\s+#.*$/, '').trim(), raw: l }; }), i = 0;
      var scalar = function (v) { v = v.trim(); if (/^!\s/.test(v)) v = v.replace(/^!\s+/, ''); if (/^\[.*\]$/.test(v)) return v.slice(1, -1).split(',').map(function (x) { return scalar(x); }).filter(function (x) { return x !== ''; }); if (/^(['"]).*\1$/.test(v)) return v.slice(1, -1); return v; };
      var skip = function () { while (i < lines.length && (lines[i].ind < 0 || lines[i].t === '' || lines[i].t.charAt(0) === '#')) i++; };
      var block = function (ind) {                       // a | block: the lines indented further than its key, as they are
        var out = [], base = null;
        while (i < lines.length && (lines[i].ind < 0 || lines[i].ind > ind)) { if (lines[i].ind >= 0 && base === null) base = lines[i].ind; out.push(lines[i].ind < 0 ? '' : lines[i].raw.slice(base)); i++; }
        return out.join('\n').replace(/\n+$/, '');
      };
      var node = function (ind) {
        skip(); if (i >= lines.length || lines[i].ind < ind) return null;
        var me = lines[i].ind, out, m, rest;
        if (lines[i].t.charAt(0) === '-') {
          out = [];
          while (i < lines.length && lines[i].ind === me && lines[i].t.charAt(0) === '-') {
            rest = lines[i].t.slice(1).trim();
            if (!rest) { i++; out.push(node(me + 1)); }
            else if ((m = /^([\w.-]+):\s*(.*)$/.exec(rest))) { lines[i] = { ind: me + 2, t: rest, raw: new Array(me + 3).join(' ') + rest }; out.push(node(me + 2)); }
            else { out.push(scalar(rest)); i++; }
            skip();
          }
          return out;
        }
        out = {};
        while (i < lines.length && lines[i].ind === me && lines[i].t.charAt(0) !== '-') {
          m = /^([\w.-]+):\s*(.*)$/.exec(lines[i].t);
          if (!m) throw new Error('line ' + (i + 1) + ': expected a name and a colon, such as runs-on: ubuntu-latest');
          i++;
          if (m[2] === '|' || m[2] === '>') out[m[1]] = block(me);
          else if (m[2] !== '') out[m[1]] = scalar(m[2]);
          else { skip(); out[m[1]] = i < lines.length && lines[i].ind > me ? node(lines[i].ind) : (i < lines.length && lines[i].ind === me && lines[i].t.charAt(0) === '-' ? node(me) : null); }
          skip();
        }
        return out;
      };
      return node(0) || {};
    }
    /* ── Hooks: scripts in .git/hooks (or the folder core.hooksPath names) that Git runs at moments of its own. pre-commit runs before
       a commit is made, and commit-msg is handed the message; either can stop the commit by finishing with an error. They run on the
       practice Linux machine, in a copy of your files, and can ask git for the staged changes and the branch. ── */
    var HOOKGIT = 'git() {\n  if [ "$*" = "diff --cached" ] || [ "$*" = "diff --staged" ]; then\n    cat /home/sam/.loop/staged\n' +
      '  elif [ "$*" = "diff --cached --name-only" ] || [ "$*" = "diff --staged --name-only" ] || [ "$*" = "diff --name-only --cached" ]; then\n    cat /home/sam/.loop/names\n' +
      '  elif [ "$*" = "branch --show-current" ] || [ "$*" = "rev-parse --abbrev-ref HEAD" ]; then\n    cat /home/sam/.loop/branch\n' +
      '  else\n    echo "This practice hook can run git diff --cached, git diff --cached --name-only and git branch --show-current" >&2\n    return 1\n  fi\n}\n';
    function runHook(sim, f, r, name, msg) {
      var hp = setting(sim, r, 'core.hookspath'), label = hp ? String(hp).replace(/^\.\//, '').replace(/\/+$/, '') + '/' + name : '.git/hooks/' + name, w = spot(sim, label), text = w.o[w.k], head, setup, res, outs, mark;
      if (text === undefined) return null;
      if (!w.x[w.k]) return { ok: true, out: "hint: The '" + label + "' hook was ignored because it's not set as executable.\nhint: You can disable this warning with `git config advice.ignoredHook false`." };
      if (typeof LOOP_SH === 'undefined') return { ok: true, out: '' };
      head = treeAt(r, tipOf(r));
      var put = function (path, body) { return body === '' ? 'touch ' + shq(path) : 'cat > ' + shq(path) + " << 'LOOPEOF'\n" + body.replace(/\n$/, '') + '\nLOOPEOF'; };
      setup = ['mkdir -p /home/sam/work/.git /home/sam/.loop'];
      keys(f.files).forEach(function (k) { if (k.indexOf('/') >= 0) setup.push('mkdir -p ' + shq('/home/sam/work/' + k.replace(/\/[^\/]*$/, ''))); setup.push(put('/home/sam/work/' + k, f.files[k])); });
      setup.push(put('/home/sam/.loop/staged', changes(head, r.index).map(function (c) { return 'diff --git a/' + c[1] + ' b/' + c[1] + '\n--- a/' + c[1] + '\n+++ b/' + c[1] + '\n' + lineDiff(head[c[1]], r.index[c[1]]).join('\n'); }).join('\n')));
      setup.push(put('/home/sam/.loop/names', changes(head, r.index).map(function (c) { return c[1]; }).join('\n')));
      setup.push(put('/home/sam/.loop/branch', r.detached ? 'HEAD' : r.head));
      if (msg !== undefined) setup.push(put('/home/sam/work/.git/COMMIT_EDITMSG', msg));
      setup.push(put('/home/sam/.loop/hook', HOOKGIT + text));
      res = LOOP_SH.run(['cd ~/work', 'sh /home/sam/.loop/hook' + (msg !== undefined ? ' .git/COMMIT_EDITMSG' : ''), 'echo "@@hook $?"'].join('\n'), { world: 'sh', setup: setup.join('\n') });
      outs = res.runs.map(function (x) { return x.out; }); mark = /@@hook (\d+)/.exec(outs[2] || '') || ['', '1'];
      return { ok: mark[1] === '0', out: String(outs[1] || '').replace(/\n+$/, '') };
    }
    function hookStop(sim, hk, name) { if (!sim.err) sim.err = (hk.out ? hk.out + '\n' : '') + '(stopped by the ' + name + ' hook)'; return hk.out; }
    /* Signing a commit with the SSH key: gpg.format has to be ssh, and user.signingKey has to name the key. Gives back Git's error, or '' */
    function signer(sim, r) {
      var k = setting(sim, r, 'user.signingkey');
      if (String(setting(sim, r, 'gpg.format') || 'openpgp').toLowerCase() !== 'ssh') { k = k || whoOf(sim, r); return 'error: gpg failed to sign the data:\ngpg: skipped "' + k + '": No secret key\n[GNUPG:] INV_SGNR 9 ' + k + '\n[GNUPG:] FAILURE sign 17\ngpg: signing failed: No secret key\n\nfatal: failed to write commit object'; }      // without gpg.format ssh, Git asks GPG, which has no such key
      if (!k) return 'error: user.signingKey needs to be set for ssh signing\nfatal: failed to write commit object';
      if (!/^(~|\/home\/you)\/\.ssh\/id_ed25519(\.pub)?$/.test(k) && String(k).indexOf('key::' + KEY) !== 0) return "error: Couldn't load public key " + k + ': No such file or directory\nfatal: failed to write commit object';
      return '';
    }
    var shq = function (p) { return "'" + String(p).replace(/'/g, "'\\''") + "'"; };
    function runWorkflows(sim, h, tree, branch, title, sha) {
      var flows = keys(tree).filter(function (k) { return /^\.github\/workflows\/[^\/]+\.ya?ml$/.test(k); });
      flows.forEach(function (path) {
        var wf, run = { id: 100 + (sim.runSeq = (sim.runSeq || 0) + 1), file: path, title: title, branch: branch, sha: sha, workflow: path.split('/').pop(), jobs: [], ok: true, bad: null }, on, jobs;
        h.runs = h.runs || [];
        try { wf = yaml(tree[path]); } catch (e) { run.ok = false; run.bad = 'Invalid workflow file: ' + path + '\n' + e.message; h.runs.unshift(run); return; }
        run.workflow = wf.name || run.workflow;
        on = wf.on || wf['true'];
        var events = typeof on === 'string' ? [on] : Array.isArray(on) ? on : on && typeof on === 'object' ? Object.keys(on) : [];
        if (events.indexOf('push') < 0) return;
        if (on && !Array.isArray(on) && typeof on === 'object' && on.push && on.push.branches) { var br = [].concat(on.push.branches); if (br.indexOf(branch) < 0 && br.indexOf('*') < 0) return; }
        jobs = wf.jobs && typeof wf.jobs === 'object' ? wf.jobs : null;
        if (!jobs) { run.ok = false; run.bad = 'Invalid workflow file: ' + path + '\nIt needs jobs:, with at least one job under it'; h.runs.unshift(run); return; }
        Object.keys(jobs).forEach(function (jn) {
          var job = jobs[jn] || {}, steps = Array.isArray(job.steps) ? job.steps : [], code = ['cd ~/work'], setup = ['mkdir -p /home/sam/work /home/sam/.steps'], res = { name: job.name || jn, steps: [], ok: true }, k, r, outs, failed = false;
          if (!job['runs-on']) { res.ok = false; res.steps.push({ name: 'Set up job', ok: false, log: 'The job ' + jn + ' needs runs-on: ubuntu-latest' }); run.jobs.push(res); run.ok = false; return; }
          if (!/^ubuntu-/.test(job['runs-on'])) { res.ok = false; res.steps.push({ name: 'Set up job', ok: false, log: 'This practice runner has ubuntu-latest only, not ' + job['runs-on'] }); run.jobs.push(res); run.ok = false; return; }
          steps.forEach(function (st, n) {
            var body;
            st = st || {};
            if (st.uses) {
              if (/^actions\/checkout@/.test(st.uses)) body = keys(tree).map(function (f) { var dir = f.indexOf('/') >= 0 ? f.replace(/\/[^\/]*$/, '') : ''; return (dir ? 'mkdir -p ' + shq(dir) + '\n' : '') + 'cat > ' + shq(f) + " << 'LOOPEOF'\n" + tree[f].replace(/\n$/, '') + '\nLOOPEOF'; }).join('\n') + '\necho "Checked out ' + keys(tree).length + ' files"';
              else if (/^actions\/setup-[\w-]+@/.test(st.uses)) body = 'echo "Set up: the practice runner already has what it needs"';
              else body = 'echo "This practice runner knows actions/checkout and the actions/setup- ones, not ' + st.uses.replace(/"/g, '') + '" >&2\nexit 1';
            } else if (st.run !== undefined) body = String(st.run);
            else body = 'echo "A step needs run: or uses:" >&2\nexit 1';
            setup.push('cat > /home/sam/.steps/' + n + ".sh << 'LOOPSTEP'\n" + body + '\nLOOPSTEP');
            code.push('bash -e /home/sam/.steps/' + n + '.sh', 'echo "@@step $?"');
            res.steps.push({ name: st.name || (st.uses ? 'Run ' + st.uses : 'Run ' + String(st.run).split('\n')[0]), ok: null, log: '' });
          });
          if (typeof LOOP_SH === 'undefined') return;
          r = LOOP_SH.run(code.join('\n'), { world: 'sh', setup: setup.join('\n') });
          outs = r.runs.map(function (x) { return x.out; });
          for (k = 0; k < res.steps.length; k++) {
            var log = outs[1 + k * 2] || '', mark = /@@step (\d+)/.exec(outs[2 + k * 2] || '') || ['', '1'];
            if (failed) { res.steps[k].ok = null; continue; }
            res.steps[k].log = log.replace(/\n$/, ''); res.steps[k].ok = mark[1] === '0'; res.steps[k].code = +mark[1];
            if (!res.steps[k].ok) failed = true;
          }
          res.ok = !failed; if (failed) run.ok = false;
          run.jobs.push(res);
        });
        h.runs.unshift(run);
      });
    }
    /* ── gh pr: pull requests on the pretend GitHub. create opens one from a pushed branch, view shows it, and merge merges it in one of
       GitHub's three ways. Reviews are asked of the people CODEOWNERS names, and a protected branch waits for an approval. ── */
    var repoName = function (url) { return String(url).replace(/^https?:\/\/[^\/]+\//, '').replace(/\.git$/, '').replace(/\/+$/, ''); };
    function ownerRe(p) {                                // a CODEOWNERS pattern, read the way .gitignore patterns are
      var anchored = p.charAt(0) === '/' || p.replace(/\/$/, '').indexOf('/') >= 0, dir = /\/$/.test(p), body;
      p = p.replace(/^\//, '').replace(/\/$/, '');
      body = p.split('**').map(function (x) { return x.split('*').map(function (y) { return y.replace(/[.+?^${}()|[\]\\]/g, '\\$&'); }).join('[^/]*'); }).join('.*');
      return new RegExp((anchored ? '^' : '(^|/)') + body + (dir ? '/' : /\*$/.test(p) ? '$' : '(/|$)'));
    }
    function owners(tree, files) {                       // for each file, the last line of CODEOWNERS that matches it names its owners
      var text = tree['.github/CODEOWNERS'] || tree.CODEOWNERS || tree['docs/CODEOWNERS'], rules = [], out = [];
      if (!text) return out;
      text.split('\n').forEach(function (l) { var w = l.replace(/#.*$/, '').trim().split(/\s+/); if (w[0]) rules.push({ re: ownerRe(w[0]), who: w.slice(1) }); });
      files.forEach(function (k) { var hit = null; rules.forEach(function (x) { if (x.re.test(k)) hit = x; }); if (hit) hit.who.forEach(function (o) { o = o.replace(/^@/, ''); if (out.indexOf(o) < 0) out.push(o); }); });
      return out;
    }
    function hubRepo(h) { var n = 0; Object.keys(h.commits).forEach(function (c) { n = Math.max(n, h.commits[c].n || 0); }); return { commits: h.commits, seq: n }; }
    function baseOf(hr, a, b) { var x = ancestors(hr, a), best = null; Object.keys(ancestors(hr, b)).forEach(function (c) { if (x[c] && (!best || hr.commits[c].n > hr.commits[best].n)) best = c; }); return best; }
    function prSums(h, pr) {                             // the commits a pull request brings, and the lines it adds and takes away
      var hr = hubRepo(h), base = h.branches[pr.base], head = h.branches[pr.head], ab = ancestors(hr, base), mb = baseOf(hr, base, head), from = treeAt(hr, mb), to = treeAt(hr, head), add = 0, del = 0;
      if (pr.state !== 'OPEN' && pr.sums) return pr.sums;
      changes(from, to).forEach(function (c) { lineDiff(from[c[1]], to[c[1]]).forEach(function (l) { if (l.charAt(0) === '+') add++; else if (l.charAt(0) === '-') del++; }); });
      return { list: Object.keys(ancestors(hr, head)).filter(function (c) { return !ab[c] && h.commits[c].parents.length < 2; }).map(function (c) { return h.commits[c]; }).sort(function (x, y) { return x.n - y.n; }), add: add, del: del, files: changes(from, to).map(function (c) { return c[1]; }), mb: mb };
    }
    function ghPr(sim, a, r, url, h) {
      var full = repoName(url), o = { title: null, body: null, base: null, head: null, how: null, del: false, n: null }, i, pr, sums, out = [], id, tmp, st, rt, sw;
      for (i = 2; i < a.length; i++) {
        if (a[i] === '--title' || a[i] === '-t') o.title = a[++i] === undefined ? '' : a[i]; else if (a[i] === '--body' || a[i] === '-b') o.body = a[++i] === undefined ? '' : a[i];
        else if (a[i] === '--base' || a[i] === '-B') o.base = a[++i]; else if (a[i] === '--head' || a[i] === '-H') o.head = a[++i];
        else if (a[i] === '--merge' || a[i] === '-m') o.how = 'merge'; else if (a[i] === '--squash' || a[i] === '-s') o.how = 'squash'; else if (a[i] === '--rebase' || a[i] === '-r') o.how = 'rebase';
        else if (a[i] === '--delete-branch' || a[i] === '-d') o.del = true;
        else if (/^#?\d+$/.test(a[i])) o.n = +a[i].replace('#', '');
        else return sim.fail('unknown flag: ' + a[i] + '\nThis practice terminal knows gh pr create with --title, --body, --base and --head, gh pr view, and gh pr merge with --merge, --squash, --rebase and --delete-branch');
      }
      h = h || hubOf(sim, url); h.prs = h.prs || [];
      if (a[1] === 'create') {
        o.head = o.head || (r.detached ? '' : r.head); o.base = o.base || 'main';
        if (o.head === o.base) return sim.fail('must be on a branch named differently than "' + o.base + '"');
        if (!h.branches[o.head]) return sim.fail('aborted: you must first push the current branch to a remote, or use the --head flag');
        if (o.title === null || o.body === null) return sim.fail('must provide `--title` and `--body` (or `--fill` or `fill-first` or `--fillverbose`) when not running interactively');
        pr = h.prs.filter(function (x) { return x.state === 'OPEN' && x.head === o.head && x.base === o.base; })[0];
        if (pr) return sim.fail('a pull request for branch "' + o.head + '" into branch "' + o.base + '" already exists:\nhttps://github.com/' + full + '/pull/' + pr.n);
        pr = { n: h.prs.length + 1, title: o.title, body: o.body, head: o.head, base: o.base, state: 'OPEN', author: 'you', reviews: {} };
        sums = prSums(h, pr);
        if (!sums.list.length) return sim.fail('pull request create failed: GraphQL: No commits between ' + o.base + ' and ' + o.head + ' (createPullRequest)');
        owners(treeAt(hubRepo(h), h.branches[o.base]), sums.files).forEach(function (w) { if (w !== 'you') pr.reviews[w] = h.approvers && h.approvers[w] ? 'Approved' : 'Requested'; });      // code owners are asked to review; a teammate who approves at once has
        h.prs.push(pr);
        return '\nCreating pull request for ' + o.head + ' into ' + o.base + ' in ' + full + '\n\nhttps://github.com/' + full + '/pull/' + pr.n;
      }
      pr = o.n !== null ? h.prs.filter(function (x) { return x.n === o.n; })[0] : h.prs.filter(function (x) { return x.head === r.head && x.state === 'OPEN'; })[0] || h.prs.filter(function (x) { return x.head === r.head; }).slice(-1)[0];
      if (!pr) return sim.fail(o.n !== null ? 'GraphQL: Could not resolve to a PullRequest with the number of ' + o.n + '. (repository.pullRequest)' : 'no pull requests found for branch "' + r.head + '"');
      sums = prSums(h, pr);
      if (a[1] === 'view') {
        var runs = (h.runs || []).filter(function (x) { return x.sha && x.sha === (pr.state === 'OPEN' ? h.branches[pr.head] : pr.tip); }), all = 0, bad = 0;
        runs.forEach(function (x) { if (x.bad) { all++; bad++; } else x.jobs.forEach(function (j) { all++; if (!j.ok) bad++; }); });
        out.push(pr.title + ' ' + full + '#' + pr.n, pr.state.charAt(0) + pr.state.slice(1).toLowerCase() + ' • ' + pr.author + ' wants to merge ' + plural(sums.list.length, 'commit') + ' into ' + pr.base + ' from ' + pr.head + ' • less than a minute ago',
          '+' + sums.add + ' -' + sums.del + ' • ' + (!all ? 'No checks' : bad === all ? '× All checks failing' : bad ? '× ' + bad + '/' + all + ' checks failing' : '✓ Checks passing'));
        if (keys(pr.reviews).length) out.push('Reviewers: ' + keys(pr.reviews).map(function (w) { return w + ' (' + pr.reviews[w] + ')'; }).join(', '));
        out.push('', '  ' + (pr.body || 'No description provided'), '', 'View this pull request on GitHub: https://github.com/' + full + '/pull/' + pr.n);
        return out.join('\n');
      }
      if (pr.state === 'MERGED') return sim.fail('! Pull request ' + full + '#' + pr.n + ' was already merged');
      if (!o.how) return sim.fail('--merge, --rebase, or --squash required when not running interactively');
      st = h.protect && h.protect[pr.base];
      if (st && (keys(pr.reviews).filter(function (w) { return pr.reviews[w] === 'Approved'; }).length < st.reviews || keys(pr.reviews).some(function (w) { return pr.reviews[w] === 'Changes requested'; })))
        return sim.fail('X Pull request ' + full + '#' + pr.n + ' is not mergeable: the base branch policy prohibits the merge.\nTo have the pull request merged after all the requirements have been met, add the `--auto` flag.\nTo use administrator privileges to immediately merge the pull request, add the `--admin` flag.');
      tmp = hubRepo(h); id = h.branches[pr.base]; rt = h.branches[pr.head];
      st = threeWay(treeAt(tmp, sums.mb), treeAt(tmp, id), treeAt(tmp, rt));
      if (st.clash.length) return sim.fail('X Pull request ' + full + '#' + pr.n + ' is not mergeable: the merge commit cannot be cleanly created.');
      if (o.how === 'merge') { id = addCommit(tmp, 'Merge pull request #' + pr.n + ' from ' + full.split('/')[0] + '/' + pr.head, st.merged, [id, rt]); h.commits[id].author = h.commits[id].author || whoOf(sim, r); }
      else if (o.how === 'squash') { id = addCommit(tmp, (sums.list.length === 1 ? sums.list[0].msg : pr.title) + ' (#' + pr.n + ')', st.merged, [id]); h.commits[id].author = h.commits[id].author || authorOf(sums.list[0]); }
      else for (i = 0; i < sums.list.length; i++) {     // rebase: each commit replayed onto the base, as new commits made by GitHub
        st = threeWay(treeAt(tmp, sums.list[i].parents[0]), treeAt(tmp, id), sums.list[i].tree);
        if (st.clash.length) return sim.fail('X Pull request ' + full + '#' + pr.n + ' is not mergeable: the merge commit cannot be cleanly created.');
        id = addCommit(tmp, sums.list[i].msg, st.merged, [id], 'github'); h.commits[id].author = h.commits[id].author || authorOf(sums.list[i]);
      }
      pr.sums = sums; pr.tip = rt; pr.state = 'MERGED'; pr.how = o.how; h.branches[pr.base] = id;
      runWorkflows(sim, h, h.commits[id].tree, pr.base, h.commits[id].msg, id);
      out.push('✓ ' + (o.how === 'merge' ? 'Merged' : o.how === 'squash' ? 'Squashed and merged' : 'Rebased and merged') + ' pull request ' + full + '#' + pr.n + ' (' + pr.title + ')');
      if (o.del) {                                       // --delete-branch: off GitHub, and off this computer, moving to the base branch first if you're on it
        if (pr.head in r.branches) {
          sw = r.head === pr.head && !r.detached;
          if (sw) { sim.git(['switch', pr.base]); sim.git(['pull', 'origin', pr.base]); }
          if (r.head !== pr.head) { delete r.branches[pr.head]; delete r.upstream[pr.head]; out.push('✓ Deleted local branch ' + pr.head + (sw ? ' and switched to branch ' + pr.base : '')); }
        }
        delete h.branches[pr.head]; out.push('✓ Deleted remote branch ' + pr.head);
      }
      return out.join('\n');
    }
    /* gh: GitHub's own command, for the runs of the project's workflows, and its pull requests */
    function gh(sim, a) {
      var f = sim.cur, r = f.repo, url = r && r.remotes.origin, h = url && sim.hub[url], runs, run, id;
      if (a[0] !== 'run' && !(a[0] === 'pr' && /^(create|view|merge)$/.test(a[1] || ''))) return sim.fail('This practice terminal knows gh run list and gh run view, and gh pr create, gh pr view and gh pr merge.');
      if (!r) return sim.fail('failed to run git: fatal: not a git repository (or any of the parent directories): .git');
      if (!url) return sim.fail('no git remotes found');
      if (a[0] === 'pr') return ghPr(sim, a, r, url, h);
      runs = (h && h.runs) || [];
      if (a[1] === 'list') {
        if (!runs.length) return 'no runs found';
        var rows = [['STATUS', 'TITLE', 'WORKFLOW', 'BRANCH', 'EVENT', 'ID']].concat(runs.map(function (x) { return [x.ok ? '✓' : 'X', x.title, x.workflow, x.branch, 'push', String(x.id)]; })), w = [0, 1, 2, 3, 4].map(function (k) { return Math.max.apply(null, rows.map(function (rw) { return rw[k].length; })) + 2; });
        return rows.map(function (rw) { return rw.map(function (c, k) { return k < 5 ? (c + new Array(w[k] + 1).join(' ')).slice(0, w[k]) : c; }).join(''); }).join('\n');
      }
      if (a[1] !== 'view') return sim.fail('This practice terminal knows gh run list and gh run view, and gh pr create, gh pr view and gh pr merge.');
      id = a.slice(2).filter(function (x) { return x.charAt(0) !== '-'; })[0];
      run = id ? runs.filter(function (x) { return String(x.id) === id; })[0] : runs[0];
      if (!run) return sim.fail(id ? 'could not find any workflow run with ID ' + id : 'no runs found');
      if (run.bad) return 'X ' + run.workflow + ' · ' + run.id + '\n\n' + run.bad;
      if (a.indexOf('--log-failed') >= 0) {
        var lines = [];
        run.jobs.forEach(function (j) { j.steps.forEach(function (st) { if (st.ok === false) { (st.log ? st.log.split('\n') : []).forEach(function (l) { lines.push(j.name + '\t' + st.name + '\t' + l); }); lines.push(j.name + '\t' + st.name + '\tProcess completed with exit code ' + (st.code || 1) + '.'); } }); });
        return lines.length ? lines.join('\n') : 'There are no failed steps in this run.';
      }
      // gh's own layout: the branch, the workflow and the run's number, how it was set off, the jobs, and where to look next. A real gh also gives
      // each job's time and ID, and lists the steps of a job that failed (or of every job, with --verbose); here every job's steps are listed.
      return (run.ok ? '✓ ' : 'X ') + run.branch + ' ' + run.workflow + ' · ' + run.id + '\nTriggered via push about 1 minute ago\n\nJOBS\n' +
        run.jobs.map(function (j) { return (j.ok ? '✓ ' : 'X ') + j.name + '\n' + j.steps.map(function (st) { return '  ' + (st.ok === true ? '✓ ' : st.ok === false ? 'X ' : '- ') + st.name + (st.ok === null ? ' (skipped)' : ''); }).join('\n'); }).join('\n') +
        (run.ok ? '' : '\n\nTo see what failed, try: gh run view ' + run.id + ' --log-failed') + '\n' + (run.ok ? '\n' : '') + 'View this run on GitHub: ' + String(url).replace(/\.git$/, '') + '/actions/runs/' + run.id;
    }
    Sim.prototype.exec = function (line) {
      var a = words(line), f = this.cur, cmd = a[0], i, r, text, to;
      if (!cmd) return '';
      if ((cmd === 'git' || cmd === 'gh') && (a.indexOf('>') > 0 || a.indexOf('>>') > 0)) {      // git log … > notes.txt: what it prints goes into a file
        i = a.indexOf('>') > 0 ? a.indexOf('>') : a.indexOf('>>'); to = a[i + 1];
        if (!to) return this.fail('syntax error: a file name is needed after ' + a[i]);
        text = this.exec(a.slice(0, i).map(function (x) { return /\s/.test(x) ? '"' + x + '"' : x; }).join(' '));
        if (this.err) return text;
        f.files[to] = (a[i] === '>>' ? (f.files[to] || '') : '') + (text ? text + '\n' : ''); return '';
      }
      if (cmd === 'git') return this.git(a.slice(1));
      if (cmd === 'gh') return gh(this, a.slice(1));
      if (cmd === 'echo') {
        i = a.indexOf('>') >= 0 ? a.indexOf('>') : a.indexOf('>>');
        text = a.slice(1, i >= 0 ? i : a.length).join(' ');
        if (i < 0) return text;
        to = a[i + 1]; if (!to) return this.fail('syntax error: a file name is needed after ' + a[i]);
        r = spot(this, to); r.o[r.k] = (a[i] === '>>' ? (r.o[r.k] || '') : '') + text + '\n'; return '';
      }
      if (cmd === 'touch') { a.slice(1).forEach(function (k) { if (!(k in f.files)) f.files[k] = ''; }); return a.length > 1 ? '' : this.fail('touch: missing file operand'); }
      if (cmd === 'mkdir') return a.length > 1 ? '' : this.fail('mkdir: missing operand');      // folders are kept as part of each file's name
      if (cmd === 'ls') {
        var under = (a.filter(function (x, k) { return k > 0 && x.charAt(0) !== '-'; })[0] || '').replace(/\/+$/, ''), seen = {};
        keys(f.files).forEach(function (k) { var rest2 = under ? (k.indexOf(under + '/') === 0 ? k.slice(under.length + 1) : null) : k; if (rest2 === null || rest2 === '') return; seen[rest2.indexOf('/') >= 0 ? rest2.split('/')[0] + '/' : rest2] = true; });
        if (!under) keys(f.sub).forEach(function (k) { seen[k + '/'] = true; });
        if (under && !keys(seen).length) return this.fail("ls: cannot access '" + under + "': No such file or directory");
        return keys(seen).join('  ');
      }
      if (cmd === 'cat') { r = spot(this, a[1]); if (!(r.k in r.o)) return this.fail('cat: ' + (a[1] || '') + ': No such file or directory'); return r.o[r.k].replace(/\n$/, ''); }
      if (cmd === 'rm') { for (i = 1; i < a.length; i++) { r = spot(this, a[i]); if (!(r.k in r.o)) return this.fail("rm: cannot remove '" + a[i] + "': No such file or directory"); delete r.o[r.k]; delete r.x[r.k]; } return a.length > 1 ? '' : this.fail('rm: missing operand'); }
      if (cmd === 'chmod') {                             // chmod +x: a script that may be run, such as a hook
        if (a.length < 3) return this.fail(a.length < 2 ? 'chmod: missing operand' : "chmod: missing operand after '" + a[1] + "'");
        for (i = 2; i < a.length; i++) { r = spot(this, a[i]); if (!(r.k in r.o)) return this.fail("chmod: cannot access '" + a[i] + "': No such file or directory"); if (/^([ugoa]*\+[rw]*x|[0-7]*[1357][0-7]{0,2})$/.test(a[1]) && !/^[0-7]*[0246][0246][0246]$/.test(a[1])) r.x[r.k] = true; else if (/-[rw]*x/.test(a[1]) || /^[0-7]+$/.test(a[1])) delete r.x[r.k]; }
        return '';
      }
      if (cmd === 'pwd') return '/home/you/' + (f === this.root ? f.name : this.root.name + '/' + f.name);
      if (cmd === 'cd') {
        if (!a[1] || a[1] === '..' || a[1] === '~') { this.cur = this.root; return ''; }
        r = this.root.sub[a[1].replace(/\/$/, '').replace(/^\.\.\//, f === this.root ? '\u0000' : '')]; if (!r) return this.fail('cd: no such file or directory: ' + a[1]);      // cd ../hotfix: a folder beside this one
        this.cur = r; return '';
      }
      if (cmd === 'clear') return '';
      return this.fail(cmd + ': command not found');
    };
    /* cat > path << 'EOF' … EOF writes a whole file, lines and indents as typed. Hands back the next line to read, or -1 when the line isn't one. */
    function heredoc(sim, lines, i, live) {
      var m = /^\$?\s*cat\s*>\s*(\S+)\s*<<\s*['"]?(\w+)['"]?\s*$/.exec(lines[i].trim()), body = [], j;
      if (!m) return -1;
      for (j = i + 1; j < lines.length && lines[j].trim() !== m[2]; j++) body.push(lines[j]);
      if (j >= lines.length && live) { sim.lastDoc = body.length ? body : null; sim.more = body.length + 1; return lines.length; }      // at a terminal, it is waiting for its next line
      if (j >= lines.length) { sim.fail('bash: the here-document is never closed: a line saying just ' + m[2] + ' is missing'); return lines.length; }
      var w = spot(sim, m[1]); w.o[w.k] = body.join('\n') + '\n';
      sim.lastDoc = body;
      return j + 1;
    }
    /* Setup lines run silently first. `!hub URL` … `!end` builds a repository on the pretend GitHub; `!teammate URL "message" file "text"` adds a commit to it;
       `!readonly URL` makes it somebody else's project, which can be fetched from and not pushed to;
       `!merged FROM-URL BRANCH TO-URL` is that project's owners accepting a pull request: TO's main moves on to FROM's branch;
       `!protect URL BRANCH [N]` protects a branch, so that changes reach it through a pull request with N approvals (1 if not said);
       `!approves URL NAME` is a teammate who approves a pull request the moment a review is asked of them. */
    Sim.prototype.prepare = function (setup) {
      var sim = this, lines = String(setup || '').split('\n'), i, line, m, sub, a, h, tip, tree;
      for (i = 0; i < lines.length; i++) {
        line = lines[i].trim(); if (!line || line.charAt(0) === '#') continue;
        if ((m = /^!hub\s+(\S+)/.exec(line))) {
          sub = new Sim(); sub.exec('git init');
          for (i++; i < lines.length && lines[i].trim() !== '!end'; i++) { a = heredoc(sub, lines, i); if (a >= 0) { i = a - 1; continue; } sub.exec(lines[i].trim()); }
          sim.hub[m[1]] = { commits: sub.root.repo.commits, branches: copy(sub.root.repo.branches), tags: copy(sub.root.repo.tags), tagMsg: copy(sub.root.repo.tagMsg || {}) };
        } else if ((m = /^!readonly\s+(\S+)/.exec(line))) { hubOf(sim, m[1]).locked = true;
        } else if ((m = /^!protect\s+(\S+)\s+(\S+)(?:\s+(\d+))?/.exec(line))) { h = hubOf(sim, m[1]); h.protect = h.protect || {}; h.protect[m[2]] = { reviews: m[3] === undefined ? 1 : +m[3] };      // a protected branch: pull requests only, each needing that many approvals
        } else if ((m = /^!approves\s+(\S+)\s+(\S+)/.exec(line))) { h = hubOf(sim, m[1]); h.approvers = h.approvers || {}; h.approvers[m[2]] = true;      // a teammate who approves as soon as a review is asked of them
        } else if ((m = /^!merged\s+(\S+)\s+(\S+)\s+(\S+)/.exec(line))) {
          h = hubOf(sim, m[1]); a = hubOf(sim, m[3]); tip = h.branches[m[2]];
          if (tip) { carry(h.commits, a.commits, tip); a.branches.main = tip; }
        } else if (/^!teammate\s/.test(line)) {
          a = words(line); h = hubOf(sim, a[1]); tip = h.branches.main; tree = copy(tip ? h.commits[tip].tree : {}); tree[a[3]] = a[4] + '\n';
          h.branches.main = addCommit({ commits: h.commits, seq: Object.keys(h.commits).length }, a[2], tree, tip ? [tip] : []);
        } else { a = heredoc(sim, lines, i); if (a >= 0) { i = a - 1; continue; } sim.exec(line); }
      }
      sim.err = null;
    };
    /* opts.live: the lines are a terminal session so far, not a finished script (the app's terminal runs the whole session again at each Enter).
       Then the screen ends with the prompt the next line will be typed at; a here-document that isn't finished yet waits, with `more` the
       number of its lines so far; a comment that was typed is shown; and `err` is the last command's alone. */
    function run(code, opts) {
      var live = !!(opts && opts.live), sim = new Sim(), screen = [], outs = [], lines = String(code || '').split('\n'), i, line, out, nx;
      sim.prepare(opts && opts.setup);
      for (i = 0; i < lines.length; i++) {
        line = lines[i].trim(); if (!line) continue;
        if (live) sim.err = null;
        if (line.charAt(0) === '#') { if (live) screen.push('$ ' + line); continue; }
        if ((nx = heredoc(sim, lines, i, live)) >= 0) { screen.push('$ ' + line.replace(/^\$\s*/, '') + (sim.lastDoc ? '\n' + sim.lastDoc.map(function (l) { return '> ' + l; }).join('\n') : '')); outs.push(''); sim.lastDoc = null; i = nx - 1; continue; }
        out = sim.exec(line.replace(/^\$\s*/, ''));
        outs.push(out || '');
        screen.push('$ ' + line.replace(/^\$\s*/, '') + (out ? '\n' + out : ''));
      }
      if (live) screen.push(sim.more ? '> ' : '$ ');
      return { screen: screen.join('\n'), err: sim.err, sim: sim, outs: outs, more: sim.more || 0 };
    }
    /* A description of where things have ended up, for comparing an answer with the model answer. */
    /* A workflow is judged on what it says, not how it's laid out: quotes, indents and spacing inside a run: line don't matter. */
    var wfText = function (k, text) {
      if (/(^|\/)CODEOWNERS$/.test(k)) return String(text).split('\n').map(function (l) { return l.replace(/#.*$/, '').trim().replace(/\s+/g, ' '); }).filter(Boolean).join('\n');      // CODEOWNERS: what each line says, not how it's spaced
      if (/^(\.githooks|\.?hooks)\/[^\/]+$/.test(k)) return '\u0005hook';      // a hook shared in the project: judged by what it does (a task's verify), not how it's written
      if (!/^\.github\/workflows\/[^\/]+\.ya?ml$/.test(k)) return text;
      try {
        var w = yaml(text), on = w.on, jobs = {};
        Object.keys(w.jobs || {}).forEach(function (j) { var jb = w.jobs[j] || {}; jobs[j] = { on: jb['runs-on'] || '', steps: (Array.isArray(jb.steps) ? jb.steps : []).map(function (st) { st = st || {}; return [st.name || '', st.uses || '', String(st.run === undefined ? '' : st.run).split('\n').map(function (l) { return l.trim().replace(/\s+/g, ' ').replace(/"/g, "'"); }).filter(Boolean).join('\n')]; }) }; });
        return '\u0004workflow ' + JSON.stringify({ name: w.name || '', on: typeof on === 'string' ? [on] : Array.isArray(on) ? on.slice().sort() : on || null, jobs: jobs });
      } catch (e) { return text; }
    };
    var wfTree = function (t) { var o = {}; Object.keys(t).forEach(function (k) { o[k] = wfText(k, t[k]); }); return o; };
    var tidyMsg = function (m) { return String(m).toLowerCase().replace(/\s+/g, ' ').replace(/[.!]+$/, '').trim(); };
    function shape(sim) {
      var f = sim.cur, r = f.repo, memo = {}, s = { where: f.name, repo: !!r, files: {}, staged: {}, head: '', branches: {}, chains: {}, remote: '', pushed: {}, merging: false };
      keys(f.files).forEach(function (k) { s.files[k] = wfText(k, f.files[k]).replace(/\s+$/, ''); });
      if (!r) return s;
      var canon = function (id) { if (!id) return ''; if (memo[id]) return memo[id]; var c = r.commits[id] || { msg: '?', tree: {}, parents: [] }; return (memo[id] = hash(tidyMsg(c.msg) + '\u0003' + treeText(wfTree(c.tree)).replace(/\s+\u0002/g, '\u0002').replace(/\s+$/, '') + '\u0003' + c.parents.map(canon).sort().join(','))); };
      var chain = function (id) { var out = [], c; while (id && (c = r.commits[id])) { out.unshift(c.msg); id = c.parents[0]; } return out; };
      s.head = r.head; s.merging = !!r.merging; s.tags = {}; s.stash = (r.stash || []).length; s.away = r.bisect ? 'bisect' : r.detached ? 'old' : '';
      keys(r.tags || {}).forEach(function (t) { s.tags[t] = canon(r.tags[t]); });
      s.tagMsgs = {}; keys(r.tagMsg || {}).forEach(function (t) { if (t in r.tags) s.tagMsgs[t] = tidyMsg(r.tagMsg[t].msg); });
      s.config = {}; [sim.config, r.config || {}].forEach(function (o) { keys(o).forEach(function (k) { s.config[k] = o[k]; }); });
      s.authors = {}; keys(r.branches).forEach(function (b) { var out = [], id = r.branches[b], c; while (id && (c = r.commits[id])) { out.unshift(authorOf(c)); id = c.parents[0]; } s.authors[b] = out; });
      keys(r.branches).forEach(function (b) { s.branches[b] = canon(r.branches[b]); s.chains[b] = chain(r.branches[b]); });
      s.sigs = {}; keys(r.branches).forEach(function (b) { var out = '', id = r.branches[b], c; while (id && (c = r.commits[id])) { out = (c.sig ? 'S' : '-') + out; id = c.parents[0]; } s.sigs[b] = out; });      // which commits are signed
      s.trees = (mainOf(r).trees || []).map(function (t) { return t.folder.name + ':' + (t.folder.repo.detached ? 'detached' : t.folder.repo.head); }).sort();
      s.hooks = keys((r.gitdir || { files: {} }).files).filter(function (k) { return /^hooks\//.test(k); }).map(function (k) { return k.slice(6) + (r.gitdir.exec[k] ? ' x' : ''); });
      s.execs = keys(f.exec || {}).filter(function (k) { return f.exec[k] && k in f.files; });
      s.stashMsgs = (r.stash || []).map(function (x) { return x.msg !== null && x.msg !== undefined ? String(x.msg) : ''; });
      changes(treeAt(r, tipOf(r)), r.index).forEach(function (c) { s.staged[c[1]] = c[0]; });
      s.remote = r.remotes.origin || ''; s.others = {};
      keys(r.remotes).forEach(function (n) { if (n !== 'origin') s.others[n] = r.remotes[n]; });
      if (s.remote && sim.hub[s.remote]) { var h = sim.hub[s.remote]; keys(h.branches).forEach(function (b) { var rr = { commits: h.commits }; memo = {}; r = rr; s.pushed[b] = canon(h.branches[b]); }); s.ptags = {}; keys(h.tags || {}).forEach(function (t) { memo = {}; r = { commits: h.commits }; s.ptags[t] = canon(h.tags[t]); }); s.lastRun = h.runs && h.runs.length ? (h.runs[0].ok ? 'passed' : 'failed') : ''; s.prs = (h.prs || []).map(function (x) { return { n: x.n, title: x.title, head: x.head, base: x.base, state: x.state, how: x.how || '' }; }); r = f.repo; }
      return s;
    }
    function differ(got, want) {                         // the first way an answer falls short, in plain words
      var k, b, i;
      if (got.where !== want.where) return want.where === 'project' ? 'You should finish back in the project folder. Use `cd ..`.' : 'You should finish inside the ' + want.where + ' folder. Use `cd ' + (got.where !== 'project' ? '../' : '') + want.where + '`.';
      if (want.repo && !got.repo) return 'This folder isn’t a repository yet. Start with `git init`.';
      if ((got.away || '') !== (want.away || '')) return got.away === 'bisect' ? 'The search isn’t finished. End it with `git bisect reset`, which puts you back on your branch.' : got.away ? 'You’re still looking at an old commit. Go back to your branch with `git switch -`.' : 'You should finish while still looking at the old commit.';
      for (i = 0; i < (want.prs || []).length; i++) {
        k = (got.prs || []).filter(function (x) { return x.n === want.prs[i].n; })[0];
        if (!k) return 'There should be a pull request from ' + want.prs[i].head + ' into ' + want.prs[i].base + '. Push the branch, then open one with `gh pr create`.';
        if (k.head !== want.prs[i].head || k.base !== want.prs[i].base) return 'Pull request #' + k.n + ' should be from ' + want.prs[i].head + ' into ' + want.prs[i].base + '.';
        if (tidyMsg(k.title) !== tidyMsg(want.prs[i].title)) return 'Pull request #' + k.n + ' has the title “' + k.title + '”, and it should be “' + want.prs[i].title + '”.';
        if (k.state !== want.prs[i].state) return want.prs[i].state === 'MERGED' ? 'Pull request #' + k.n + ' hasn’t been merged yet. Merge it with `gh pr merge`.' : 'Pull request #' + k.n + ' should still be open.';
        if (k.how !== want.prs[i].how) return 'Pull request #' + k.n + ' should be merged with `--' + want.prs[i].how + '`, and it was merged with `--' + k.how + '`.';
      }
      if ((got.prs || []).length > (want.prs || []).length) return 'There’s a pull request too many: only ' + plural((want.prs || []).length, 'pull request') + ' should have been opened.';
      for (b in want.chains) if (!(b in got.chains)) return 'There should be a branch called ' + b + '.';
      for (b in want.chains) {
        var w = want.chains[b], g = got.chains[b];
        for (i = 0; i < Math.min(w.length, g.length); i++) if (tidyMsg(g[i]) !== tidyMsg(w[i]) && w[i + 1] && tidyMsg(g[i]) === tidyMsg(w[i + 1])) return 'On ' + b + ', the commit “' + w[i] + '” should come before “' + g[i] + '”, and it isn’t there.';
        for (i = 0; i < Math.min(w.length, g.length); i++) if (tidyMsg(g[i]) !== tidyMsg(w[i])) return 'Commit ' + (i + 1) + ' on ' + b + ' has the message “' + g[i] + '”, and it should be “' + w[i] + '”.';
        if (g.length !== w.length) return w.length > g.length ? (g.length ? 'The branch ' + b + ' should have ' + plural(w.length, 'commit') + ', and it has ' + g.length + '.' : 'Nothing has been committed on ' + b + ' yet.') + ' The next one needed has the message “' + w[g.length] + '”.' : 'The branch ' + b + ' has more commits than it should: ' + g.length + ', where ' + w.length + ' were asked for.';
        if (got.branches[b] !== want.branches[b] && keys(want.files).some(function (k) { return /^\u0004workflow/.test(want.files[k]) && got.files[k] !== want.files[k]; })) return 'The workflow ' + keys(want.files).filter(function (k) { return /^\u0004workflow/.test(want.files[k]) && got.files[k] !== want.files[k]; })[0] + ' doesn’t say quite what was asked for yet. Check its name, when it runs, the job, and each step’s name and command.';
        if (got.branches[b] !== want.branches[b]) return 'The commits on ' + b + ' have the right messages, but not the right files in them. Check what each file contained, and what was staged, before each commit.';
      }
      for (b in got.chains) if (!(b in want.chains)) return 'The branch ' + b + ' shouldn’t be there at the end. Delete it with `git branch -d ' + b + '`, or with `-D` if Git says it isn’t merged.';
      for (b in (want.sigs || {})) { k = (got.sigs || {})[b] || ''; for (i = 0; i < want.sigs[b].length; i++) if (k.charAt(i) !== want.sigs[b].charAt(i)) return 'Commit ' + (i + 1) + ' on ' + b + (want.sigs[b].charAt(i) === 'S' ? ' should be signed. Set up signing with your SSH key, and commit with `-S`.' : ' shouldn’t be signed.'); }
      k = (want.trees || []).join(','); if (k !== (got.trees || []).join(',')) return (want.trees || []).filter(function (t) { return (got.trees || []).indexOf(t) < 0; }).map(function (t) { return 'There should be a worktree at ../' + t.split(':')[0] + ', with ' + t.split(':')[1] + ' checked out in it. Make it with `git worktree add`.'; })[0] || 'The worktree at ../' + (got.trees || []).filter(function (t) { return (want.trees || []).indexOf(t) < 0; })[0].split(':')[0] + ' shouldn’t be there at the end. Take it away with `git worktree remove`.';
      for (k in (want.tags || {})) { if (!(k in (got.tags || {}))) return 'There should be a tag called ' + k + '. Add it with `git tag ' + k + '`' + (want.tags[k] === want.branches[want.head] ? '' : ' and the commit it belongs on') + '.'; if (got.tags[k] !== want.tags[k]) return 'The tag ' + k + ' is on the wrong commit.'; }
      for (k in (got.tags || {})) if (!(k in (want.tags || {}))) return 'There’s a tag called ' + k + ' that shouldn’t be there. Remove it with `git tag -d ' + k + '`.';
      for (k in (want.tagMsgs || {})) { if (!(got.tagMsgs || {})[k]) return 'The tag ' + k + ' should be an annotated one, with a message: `git tag -a ' + k + ' -m "…"`.'; if (got.tagMsgs[k] !== want.tagMsgs[k]) return 'The tag ' + k + ' has a different message from the one asked for.'; }
      for (k in (want.config || {})) { if (!(k in (got.config || {}))) return 'The setting ' + k + ' isn’t set yet. Use `git config ' + k + ' …`.'; if (got.config[k] !== want.config[k]) return 'The setting ' + k + ' is “' + got.config[k] + '”, and it should be “' + want.config[k] + '”.'; }
      for (b in (want.authors || {})) { if (!got.authors || !got.authors[b]) continue; for (i = 0; i < Math.min(want.authors[b].length, got.authors[b].length); i++) if (got.authors[b][i] !== want.authors[b][i]) return 'Commit ' + (i + 1) + ' on ' + b + ' was made by ' + got.authors[b][i] + ', and should be by ' + want.authors[b][i] + '. Set your name and email before committing.'; }
      if (want.lastRun && got.lastRun !== want.lastRun) return want.lastRun === 'passed' ? (got.lastRun ? 'The latest run of the checks on GitHub failed. Read why with `gh run view`, fix it, and push again.' : 'No checks have run on GitHub yet. They run when you push.') : 'The latest run of the checks should have failed.';
      for (k in (want.ptags || {})) if (!(got.ptags || {})[k]) return 'The tag ' + k + ' hasn’t been pushed to GitHub yet. Tags travel separately: `git push origin ' + k + '`.';
      if ((got.stash || 0) !== (want.stash || 0)) return want.stash ? 'Your unfinished changes should be put away with `git stash`.' : 'There’s still work put away in the stash. Bring it back with `git stash pop`.';
      for (i = 0; i < (want.stashMsgs || []).length; i++) { k = (got.stashMsgs || [])[i] || ''; if (tidyMsg(want.stashMsgs[i]) !== tidyMsg(k)) return !want.stashMsgs[i] || k ? 'The stash left at stash@{' + i + '} should be ' + (want.stashMsgs[i] ? '“' + want.stashMsgs[i] + '”' : 'one without a name') + ', and it’s ' + (k ? '“' + k + '”' : 'one without a name') + '. Check which stash you brought back, by its number.' : 'stash@{' + i + '} should be saved with the message “' + want.stashMsgs[i] + '”: `git stash push -m "…"`.'; }
      if (got.head !== want.head) return 'You’ve finished on the branch ' + got.head + ', and should finish on ' + want.head + '. Use `git switch ' + want.head + '`.';
      if (want.merging !== got.merging) return want.merging ? 'The merge should be left unfinished here.' : 'The merge isn’t finished. Once the conflict is fixed and staged, run `git commit`.';
      for (k in want.staged) if (got.staged[k] !== want.staged[k]) return k + ' should be staged, ready to commit. Use `git add ' + k + '`.';
      for (k in got.staged) if (!(k in want.staged)) return k + ' is staged, and it shouldn’t be at the end.';
      for (i = 0; i < (want.hooks || []).length; i++) if ((got.hooks || []).indexOf(want.hooks[i]) < 0) return (got.hooks || []).indexOf(want.hooks[i].replace(/ x$/, '')) >= 0 ? 'The hook .git/hooks/' + want.hooks[i].replace(/ x$/, '') + ' isn’t executable yet, so Git skips it. Use `chmod +x`.' : 'There should be a hook at .git/hooks/' + want.hooks[i].replace(/ x$/, '') + '.';
      for (i = 0; i < (want.execs || []).length; i++) if ((got.execs || []).indexOf(want.execs[i]) < 0) return want.execs[i] + ' should be executable, so that Git can run it. Use `chmod +x ' + want.execs[i] + '`.';
      for (k in want.files) { if (!(k in got.files)) return 'The file ' + k + ' is missing.'; if (got.files[k] !== want.files[k] && /^\u0004workflow/.test(want.files[k])) return 'The workflow ' + k + ' doesn’t say quite what was asked for yet. Check its name, when it runs, the job, and each step’s name and command.'; if (got.files[k] !== want.files[k]) return 'The file ' + k + ' doesn’t have the right contents. It should say: ' + (want.files[k].split('\n').join(' / ') || 'nothing'); }
      for (k in got.files) if (!(k in want.files)) return 'There’s a file called ' + k + ' that shouldn’t be there.';
      if (want.remote !== got.remote) return want.remote ? (got.remote ? 'The remote called origin has the wrong address. It should be ' + want.remote + '.' : 'No remote is set up. Add it with `git remote add origin ' + want.remote + '`.') : 'There shouldn’t be a remote here.';
      for (k in (want.others || {})) { if (!(got.others || {})[k]) return 'There should be a remote called ' + k + '. Add it with `git remote add ' + k + ' ' + want.others[k] + '`.'; if (got.others[k] !== want.others[k]) return 'The remote called ' + k + ' has the wrong address. It should be ' + want.others[k] + '.'; }
      for (b in want.pushed) { if (!(b in got.pushed)) return 'The branch ' + b + ' hasn’t been pushed to GitHub yet.'; if (got.pushed[b] !== want.pushed[b]) return 'GitHub doesn’t have your latest commits on ' + b + ' yet. Push them.'; }
      for (b in got.pushed) if (!(b in want.pushed)) return 'The branch ' + b + ' is on GitHub, and it shouldn’t be at the end. Take it off with `git push origin --delete ' + b + '`.';
      return '';
    }
    function check(s, code) {
      var i, src = String(code || '');
      for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
      for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
      var wantRun = run(s.sol, { setup: s.setup }), want = shape(wantRun.sim), mine = run(src, { setup: s.setup }), msg = differ(shape(mine.sim), want), last;
      if (msg) return { ok: false, kind: 'dom', msg: msg };
      for (i = 0; i < (s.verify || []).length; i++) {     // a task about how something behaves (a hook): try both answers on the same situation, and compare what the last command shows
        var vw = run(s.sol + '\n' + s.verify[i][0], { setup: s.setup }), vm = run(src + '\n' + s.verify[i][0], { setup: s.setup });
        if (tidyOut(vw.outs[vw.outs.length - 1]) !== tidyOut(vm.outs[vm.outs.length - 1])) return { ok: false, kind: 'dom', msg: s.verify[i][1] };
      }
      if (s.show) {                                      // a task about what a command shows: one of yours must show what the model answer's last command does
        last = tidyOut(wantRun.outs[wantRun.outs.length - 1]);
        if (!mine.outs.some(function (o) { return tidyOut(o) === last; })) return { ok: false, kind: 'dom', msg: 'Your commands ran, but none of them showed what was asked for. Compare yours with what it should show.' };
      }
      return { ok: true };
    }
    var tidyOut = function (t) { return String(t || '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/^\n+|\n+$/g, ''); };
    function goal(s) { if (!s.show || !s.sol) return ''; var w = run(s.sol, { setup: s.setup }); return tidyOut(w.outs[w.outs.length - 1]); }
    var TIPS = [
      [/stopped by the (pre-commit|commit-msg) hook/, 'A hook stopped the commit: it finished with an error. Read what it printed, put right what it found, and commit again.'],
      [/GH006: Protected branch/, 'This branch is protected on GitHub: changes reach it through a pull request. Push a branch of your own, and open one with `gh pr create`.'],
      [/is already used by worktree/, 'That branch is checked out in another worktree, and a branch can only be open in one place at a time. Work on it there, or make a new branch.'],
      [/failed to write commit object/, 'Git couldn’t sign the commit. Check `gpg.format` (ssh) and `user.signingkey` (the path to your public key).'],
      [/is not mergeable: the base branch policy/, 'The branch’s rules aren’t met yet: the pull request needs an approving review before it can be merged.'],
      [/not a git repository/, 'This folder isn’t a repository yet. Run `git init` first.'],
      [/nothing added to commit|nothing to commit|no changes added/, 'Nothing is staged, so there’s nothing to save. Stage your changes with `git add` first.'],
      [/pathspec .* did not match/, 'Git can’t find a file or branch with that name. Check the spelling with `ls` or `git branch`.'],
      [/no message given/, 'A commit needs a message. Add one with `-m "your message"`.'],
      [/is not a git command/, 'Git doesn’t know that command. Check its spelling.'],
      [/command not found/, 'This terminal doesn’t know that command. Most of what you need here starts with `git`.'],
      [/Permission to .* denied/, 'That project isn’t yours, so GitHub won’t let you push to it. Push to your fork, which is `origin`, and offer the change from there.'],
      [/non-fast-forward/, 'GitHub’s copy of this branch has a commit that yours has left behind. If the branch is yours alone and you rewrote it on purpose, push with `--force-with-lease`.'],
      [/no upstream branch/, 'The first push of a branch has to say where it’s going: `git push -u origin` and then the branch name.'],
      [/does not appear to be a git repository|No configured push destination/, 'No remote is set up yet. Add one with `git remote add origin` and the address.'],
      [/would be overwritten/, 'You have changes that aren’t committed. Commit them before switching or merging.'],
      [/invalid reference|not something we can merge|not found\.$/, 'There’s no branch with that name. List them with `git branch`.'],
      [/already exists/, 'Something with that name already exists.'],
      [/unmerged files/, 'A conflict is still unresolved. Fix the file, then stage it with `git add`.'],
      [/rejected|failed to push/, 'GitHub has commits that you don’t have yet. Run `git pull` first, and then push again.'],
      [/not fully merged/, 'That branch has work that hasn’t been merged, so Git won’t delete it without being forced.'],
      [/Cannot delete branch/, 'You can’t delete the branch you’re on. Switch to another one first.'],
      [/repository .* not found/, 'There’s no repository at that address. Check the spelling.'],
      [/does not have any commits yet|not a valid object name/, 'Nothing has been committed yet. Make a first commit, and then try again.'],
      [/No such file|no such file/, 'There’s no file or folder with that name here. Check with `ls`.'],
      [/src refspec/, 'That branch has no commits to push yet.']
    ];
    function friendly(err) {
      var m = String(err), i, lines = m.split('\n'), d = lines.filter(function (l) { return /^(fatal|error|merge)\b|rejected|not a git command|command not found/.test(l); })[0] || lines[0];
      for (i = 0; i < TIPS.length; i++) if (TIPS[i][0].test(m)) return { name: 'Git stopped', line: null, detail: d.trim(), tip: TIPS[i][1] };
      return { name: 'Git stopped', line: null, detail: d.trim(), tip: 'Read the message above. Git usually says what it expected.' };
    }
    return { run: run, check: check, shape: shape, differ: differ, friendly: friendly, goal: goal };
  })();

