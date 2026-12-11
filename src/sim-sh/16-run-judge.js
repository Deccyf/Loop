  /* ── running a script of commands, the way the app shows it ── */
  function prepare(sim, setup) {
    sim.setupMode = true; sim.su = true;
    chunks(lines(setup || '')).forEach(function (c) { var l = c.join('\n'); sim.exec(l); if (sim.err) throw new Error('lesson set-up failed: ' + l + ' -> ' + sim.err); });
    // files made while setting the scene inside the home folder belong to the learner
    (function own(n, p) { keys(n.kids).forEach(function (k) { var c = n.kids[k], q = p + '/' + k; if ((q + '/').indexOf(HOME + '/') === 0 && c.mt === NOW && c.own === 'root' && !c.keep) { c.own = USER; c.grp = USER; } if (c.t === 'd') own(c, q); }); })(sim.root, '');
    (function old(n) { keys(n.kids).forEach(function (k) { var c = n.kids[k]; c.mt = OLD; if (c.t === 'd') old(c); }); })(sim.root);
    sim.setupMode = false; sim.su = false; sim.err = null; sim.status = 0; sim.hist = []; sim.cwd = sim.node(sim.cwd) ? sim.cwd : HOME; sim.env.PWD = sim.cwd; delete sim.env.OLDPWD;
  }
  /* opts.live: the lines are a terminal session so far, not a finished script (the app's terminal runs the whole session again at each
     Enter). Then the screen ends with the prompt the next line will be typed at; a loop or a here-document that isn't finished yet is
     shown and not run, with `more` the number of its lines so far; a comment that was typed is shown; and `err` is the last command's alone. */
  function run(code, opts) {
    var live = !!(opts && opts.live), sim = new Sim(opts && opts.world), screen = [], runs = [], all = String(code || '').split('\n').slice(0, live ? 600 : 200).map(function (l) { return l.replace(/^\s*\$\s+/, ''); }), list, open = null, res;
    var show = function (c) { return tilde(sim.cwd) + '$ ' + c.map(function (l, k) { return k ? '> ' + l : l.trim(); }).join('\n'); };      // a loop or an if is shown the way a terminal shows it, with > on its later lines
    prepare(sim, opts && opts.setup);
    list = chunks(all, live);
    if (live && list.open) open = list.pop();
    list.forEach(function (c) {
      var text = c.join('\n'), shown = show(c), out;
      if (live) sim.err = null;
      if (c.note) { screen.push(shown); return; }
      sim.flow = null;
      out = sim.exec(text);
      if (sim.cleared) { screen = []; sim.cleared = false; return; }
      screen.push(shown + (out ? '\n' + out : '')); runs.push({ cmd: text, out: out });
    });
    res = { screen: screen.join('\n'), err: sim.err, sim: sim, runs: runs };
    if (live) { if (open) { screen.push(show(open)); res.err = null; } screen.push(open ? '> ' : tilde(sim.cwd) + '$ '); res.screen = screen.join('\n'); res.more = open ? open.length : 0; }
    return res;
  }

  /* ── judging an answer: where things end up, or what was shown ── */
  var LINK = '\u0002link:';
  /* The firewall as judged: its rules as a set, and what they decide for each port and caller they name, so that rules added in another
     order pass when they come to the same thing, and fail when the order changes what gets in */
  function fwShape(sim) {
    var rules = sim.fw.rules, ports = [22, 80, 443], froms = ['192.168.1.51', '198.18.0.9'];
    rules.forEach(function (r) { if (typeof r.port === 'number' && ports.indexOf(r.port) < 0) ports.push(r.port); if (r.from && froms.indexOf(r.from.split('/')[0]) < 0) froms.push(r.from.split('/')[0]); });
    ports.sort(function (a, b) { return a - b; }); froms.sort();
    return (sim.fw.on ? 'on ' : 'off ') + rules.map(function (r) { return r.port + (r.proto ? '/' + r.proto : '') + r.act + (r.from || ''); }).sort().join(',') + ' ' + ports.map(function (p) { return froms.map(function (f) { return sim.fwVerdict(p, f) ? 1 : 0; }).join(''); }).join('.');
  }
  function shape(sim) {
    var s = { files: {}, dirs: {}, procs: {}, pkgs: keys(sim.pkgs).join(' '), svc: {}, fw: fwShape(sim), wifi: sim.net.wifi, routes: sim.net.routes.map(function (r) { return r.dst + ' via ' + r.via; }).sort().join(', '), env: {}, up: sim.upgradable.join(' '), cwd: sim.cwd, remote: '' };
    // every file and folder, except the system's own programs (/usr/local is where people put programs of their own)
    var ext = [];                                        // groups and access lists, where they matter: set-group-ID folders, what's in them, and anything with an access list
    (function walk(n, p) { keys(n.kids).forEach(function (k) { var c = n.kids[k], q = p + '/' + k; if ((p === '/usr' && k !== 'local') || q === '/dev' || q === HOME + '/.gnupg') return; if (c.acl || (c.mode & 1024) || (n.mode & 1024)) ext.push(q + ' ' + c.grp + (c.acl ? ' ' + JSON.stringify(c.acl) : '')); if (c.t === 'd') { s.dirs[q] = c.mode; walk(c, q); } else s.files[q] = [c.t === 'l' ? LINK + c.to : c.data.replace(/\s+$/, ''), c.mode, c.own]; }); })(sim.root, '');
    s.ext = ext.join('\n');
    sim.procs.forEach(function (p) { s.procs[p.pid] = p.cmd; });
    s.gpg = keys(sim.gpgRing || {}).sort().join(' ');                    // the keys in gpg's keyring
    s.wg = keys(sim.wg || {}).sort().map(function (n) { return n + ':' + sim.wg[n].peers.map(function (p) { return sim.wgPeer(n, p) ? 'on' : 'off'; }).join(','); }).join(' ');
    s.nginx = sim.svc.nginx && sim.svc.nginx.cfg && sim.node('/etc/nginx') && !sim.nginxRead().err && JSON.stringify(sim.svc.nginx.cfg) !== JSON.stringify(sim.nginxRead().cfg) ? 'stale' : 'current';
    s.sshd = sim.svc.ssh && (sim.svc.ssh.loaded === undefined ? SSHD : sim.svc.ssh.loaded) !== sshdText(sim) ? 'stale' : 'current';
    s.remote = keys(sim.net.hosts).filter(function (k) { return sim.net.hosts[k].ssh; }).map(function (k) { var h = sim.net.hosts[k]; return k + ' keys:' + keys(h.keys || {}).join(',') + ' ' + keys(h.files).map(function (p) { return p + '=' + h.files[p]; }).join('|'); }).join(';');
    keys(sim.svc).forEach(function (k) { s.svc[k] = (sim.svc[k].active ? 'running' : 'stopped') + ' ' + (sim.svc[k].enabled ? 'enabled' : 'disabled'); });
    keys(sim.exported).forEach(function (k) { if (k !== 'PWD' && k !== 'OLDPWD') s.env[k] = sim.env[k]; });
    return s;
  }
  var brief = function (t) { var l = t.split('\n'), s = l.slice(0, 3).join(' / '); return (s.length > 90 ? s.slice(0, 90) + '…' : s) + (l.length > 3 ? ' …' : ''); };
  function differ(got, want, where) {                    // the first way an answer falls short, in plain words
    var k, g, w;
    if (got.gpg !== want.gpg) return want.gpg.length > got.gpg.length ? 'The key isn’t in your keyring yet. Add it with `gpg --import`.' : 'There’s a key in your keyring that shouldn’t be there. List them with `gpg --list-keys`.';
    for (k in want.dirs) if (!has(got.dirs, k)) return has(got.files, k) ? '`' + tilde(k) + '` should be a folder, and it’s a file.' : 'The folder `' + tilde(k) + '` is missing.';
    for (k in want.files) {
      if (!has(got.files, k)) return has(got.dirs, k) ? '`' + tilde(k) + '` should be a file, and it’s a folder.' : 'The file `' + tilde(k) + '` is missing.';
      g = got.files[k]; w = want.files[k];
      if (w[0].indexOf(LINK) === 0 && g[0] !== w[0]) return g[0].indexOf(LINK) === 0 ? 'The link `' + tilde(k) + '` should point at `' + w[0].slice(LINK.length) + '`, and it points at `' + g[0].slice(LINK.length) + '`.' : '`' + tilde(k) + '` should be a symbolic link to `' + w[0].slice(LINK.length) + '`, made with `ln -s`.';
      if (g[0].indexOf(LINK) === 0 && g[0] !== w[0]) return '`' + tilde(k) + '` should be an ordinary file, and it’s a link.';
      if (g[0] !== w[0] && w[0].indexOf(TAR) === 0) return 'The archive `' + tilde(k) + '` doesn’t hold the right files, or isn’t compressed. List what’s in it with `tar -tzf`.';
      if (g[0] !== w[0]) return w[0] === '' ? 'The file `' + tilde(k) + '` should be empty.' : 'The file `' + tilde(k) + '` doesn’t have the right contents. It should say: ' + brief(w[0]);
    }
    for (k in got.dirs) if (!has(want.dirs, k)) return 'There’s a folder called `' + tilde(k) + '` that shouldn’t be there at the end.';
    for (k in got.files) if (!has(want.files, k)) return 'There’s a file called `' + tilde(k) + '` that shouldn’t be there at the end.';
    for (k in want.files) if (got.files[k][1] !== want.files[k][1]) return 'The permissions on `' + tilde(k) + '` should be `' + rwx(want.files[k][1]) + '`, and they’re `' + rwx(got.files[k][1]) + '`.';
    for (k in want.dirs) if (got.dirs[k] !== want.dirs[k]) return 'The permissions on the folder `' + tilde(k) + '` should be `' + rwx(want.dirs[k]) + '`, and they’re `' + rwx(got.dirs[k]) + '`.';
    for (k in want.files) if (got.files[k][2] !== want.files[k][2]) return 'The file `' + tilde(k) + '` should belong to ' + want.files[k][2] + ', and it belongs to ' + got.files[k][2] + '.';
    if (got.ext !== want.ext) {
      w = want.ext.split('\n'); g = got.ext.split('\n');
      for (k = 0; k < Math.max(w.length, g.length); k++) {
        var wp = (w[k] || '').split(' '), gp = (g[k] || '').split(' ');
        if (wp[0] !== gp[0]) { var at = wp[0] && got.ext.indexOf(wp[0] + ' ') < 0 ? wp[0] : gp[0] || wp[0]; return want.ext.indexOf(at + ' ') >= 0 && JSON.stringify(wp.slice(2)) !== '[]' ? 'There should be an access list on `' + tilde(at) + '`. Look with `getfacl ' + tilde(at) + '`.' : 'The group or access list on `' + tilde(at) + '` isn’t as asked. Look with `ls -ld ' + tilde(at) + '` and `getfacl ' + tilde(at) + '`.'; }
        if (wp[1] !== gp[1]) return '`' + tilde(wp[0]) + '` should belong to the group ' + wp[1] + ', and it belongs to ' + gp[1] + '.';
        if (wp.slice(2).join(' ') !== gp.slice(2).join(' ')) return wp.length > 2 ? 'The access list on `' + tilde(wp[0]) + '` isn’t as asked. Look at it with `getfacl ' + tilde(wp[0]) + '`.' : 'There’s an access list on `' + tilde(wp[0]) + '` that shouldn’t be there. Look at it with `getfacl ' + tilde(wp[0]) + '`.';
      }
    }
    for (k in got.procs) if (!has(want.procs, k)) return 'The process ' + k + ' (`' + got.procs[k] + '`) should have been stopped.';
    for (k in want.procs) if (!has(got.procs, k)) return 'The process ' + k + ' (`' + want.procs[k] + '`) should still be running.';
    for (k in want.procs) if (got.procs[k] !== want.procs[k]) return 'The command running in the background should be `' + want.procs[k] + '`, and it’s `' + got.procs[k] + '`.';
    if (got.pkgs !== want.pkgs) { w = want.pkgs.split(' '); g = got.pkgs.split(' '); for (k = 0; k < w.length; k++) if (g.indexOf(w[k]) < 0) return 'The package `' + w[k] + '` should be installed.'; for (k = 0; k < g.length; k++) if (w.indexOf(g[k]) < 0) return 'The package `' + g[k] + '` shouldn’t be installed at the end.'; }
    for (k in want.svc) if (got.svc[k] !== want.svc[k]) { g = (got.svc[k] || '').split(' '); w = want.svc[k].split(' '); return g[0] !== w[0] ? (/\.timer$/.test(k) ? 'The timer `' : 'The service `') + k + '` should be ' + (/\.timer$/.test(k) ? { running: 'active', stopped: 'inactive' }[w[0]] : w[0]) + ', and it’s ' + (/\.timer$/.test(k) ? { running: 'active', stopped: 'inactive' }[g[0]] || 'missing' : g[0] || 'missing') + '.' : (/\.timer$/.test(k) ? 'The timer `' : 'The service `') + k + '` should be ' + w[1] + ', so that it ' + (w[1] === 'enabled' ? 'starts' : 'doesn’t start') + ' when the machine boots.'; }
    if (got.up !== want.up) { g = got.up.split(' ').filter(Boolean); w = want.up.split(' ').filter(Boolean); k = g.filter(function (x) { return w.indexOf(x) < 0; }); return k.length ? 'There are still updates waiting to be installed: ' + k.join(', ') + '.' : 'Some updates were installed that shouldn’t have been: ' + w.filter(function (x) { return g.indexOf(x) < 0; }).join(', ') + '.'; }
    if (got.fw !== want.fw) return got.fw.replace(/ \S*$/, '') === want.fw.replace(/ \S*$/, '') ? 'The rules are right, and their order isn’t: ufw reads them from the top, and the first that matches wins. `sudo ufw insert 1` puts a rule first.' : 'The firewall isn’t set up as asked. Check it with `sudo ufw status`.';
    if (got.wg !== want.wg) { g = got.wg.split(' ').map(function (x) { return x.split(':')[0]; }); w = want.wg.split(' ').filter(Boolean); for (k = 0; k < w.length; k++) if (g.indexOf(w[k].split(':')[0]) < 0) return 'The WireGuard interface `' + w[k].split(':')[0] + '` should be up. Bring it up with `sudo wg-quick up ' + w[k].split(':')[0] + '`.'; return want.wg.indexOf(':on') >= 0 ? 'The phone hasn’t connected. Check both keys, the port in its endpoint, and the firewall, then look with `sudo wg show`.' : 'A WireGuard interface is up that shouldn’t be. Look with `sudo wg show`.'; }
    if (got.nginx !== want.nginx) return want.nginx === 'current' ? 'nginx is still running with its old settings. Test them with `sudo nginx -t`, then reload it with `sudo systemctl reload nginx`.' : 'nginx has been reloaded, and it shouldn’t have been yet.';
    if (got.sshd !== want.sshd) return want.sshd === 'current' ? 'The SSH server is still running with its old settings. Check the file with `sudo sshd -t`, then reload it with `sudo systemctl reload ssh`.' : 'The SSH server has been reloaded, and it shouldn’t have been yet.';
    if (got.routes !== want.routes) return want.routes ? 'The routing table isn’t as asked. `ip route` should show: ' + want.routes + '.' : 'There’s a route in the table that shouldn’t be there at the end. Look with `ip route`.';
    if (got.wifi !== want.wifi) return want.wifi ? 'The network interface `wlan0` should be up.' : 'The network interface `wlan0` should be down.';
    if (got.remote !== want.remote) return 'The other machine doesn’t have the right keys or files yet. Look at what it holds with `ssh sam@nas.home ls backups`.';
    for (k in want.env) if (got.env[k] !== want.env[k]) return 'The variable `' + k + '` should be exported with the value ' + want.env[k] + '.';
    if (where && got.cwd !== want.cwd) return 'You should finish in the folder `' + tilde(want.cwd) + '`, and you’re in `' + tilde(got.cwd) + '`.';
    return '';
  }
  var lastOut = function (r) { var i; for (i = r.runs.length - 1; i >= 0; i--) if (norm(r.runs[i].out) !== '') return norm(r.runs[i].out); return ''; };
  function judge(s, src, world, setup, second) {
    var o = { world: world, setup: setup }, base = JSON.stringify(shape(run('', o).sim)), want = run(s.sol, o), mine = run(src, o), ws = shape(want.sim), msg, wantOut, gotOut, v;
    if (s.verify) {
      wantOut = norm(want.sim.exec(s.verify)); gotOut = norm(mine.sim.exec(s.verify));
      return wantOut === gotOut ? null : { ok: false, kind: 'out', want: wantOut, got: gotOut, res: mine };
    }
    if (JSON.stringify(ws) !== base || s.where) {
      msg = differ(shape(mine.sim), ws, s.where);
      if (msg) return { ok: false, kind: 'dom', msg: msg + (second ? ' That’s on a second set of files, which the same commands should cope with.' : '') };
      if (!s.show) return null;
    }
    wantOut = lastOut(want); gotOut = lastOut(mine);
    if (mine.runs.some(function (r) { return bareKeys(norm(r.out)) === bareKeys(wantOut); })) return null;
    if (second) return { ok: false, kind: 'dom', msg: 'That shows the right thing for these files, but not when the files are different. Let the command work the answer out.' };
    return { ok: false, kind: gotOut === '' ? 'empty' : 'out', want: wantOut, got: gotOut, res: mine };
  }
  var bareKeys = function (t) { return t.replace(/^\/\S+\/pubring\.kbx\n-+\n/, ''); };      // gpg lists every key under the keyring's name, and a key asked for by name without it: either shows the key
  function check(s, code, world) {
    var src = String(code || ''), i, r;
    if (!src.split('\n').some(function (l) { l = l.trim(); return l && l.charAt(0) !== '#'; })) return { ok: false, kind: 'dom', msg: 'Type a command first.' };
    r = judge(s, src, world, s.setup || '', false); if (r) return r;
    if (s.alt) { r = judge(s, src, world, (s.setup ? s.setup + '\n' : '') + s.alt, true); if (r) return r; }
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(src)) return { ok: false, kind: 'must', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(src)) return { ok: false, kind: 'must', msg: s.mustNot[i][1] };
    return { ok: true };
  }
  /* What a task should show, for tasks judged on what's printed. Empty for tasks judged on where things end up. */
  function goal(s, world) {
    if (!s.sol) return '';
    var o = { world: world, setup: s.setup || '' }, want = run(s.sol, o);
    var keep = function (t) { return String(t || '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/^\n+|\n+$/g, ''); }, i;
    if (s.verify) return keep(want.sim.exec(s.verify));
    if (JSON.stringify(shape(want.sim)) !== JSON.stringify(shape(run('', o).sim)) && !s.show) return '';
    for (i = want.runs.length - 1; i >= 0; i--) if (norm(want.runs[i].out) !== '') return keep(want.runs[i].out);
    return '';
  }

  var TIPS = [
    [/won’t delete/, 'That command would have wiped the machine. Take great care with `rm -r`: there’s no recycle bin, and no undo.'],
    [/unexpected end of file|here-document/, 'Something was opened and never closed. An `if` needs `then` and ends with `fi`. A `for` or a `while` needs `do` and ends with `done`.'],
    [/unexpected token `(then|do|done|fi|else|elif)'/, 'That word turned up where the shell didn’t expect it. The order is `if … ; then … ; fi` and `for … ; do … ; done`, with a `;` or a new line before `then` and `do`.'],
    [/missing `\]'|\[\S+: command not found/, 'A test in square brackets needs a space after `[`, before `]` and around everything between them: `[ -f notes.txt ]`.'],
    [/unary operator expected|too many arguments|binary operator expected/, 'A variable in that test was empty, or held several words. Put double quotes around it: `[ "$name" = "sam" ]`.'],
    [/integer expression expected/, '`-eq`, `-lt` and `-gt` compare whole numbers. To compare text, use `=`.'],
    [/went round too many times/, 'A `while` loop stops when its condition fails. Make sure something inside the loop changes what the condition tests.'],
    [/UNPROTECTED PRIVATE KEY/, 'A private key that other users could read is refused. Make it yours alone with `chmod 600`.'],
    [/Permission denied \(publickey\)/, 'That machine only lets in keys it knows. Make a key with `ssh-keygen`, then install it there with `ssh-copy-id`.'],
    [/errors in crontab file/, 'A cron line is five time fields and then the command: minute, hour, day of the month, month, day of the week.'],
    [/no crontab for/, 'This user has no scheduled jobs yet. Load some from a file with `crontab` and the file’s name.'],
    [/does not look like a tar archive/, 'That file isn’t an archive. Check the name with `ls`.'],
    [/Cowardly refusing/, 'An archive needs something to put in it. Name the files or folders after the archive’s name.'],
    [/already exists/, 'Something with that name is already there. Check with `id` and the name, or with `ls`.'],
    [/does not exist|no such user|invalid user|invalid group/, 'There’s no user or group with that name. Check the spelling, or look in `/etc/passwd` and `/etc/group`.'],
    [/^awk: /, 'awk programs go in single quotes. A pattern goes outside the curly brackets and an action inside them: `awk \'$3 > 100 {print $1}\' file`.'],
    [/isn’t available on this practice machine|aren’t available on this practice machine|this practice machine/, null],
    [/waiting for input/, 'That command reads from a file or from a pipe, and it was given neither. Add a file name after it.'],
    [/not found, but can be installed/, 'That program isn’t installed yet. The message shows the command that installs it.'],
    [/command not found/, 'The shell doesn’t know that command. Check the spelling. Commands are lower case, and there’s a space before each option.'],
    [/quote is opened and never closed/, 'A quote mark is missing its partner. Quotes come in pairs.'],
    [/syntax error near/, 'Something is missing next to a `|` or `>`. A pipe needs a command on both sides, and `>` needs a file name after it.'],
    [/cannot remove .*Is a directory/, '`rm` on its own only removes files. Add `-r` to remove a folder and everything inside it.'],
    [/-r not specified/, '`cp` on its own only copies files. Add `-r` to copy a folder and everything inside it.'],
    [/Directory not empty/, '`rmdir` only removes empty folders. To remove a folder and its contents, use `rm -r`.'],
    [/Not a directory/, 'That’s a file, not a folder. Check the name with `ls`.'],
    [/Is a directory/, 'That’s a folder, not a file. `ls` lists a folder, and `cat` reads a file.'],
    [/No such file or directory/, 'There’s nothing with that name here. Check where you are with `pwd`, and what’s here with `ls`. Names are case-sensitive.'],
    [/Could not open lock file|are you root|need to be root|Access denied/, 'Changing the system needs the administrator. Put `sudo` in front of the command.'],
    [/Operation not permitted/, 'Your user isn’t allowed to do that. If it’s something the system owns, put `sudo` in front.'],
    [/Permission denied/, 'Your user isn’t allowed to do that. Check the permissions with `ls -l`. For a system file, the command needs `sudo` in front. To run a script, it needs `chmod +x` first.'],
    [/missing (file |destination file )?operand/, 'The command needs to be told what to work on. Add a file or folder name after it.'],
    [/File exists/, 'Something with that name is already there.'],
    [/invalid option|unrecognized option|unknown predicate/, 'That command doesn’t have that option. Try `man` and the command’s name to see the options it has.'],
    [/Unable to locate package/, 'There’s no package with that name. Check the spelling.'],
    [/No such process|no process found/, 'No running program has that ID or name. List them with `ps aux`.'],
    [/Name or service not known|NXDOMAIN|Could not resolve host/, 'That name couldn’t be turned into an address. Check the spelling. If every name fails, the problem is DNS.'],
    [/Temporary failure in name resolution|no servers could be reached/, 'The DNS server didn’t answer, so no name can be looked up. Try an IP address, such as `ping -c 2 1.1.1.1`, to see whether the connection itself works.'],
    [/Network is unreachable/, 'This machine isn’t connected to any network. Check the interface with `ip addr`.'],
    [/Connection refused/, 'The machine answered, but nothing is listening on that port.'],
    [/Couldn't connect to server/, 'Nothing took the connection: either nothing is listening on that port, or the machine can’t be reached at all. `nc -zv` and the address tell the two apart.'],
    [/timed out: Operation now in progress/, 'Nothing answered at all. The machine may be off, or a firewall on the way is dropping the traffic.'],
    [/Timeout was reached/, 'Nothing answered. The machine may be off, or something on the way is blocking it.'],
    [/could not be found/, 'There’s no service with that name. Check the spelling.'],
    [/invalid mode/, 'That isn’t a permission `chmod` understands. Use three digits such as `644`, or letters such as `u+x`.'],
    [/invalid input/, 'That text isn’t valid base64, so it can’t be decoded.']
  ];
  function friendly(err) {
    var m = String(err), i, all = m.split('\n').filter(function (l) { return l.trim(); }), d = /^Server:/.test(all[0] || '') ? all[all.length - 1] : (all[0] || '');
    for (i = 0; i < TIPS.length; i++) if (TIPS[i][0].test(m)) return { name: 'The shell says', line: null, detail: d, tip: TIPS[i][1] || 'This practice machine does less than a real one. Try it another way.' };
    return { name: 'The shell says', line: null, detail: d, tip: 'Read the message above: the part before the colon is the command that complained.' };
  }
