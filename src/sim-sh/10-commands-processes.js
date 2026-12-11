  /* ── commands: processes, packages and services ── */
  /* A service of your own is a small file in /etc/systemd/system that says what to run. systemd reads those files only when told to: daemon-reload. */
  var UNITDIR = '/etc/systemd/system';
  var PS_PID = 2468;
  /* What systemd says about the services this machine came with, from their unit files on Ubuntu 24.04; a scene's failed services have their own. */
  var DESC = { ssh: 'OpenBSD Secure Shell server', cron: 'Regular background program processing daemon', cups: 'CUPS Scheduler', nginx: 'A high performance web server and a reverse proxy server', dnsmasq: 'dnsmasq - A lightweight DHCP and caching DNS server', backup: 'Back up the documents', mailer: 'Send the morning mail' };
  // a unit file with no Description= is described by its own name, as systemd does; a service a scene makes up gets a plain description of its own
  var descOf = function (name, s) { return (s.unit && s.unit.desc) || DESC[name] || (s.unit ? name + '.service' : 'The ' + name + ' service'); };
  /* systemctl list-units, as systemd 255 lays it out: a column for the dot of a failed unit, then UNIT, LOAD, ACTIVE, SUB and DESCRIPTION,
     each as wide as its widest entry, a legend, and a count. --plain leaves out the dot's column, and --no-legend everything but the rows. */
  function unitTable(sim, names, opt) {
    var rows = names.map(function (k) { var s = sim.svc[k], one = s.unit && (s.unit.timer || s.unit.set['Service.Type'] === 'oneshot'); return [s.failed && !s.active ? '\u25cf' : ' ', k + '.service', 'loaded', s.active ? 'active' : s.failed ? 'failed' : 'inactive', s.active ? (one ? 'exited' : 'running') : s.failed ? 'failed' : 'dead', descOf(k, s)]; });
    var head = ['', 'UNIT', 'LOAD', 'ACTIVE', 'SUB', 'DESCRIPTION'], all = (opt.legend ? [head] : []).concat(rows), w = head.map(function (h, i) { return Math.max.apply(null, all.map(function (r) { return r[i].length; }).concat([1])); }), out;      // every column is at least one wide, the dot's too
    out = all.map(function (r) { return r.map(function (c, i) { return i === r.length - 1 ? c : padR(c, w[i]); }).filter(function (c, i) { return !opt.plain || i > 0; }).join(' ').replace(/\s+$/, ''); });
    if (!opt.legend) return unlines(out);
    if (rows.length) out.push('', 'Legend: LOAD   \u2192 Reflects whether the unit definition was properly loaded.', '        ACTIVE \u2192 The high-level unit activation state, i.e. generalization of SUB.', '        SUB    \u2192 The low-level unit activation state, values depend on unit type.');
    out.push('');
    out.push(opt.failed ? rows.length + ' loaded units listed.' : opt.all ? rows.length + ' loaded units listed.\nTo show all installed unit files use \'systemctl list-unit-files\'.' : rows.length + ' loaded units listed. Pass --all to see loaded but inactive units, too.\nTo show all installed unit files use \'systemctl list-unit-files\'.');
    return unlines(out);
  }      // the process ID ps itself is given when it lists this terminal's programs
  var note = function (sim, text) { sim.journal.push('Dec  6 10:30:00 loop ' + text); };      // kept apart from the log files, so that the route taken to an answer doesn't change what the answer is judged on
  var unitPid = function (name, again) { var h = 0, i; for (i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 400; return 3100 + h * 2 + (again || 0); };
  function loadUnits(sim) {
    var d = sim.node(UNITDIR), seen = {};
    if (d && d.t === 'd') keys(d.kids).forEach(function (k) {
      var m = /^([\w@.-]+)\.(service|timer)$/.exec(k), f = d.kids[k], u = { desc: '', exec: '', user: 'root', dir: '', restart: 'no', wanted: false, files: [UNITDIR + '/' + k], set: {}, env: [] }, part = '', name, drop;
      if (!m || f.t !== 'f') return;
      drop = d.kids[k + '.d'];                           // drop-in files: name.service.d/*.conf, read after the unit itself, so their settings win
      var texts = [f.data].concat(drop && drop.t === 'd' ? keys(drop.kids).filter(function (x) { return /\.conf$/.test(x) && drop.kids[x].t === 'f'; }).map(function (x) { u.files.push(UNITDIR + '/' + k + '.d/' + x); return drop.kids[x].data; }) : []);
      texts.forEach(function (text) { part = ''; lines(text).forEach(function (l) {
        var kv = /^\s*(\w+)\s*=\s*(.*?)\s*$/.exec(l), sec = /^\s*\[(\w+)\]\s*$/.exec(l);
        if (sec) { part = sec[1]; return; }
        if (!kv) return;
        if (kv[1] === 'Description') u.desc = kv[2]; else if (kv[1] === 'ExecStart' && part === 'Service') u.exec = kv[2]; else if (kv[1] === 'User') u.user = kv[2];
        else if (kv[1] === 'WorkingDirectory') u.dir = kv[2]; else if (kv[1] === 'Restart') u.restart = kv[2]; else if (kv[1] === 'WantedBy' && part === 'Install') u.wanted = true;
        else if (kv[1] === 'Environment' && part === 'Service') u.env.push(kv[2]);
        u.set[(part ? part + '.' : '') + kv[1]] = kv[2];      // every setting, by section, for the newer parts of systemctl
      }); });
      name = m[2] === 'timer' ? m[1] + '.timer' : m[1];
      if (m[2] === 'timer') u.timer = true;
      seen[name] = 1;
      if (sim.svc[name]) { if (sim.svc[name].unit) sim.svc[name].unit = u; } else sim.svc[name] = { active: false, enabled: false, unit: u };
    });
    keys(sim.svc).forEach(function (k) { if (sim.svc[k].unit && !seen[k]) { sim.procs = sim.procs.filter(function (p) { return p.unit !== k; }); delete sim.svc[k]; } });
  }
  function unitFault(sim, u) {                           // why a service of your own can't start, in systemd's words; null if it can
    var prog = u.exec.split(/\s+/)[0], n;
    if (!u.exec) return 'Service has no ExecStart= setting, which is the one line a service must have. Refusing.';
    if (prog.charAt(0) !== '/') {      // systemd 239 and later look for a bare name in a fixed list of folders (/usr/local/bin, /usr/bin and their sbin), never in PATH
      if (prog.indexOf('/') >= 0) return 'Neither a valid executable name nor an absolute path: ' + prog;
      if (CMDS[prog] || /^(python3|node)$/.test(prog)) prog = '/usr/bin/' + prog;
      else if (sim.node('/usr/local/bin/' + prog) && sim.node('/usr/local/bin/' + prog).t === 'f') prog = '/usr/local/bin/' + prog;
      else return 'Failed to locate executable ' + prog + ': No such file or directory';
    }
    if (u.dir && !(sim.node(u.dir) && sim.node(u.dir).t === 'd')) return 'Changing to the requested working directory failed: ' + u.dir + ': No such file or directory';
    if (prog.indexOf('/usr/bin/') === 0 || prog.indexOf('/bin/') === 0) return CMDS[prog.replace(/^.*\//, '')] || /^\/usr\/bin\/(python3|node)$/.test(prog) ? null : 'Failed to locate executable ' + prog + ': No such file or directory';
    n = sim.node(prog);
    if (!n || n.t !== 'f') return 'Failed to locate executable ' + prog + ': No such file or directory';
    if (!(n.mode & 73)) return 'Failed to execute ' + prog + ': Permission denied';
    return null;
  }
  function startUnit(sim, name, s, again) {
    var u = s.unit, port = /\bhttp\.server\s+(\d+)/.exec(u.exec);
    if (u.timer || u.set['Service.Type'] === 'oneshot') return startOther(sim, name, s);      // a timer waits; a one-shot job runs to the end: in the part for Linux Level 5
    s.starts = (s.starts || 0) + 1;
    s.active = true; s.failed = false; s.again = again || 0;
    if (port) { s.port = +port[1]; s.bind = (/--bind[ =](\S+)/.exec(u.exec) || [0, '0.0.0.0'])[1]; s.root = u.dir || '/'; } else { delete s.port; delete s.root; }
    sim.procs.push({ pid: unitPid(name, s.again), user: u.user || 'root', cpu: 0.0, mem: 0.5, cmd: u.exec, unit: name });
    note(sim, 'systemd[1]: Started ' + name + '.service' + (u.desc ? ' - ' + u.desc : '') + '.');
  }
  Object.assign(CMDS, {
    ps: function (args) {
      var all = /[aexA]/.test(args.join('')), list = this.procs.filter(function (p) { return all || p.user === USER; });
      if (all) return 'USER         PID %CPU %MEM COMMAND\n' + unlines(list.map(function (p) { return padR(p.user, 8) + pad(p.pid, 8) + pad(p.cpu.toFixed(1), 5) + pad(p.mem.toFixed(1), 5) + ' ' + p.cmd; }));
      // plain ps: this terminal's programs, each by its own name without its arguments (as ps shows them, at most 15 letters), and ps itself, which is running too
      return '    PID TTY          TIME CMD\n' + unlines(list.concat([{ pid: PS_PID, cpu: 0, cmd: 'ps' }]).map(function (p) { return pad(p.pid, 7) + ' pts/0    ' + (p.cpu > 50 ? '00:12:41' : '00:00:00') + ' ' + p.cmd.split(' ')[0].replace(/^.*\//, '').slice(0, 15); }));
    },
    top: function () {
      var list = this.procs.slice().sort(function (a, b) { return b.cpu - a.cpu; });
      return 'top - 10:30:00 up 3 days,  1 user\nTasks: ' + list.length + ' total\n\n    PID USER      %CPU  %MEM COMMAND\n' + unlines(list.map(function (p) { return pad(p.pid, 7) + ' ' + padR(p.user, 8) + pad(p.cpu.toFixed(1), 6) + pad(p.mem.toFixed(1), 6) + ' ' + p.cmd.replace(/^.*\//, ''); })) + '(A real top keeps updating until you press q.)\n';
    },
    htop: function (args, stdin, res) { return CMDS.top.call(this, args, stdin, res); },
    kill: function (args, stdin, res) {
      var self = this, pids, sig = 15;
      if (args[0] === '-l') return ' 1) SIGHUP\t 2) SIGINT\t 9) SIGKILL\t15) SIGTERM\t18) SIGCONT\t19) SIGSTOP\n';
      if (args[0] === '-s') { args = ['-' + args[1]].concat(args.slice(2)); }
      if (args.length && /^-/.test(args[0])) {
        sig = /^-\d+$/.test(args[0]) ? parseInt(args[0].slice(1), 10) : SIGNALS[args[0].slice(1).replace(/^SIG/, '')];
        if (!sig) throw new Fail('bash: kill: ' + args[0].slice(1) + ': invalid signal specification');
        args = args.slice(1);
      }
      pids = args;
      if (!pids.length) throw new Fail('kill: usage: kill [-9] pid');
      pids.forEach(function (a) {
        var job = /^%(\d+)$/.exec(a), pid, i = -1, j;
        if (job) { j = self.jobs.filter(function (x) { return x.id === +job[1]; })[0]; if (!j) { res.err.push('bash: kill: ' + a + ': no such job'); res.code = 1; return; } a = String(j.pid); }
        pid = parseInt(a, 10);
        self.procs.forEach(function (p, k) { if (p.pid === pid) i = k; });
        if (isNaN(pid)) { res.err.push('bash: kill: ' + a + ': arguments must be process IDs'); res.code = 1; }
        else if (i < 0) { res.err.push('bash: kill: (' + pid + ') - No such process'); res.code = 1; }
        else if (!self.su && self.procs[i].user !== USER) { res.err.push('bash: kill: (' + pid + ') - Operation not permitted'); res.code = 1; }
        else if (pid === 1 || self.procs[i].cmd === 'bash') { res.err.push('bash: kill: (' + pid + ') - this practice machine needs that one to keep running'); res.code = 1; }
        else {
          j = self.procs[i].job;
          if (self.procs[i].unit && self.svc[self.procs[i].unit]) {      // systemd notices when a service's program dies, and Restart= says what it does next
            var un = self.procs[i].unit, sv = self.svc[un];
            self.procs.splice(i, 1); sv.active = false;
            note(self, 'systemd[1]: ' + un + '.service: Main process exited, code=killed, status=' + sig + '/' + (sig === 9 ? 'KILL' : 'TERM'));
            if (sv.unit.restart === 'always' || (/^on-(failure|abnormal)$/.test(sv.unit.restart) && [1, 2, 13, 15].indexOf(sig) < 0)) {      // SIGHUP, SIGINT, SIGPIPE and SIGTERM count as a clean stop
              if (tooQuick(self, un, sv)) return;
              note(self, 'systemd[1]: ' + un + '.service: Scheduled restart job, restart counter is at ' + ((sv.again || 0) + 1) + '.'); startUnit(self, un, sv, (sv.again || 0) + 1);
            }
            return;
          }
          if (j) { self.jobs = self.jobs.filter(function (x, k, all) { if (x.id !== j) return true; self.pend.push(jobLine(x, sig === 9 ? 'Killed' : 'Terminated', jobMark(k, all.length))); return false; }); }
          self.procs.splice(i, 1);
        }
      });
      return '';
    },
    pkill: function (args, stdin, res, name) {
      var self = this, pat = args.filter(function (a) { return a.charAt(0) !== '-'; })[0], hit = 0;
      if (!pat) throw new Fail(name + ': no process name given');
      var full = args.indexOf('-f') >= 0; this.procs = this.procs.filter(function (p) { var base = p.cmd.replace(/^.*\//, '').split(' ')[0], match = name === 'killall' ? base === pat : full ? p.cmd.indexOf(pat) >= 0 : base.indexOf(pat) >= 0; if (!match || p.pid === 1 || p.cmd === 'bash') return true; if (!self.su && p.user !== USER) { res.err.push(name + ': ' + base + '(' + p.pid + '): Operation not permitted'); res.code = 1; return true; } hit++; return false; });
      if (!hit && !res.err.length) { if (name === 'killall') throw new Fail(pat + ': no process found'); res.code = 1; }
      return '';
    },
    apt: function (args, stdin, res, name) {
      var self = this, sub = args[0], pk = args.slice(1).filter(function (a) { return a.charAt(0) !== '-'; }), out = [];
      var lock = function () { if (!self.su) throw new Fail('E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock, are you root?', 100); };
      if (sub === 'list') {
        if (args.indexOf('--upgradable') >= 0) return 'Listing... Done\n' + unlines(this.upgradable.map(function (p) { return p + '/noble-updates [upgradable]'; }));
        return 'Listing... Done\n' + unlines(keys(this.pkgs).map(function (p) { return p + '/noble,now ' + self.pkgs[p] + ' amd64 [installed]'; }));
      }
      if (sub === 'update') { lock(); return 'Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nReading package lists... Done\n' + (this.upgradable.length ? this.upgradable.length + ' packages can be upgraded. Run \'apt list --upgradable\' to see them.' : 'All packages are up to date.') + '\n'; }
      if (sub === 'upgrade' || sub === 'full-upgrade') { lock(); if (!this.upgradable.length) return 'Reading package lists... Done\n0 upgraded, 0 newly installed, 0 to remove.\n'; out = ['Reading package lists... Done', 'The following packages will be upgraded:', '  ' + this.upgradable.join(' ')].concat(this.upgradable.map(function (p) { return 'Setting up ' + p + ' ...'; })); out.push(this.upgradable.length + ' upgraded, 0 newly installed, 0 to remove.'); this.upgradable = []; return unlines(out); }
      if (sub === 'install' && args.indexOf('--only-upgrade') >= 0) {      // one waiting update, and nothing else
        lock(); if (!pk.length) throw new Fail('E: give the name of a package to upgrade');
        pk.forEach(function (p) { if (self.upgradable.indexOf(p) < 0 && !has(self.pkgs, p)) throw new Fail('E: Unable to locate package ' + p, 100); });
        out.push('Reading package lists... Done');
        var up = pk.filter(function (p) { return self.upgradable.indexOf(p) >= 0; });
        pk.filter(function (p) { return up.indexOf(p) < 0; }).forEach(function (p) { out.push(p + ' is already the newest version (' + self.pkgs[p] + ').'); });
        if (up.length) { out.push('The following packages will be upgraded:', '  ' + up.join(' ')); up.forEach(function (p) { out.push('Setting up ' + p + ' ...'); }); self.upgradable = self.upgradable.filter(function (p) { return up.indexOf(p) < 0; }); }
        out.push(up.length + ' upgraded, 0 newly installed, 0 to remove.');
        return unlines(out);
      }
      if (sub === 'install') {
        lock(); if (!pk.length) throw new Fail('E: give the name of a package to install');
        pk.forEach(function (p) { if (!has(CATALOGUE, p) && !has(self.pkgs, p) && self.upgradable.indexOf(p) < 0) throw new Fail('E: Unable to locate package ' + p, 100); });
        out.push('Reading package lists... Done');
        pk.forEach(function (p) {
          if (self.upgradable.indexOf(p) >= 0) { out.push('The following packages will be upgraded:', '  ' + p, 'Setting up ' + p + ' ...'); self.upgradable = self.upgradable.filter(function (x) { return x !== p; }); return; }      // installing what's there already takes its waiting update
          if (has(self.pkgs, p)) { out.push(p + ' is already the newest version (' + self.pkgs[p] + ').'); return; }
          self.pkgs[p] = CATALOGUE[p]; out.push('The following NEW packages will be installed:'); out.push('  ' + p); out.push('Setting up ' + p + ' (' + CATALOGUE[p] + ') ...');
          if (p === 'nginx') self.nginxInstall();
          if (p === 'dnsmasq') self.dnsmasqInstall();
          if (p === 'wireguard-tools' && !self.node('/etc/wireguard')) { self.node('/etc').kids.wireguard = D({}, oct('700')); self.node('/etc/wireguard').own = 'root'; }
        });
        return unlines(out);
      }
      if (sub === 'remove' || sub === 'purge') {
        lock(); if (!pk.length) throw new Fail('E: give the name of a package to remove');
        pk.forEach(function (p) { if (!has(self.pkgs, p)) throw new Fail("E: Package '" + p + "' is not installed, so not removed", 100); if (/^(bash|coreutils|sudo)$/.test(p)) throw new Fail('E: this practice machine needs ' + p + ' to keep working', 100); delete self.pkgs[p]; if (p === 'nginx' || p === 'dnsmasq') delete self.svc[p]; out.push('Removing ' + p + ' ...'); });
        return 'Reading package lists... Done\n' + unlines(out);
      }
      if (sub === 'search' || sub === 'show') return unlines(keys(CATALOGUE).filter(function (p) { return !pk[0] || p.indexOf(pk[0]) >= 0; }).map(function (p) { return p + '/noble ' + CATALOGUE[p] + ' amd64'; }));
      throw new Fail('E: Invalid operation ' + (sub || '') + '\nTry: apt update, apt install, apt remove, apt upgrade or apt list', 100);
    },
    systemctl: function (args, stdin, res) {
      var now = args.indexOf('--now') >= 0, quiet = args.indexOf('--quiet') >= 0 || args.indexOf('-q') >= 0, sub, name, s, self = this, u, fault, pid;
      var failedOnly = args.indexOf('--failed') >= 0 || args.indexOf('--state=failed') >= 0;
      var tbl = { plain: args.indexOf('--plain') >= 0, legend: args.indexOf('--no-legend') < 0 && !quiet, all: args.indexOf('--all') >= 0 || args.indexOf('-a') >= 0, failed: failedOnly };
      args = args.filter(function (a) { return !/^--/.test(a) && a !== '-q' && a !== '-a'; }); sub = args[0]; name = (args[1] || '').replace(/\.service$/, ''); s = this.svc[name];
      if (failedOnly && (sub === undefined || sub === 'list-units')) {      // systemctl --failed: only the services that stopped with an error
        u = keys(this.svc).filter(function (k) { return self.svc[k].failed && !self.svc[k].active && !/\.timer$/.test(k); });
        return unitTable(this, u, tbl);
      }
      if (sub === 'daemon-reload') { needRoot(this, 'Failed to reload daemon: Access denied'); loadUnits(this); return ''; }
      // without --all, only what's running or has failed: a stopped service isn't listed
      if (sub === 'list-units' || sub === undefined) return unitTable(this, keys(this.svc).filter(function (k) { return !/\.timer$/.test(k) && (tbl.all || self.svc[k].active || self.svc[k].failed); }), tbl);
      if (!name) throw new Fail('systemctl: give the name of a service');
      if (!s && sub === 'is-active') { res.code = 3; return quiet ? '' : 'inactive\n'; }      // a unit nobody knows is simply not running
      if (!s) throw new Fail('Unit ' + name + '.service could not be found.' + (this.node(UNITDIR + '/' + name + '.service') ? '\nThere’s a file for it, but systemd hasn’t read it yet: sudo systemctl daemon-reload' : ''), 4);
      u = s.unit;
      if (u && sub === 'status') {
        pid = this.procs.filter(function (p) { return p.unit === name; })[0];
        return (s.active ? '● ' : s.failed ? '× ' : '○ ') + name + '.service' + (u.desc ? ' - ' + u.desc : '') + '\n     Loaded: loaded (' + UNITDIR + '/' + name + '.service; ' + (s.enabled ? 'enabled' : 'disabled') + '; preset: enabled)\n     Active: ' + (s.active ? 'active (running)' : s.failed ? 'failed (Result: ' + (s.result || 'exit-code') + ')' : 'inactive (dead)') + '\n' + (pid ? '   Main PID: ' + pid.pid + ' (' + pid.cmd.split(' ')[0].replace(/^.*\//, '') + ')\n' : '');
      }
      if (sub === 'status') return (s.active ? '● ' : s.failed ? '× ' : '○ ') + name + '.service - ' + descOf(name, s) + '\n     Loaded: loaded (' + (/^(ssh|cron|cups|nginx|dnsmasq)$/.test(name) ? '/usr/lib/systemd/system/' : UNITDIR + '/') + name + '.service; ' + (s.enabled ? 'enabled' : 'disabled') + '; preset: enabled)\n     Active: ' + (s.active ? 'active (running)' : s.failed ? 'failed (Result: ' + (s.result || 'exit-code') + ')' : 'inactive (dead)') + '\n';
      // the answer is printed like any other output, and the exit code says the same thing, so both work after if
      if (sub === 'is-active') { if (!s.active) res.code = 3; return quiet ? '' : (s.active ? 'active' : s.failed ? 'failed' : 'inactive') + '\n'; }
      if (sub === 'is-enabled') { if (!s.enabled) res.code = 1; return quiet ? '' : (s.enabled ? 'enabled' : 'disabled') + '\n'; }
      if (['start', 'stop', 'restart', 'enable', 'disable', 'reload'].indexOf(sub) < 0) throw new Fail('Unknown command verb ' + sub + '.');
      needRoot(this, 'Failed to ' + sub + ' ' + name + '.service: Access denied');
      if (name === 'nginx' && this.node('/etc/nginx') && (sub === 'reload' || sub === 'restart' || sub === 'start')) {      // nginx tests its settings first (once it has some), and keeps the old ones if they're broken
        var ng = this.nginxRead();
        if (ng.err) throw new Fail('Job for nginx.service failed because the control process exited with error code.\nSee "systemctl status nginx.service" and "journalctl -xeu nginx.service" for details.', 1);
        s.cfg = ng.cfg;
      }
      if (name === 'ssh' && (sub === 'reload' || sub === 'restart')) {      // the SSH server checks its settings first, and keeps the old ones if they're broken
        if (this.sshdRead().bad.length) throw new Fail('Job for ssh.service failed because the control process exited with error code.\nSee "systemctl status ssh.service" and "journalctl -xeu ssh.service" for details.', 1);
        s.loaded = sshdText(this);
      }
      if (u) {                                             // a service of your own, described by a file in /etc/systemd/system
        if (sub === 'enable' && !u.wanted) throw new Fail('The unit files have no installation config (WantedBy=, RequiredBy=, Also=).\nAdd an [Install] section with WantedBy=multi-user.target, then reload.');
        if (sub === 'stop' || sub === 'restart' || (sub === 'disable' && now)) { if (s.active) note(this, 'systemd[1]: Stopped ' + name + '.service' + (u.desc ? ' - ' + u.desc : '') + '.'); this.procs = this.procs.filter(function (p) { return p.unit !== name; }); s.active = false; }
        if (sub === 'start' || sub === 'restart' || (sub === 'enable' && now)) {
          fault = unitFault(this, u);
          if (fault) {
            s.active = false; s.failed = true;
            note(this, 'systemd[1]: ' + name + '.service: ' + fault); note(this, "systemd[1]: " + name + ".service: Failed with result 'exit-code'.");
            throw new Fail('Job for ' + name + '.service failed because the control process exited with error code.\nSee "systemctl status ' + name + '.service" and "journalctl -u ' + name + '" for details.');
          }
          if (!s.active) startUnit(this, name, s);
        }
        if (sub === 'enable') s.enabled = true; else if (sub === 'disable') s.enabled = false;
        return '';
      }
      if (sub === 'start' || sub === 'restart') s.active = true; else if (sub === 'stop') s.active = false; else if (sub === 'enable') { s.enabled = true; if (now) s.active = true; } else if (sub === 'disable') { s.enabled = false; if (now) s.active = false; }
      return '';
    },
  });

