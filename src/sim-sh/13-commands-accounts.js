  /* ── commands: accounts, keys and reaching other machines ── */
  // the names nc gives ports, from /etc/services as Ubuntu 24.04 has it (netbase 6.4); a port it doesn't list shows as *
  var NC_NAMES = { 21: 'ftp', 22: 'ssh', 25: 'smtp', 53: 'domain', 80: 'http', 143: 'imap2', 443: 'https', 445: 'microsoft-ds', 554: 'rtsp', 631: 'ipp', 993: 'imaps', 3306: 'mysql', 3389: 'ms-wbt-server', 5432: 'postgresql', 8080: 'http-alt' };
  Object.assign(CMDS, {
    useradd: function (args) {
      var o = parse(args, 'useradd', 'mM', 'sGdc'), name = o.rest[0], a = this.acct(), id, self = this, home;
      if (!name) throw new Fail('Usage: useradd [options] LOGIN\n  -m   make a home folder as well');
      needRoot(this, 'useradd: Permission denied.\nuseradd: cannot lock /etc/passwd; try again later.');
      if (!/^[a-z_][a-z0-9_-]*$/.test(name)) throw new Fail("useradd: invalid user name '" + name + "': use only lower case letters, digits, - and _", 3);
      if (has(a.u, name)) throw new Fail("useradd: user '" + name + "' already exists", 9);
      (o.f.G ? o.f.G.split(',') : []).forEach(function (g) { if (!has(a.g, g)) throw new Fail("useradd: group '" + g + "' does not exist", 6); });
      id = nextId(a); home = o.f.d || '/home/' + name;
      this.node('/etc/passwd').data += name + ':x:' + id + ':' + id + ':' + (o.f.c || '') + ':' + home + ':' + (o.f.s || '/bin/sh') + '\n';
      if (!has(a.g, name)) this.node('/etc/group').data += name + ':x:' + id + ':\n';
      if (this.node('/etc/shadow')) this.node('/etc/shadow').data += name + ':!:20063:0:99999:7:::\n';
      (o.f.G ? o.f.G.split(',') : []).forEach(function (g) { self.member(g, name, true); });
      if (o.f.m && !this.node(home)) { var at = this.parent(home), d = this.node(at.dir); if (d && d.t === 'd') { d.kids[at.name] = D({}, oct('750'), name, name); d.kids[at.name].mt = NOW; } }
      return '';
    },
    groupadd: function (args) {
      var name = args.filter(function (x) { return x.charAt(0) !== '-'; })[0], a = this.acct();
      if (!name) throw new Fail('Usage: groupadd [options] GROUP');
      needRoot(this, 'groupadd: Permission denied.\ngroupadd: cannot lock /etc/group; try again later.');
      if (has(a.g, name)) throw new Fail("groupadd: group '" + name + "' already exists", 9);
      this.node('/etc/group').data += name + ':x:' + nextId(a) + ':\n';
      return '';
    },
    usermod: function (args) {
      var o = parse(args, 'usermod', 'a', 'Gs'), name = o.rest[0], a = this.acct(), self = this, want;
      if (!name || o.f.G === undefined) throw new Fail('Usage: usermod -aG GROUP LOGIN\n  -aG   add the user to a group, keeping the groups they have');
      needRoot(this, 'usermod: Permission denied.\nusermod: cannot lock /etc/passwd; try again later.');
      if (!has(a.u, name)) throw new Fail("usermod: user '" + name + "' does not exist", 6);
      want = o.f.G.split(',').filter(Boolean);
      want.forEach(function (g) { if (!has(a.g, g)) throw new Fail("usermod: group '" + g + "' does not exist", 6); });
      if (!o.f.a) keys(a.g).forEach(function (g) { if (want.indexOf(g) < 0) self.member(g, name, false); });      // without -a, -G replaces the list: a well-known trap
      want.forEach(function (g) { self.member(g, name, true); });
      return '';
    },
    userdel: function (args) {
      var o = parse(args, 'userdel', 'rf', '', { '--force': 'f', '--remove': 'r' }), name = o.rest[0], a = this.acct(), self = this, drop = function (p, test) { var n = self.node(p); if (n) n.data = unlines(lines(n.data).filter(function (l) { return !test(l); })); };
      if (!name) throw new Fail('Usage: userdel [options] LOGIN\n  -r   remove the home folder as well');
      needRoot(this, 'userdel: Permission denied.\nuserdel: cannot lock /etc/passwd; try again later.');
      if (!has(a.u, name)) throw new Fail("userdel: user '" + name + "' does not exist", 6);
      if (name === USER || name === 'root') throw new Fail('userdel: user ' + name + ' is currently used by process 1201', 8);
      if (a.u[name].uid === 0 && !o.f.f) throw new Fail('userdel: user ' + name + ' is currently used by process 1', 8);      // root's own user ID: everything root runs counts as this account's, so only -f will do it
      keys(a.g).forEach(function (g) { self.member(g, name, false); });
      drop('/etc/passwd', function (l) { return l.split(':')[0] === name; });
      drop('/etc/shadow', function (l) { return l.split(':')[0] === name; });
      drop('/etc/group', function (l) { var p = l.split(':'); return p[0] === name && !p[3]; });
      if (o.f.r) { var at = this.parent(a.u[name].home), d = this.node(at.dir); if (d && d.kids[at.name]) delete d.kids[at.name]; }
      return '';
    },
    adduser: function () { throw new Fail('adduser: this one asks questions as it goes, which this practice machine can’t answer. Use: sudo useradd -m name'); },
    chgrp: function (args) {
      var self = this, o = parse(args, 'chgrp', 'R'), g = o.rest[0], files = o.rest.slice(1), a = this.acct();
      if (!g || !files.length) throw new Fail('chgrp: missing operand');
      if (!has(a.g, g)) throw new Fail("chgrp: invalid group: '" + g + "'");
      files.forEach(function (p) {
        var n = self.get(p, 'chgrp', "cannot access '" + p + "'");
        if (!self.su && !(n.own === USER && GROUPS.indexOf(g) >= 0)) throw new Fail("chgrp: changing group of '" + p + "': Operation not permitted");
        (function walk(x) { x.grp = g; if (o.f.R && x.t === 'd') keys(x.kids).forEach(function (k) { walk(x.kids[k]); }); })(n);
      });
      return '';
    },
    'ssh-keygen': function (args) {
      var o = parse(args, 'ssh-keygen', 'q', 'tfNCb'), type = o.f.t || 'ed25519', file = o.f.f || '~/.ssh/id_' + type, dir = this.node('~/.ssh'), home = this.node(HOME), full = this.abs(file);
      if (['ed25519', 'rsa', 'ecdsa'].indexOf(type) < 0) throw new Fail('unknown key type ' + type);
      if (this.node(file)) throw new Fail(full + ' already exists.\nOverwrite (y/n)? Nobody can answer on this practice machine, so the key was left as it is.');
      if (!dir && full.indexOf(HOME + '/.ssh/') === 0) { home.kids['.ssh'] = sd({}, oct('700')); home.kids['.ssh'].mt = NOW; }
      this.write(file, '-----BEGIN OPENSSH PRIVATE KEY-----\n(the private half of the key: it never leaves this machine)\n-----END OPENSSH PRIVATE KEY-----\n', false, 'ssh-keygen'); this.node(file).mode = oct('600');
      this.write(file + '.pub', 'ssh-' + type + ' AAAAC3NzaC1lZDI1NTE5AAAAI' + sha256(full + type).slice(0, 43) + ' ' + (o.f.C || USER + '@' + HOST) + '\n', false, 'ssh-keygen');
      return o.f.q ? '' : 'Generating public/private ' + type + ' key pair.\nYour identification has been saved in ' + full + '\nYour public key has been saved in ' + full + '.pub\nThe key fingerprint is:\nSHA256:' + b64enc(sha256(full)).slice(0, 43) + ' ' + (o.f.C || USER + '@' + HOST) + '\n';
    },
    'ssh-copy-id': function (args) {
      var o = parse(args, 'ssh-copy-id', '', 'ip'), r = this.remote(o.rest[0], 'ssh-copy-id', true), pubs = keys((this.node('~/.ssh') || { kids: {} }).kids).filter(function (k) { return /\.pub$/.test(k); });
      if (o.f.i && !this.node(o.f.i)) throw new Fail('/usr/bin/ssh-copy-id: ERROR: failed to open ID file \'' + o.f.i + '\': No such file');
      if (!o.f.i && !pubs.length) throw new Fail('/usr/bin/ssh-copy-id: ERROR: No identities found');
      r.h.keys = r.h.keys || {}; r.h.keys[r.user] = true;
      return '\nNumber of key(s) added: 1\n\nNow try logging into the machine, with:   "ssh \'' + r.user + '@' + r.host + '\'"\nand check to make sure that only the key(s) you wanted were added.\n';
    },
    ssh: function (args) {
      var cut = 0, o, r, cmd, f, dir, list;
      while (cut < args.length && args[cut].charAt(0) === '-') cut += /^-[ipoL]$/.test(args[cut]) ? 2 : 1;      // ssh's own options stop at the machine's name: what follows is the command to run there
      o = parse(args.slice(0, cut + 1), 'ssh', 'vqTNf', 'ipoL'); o.rest = o.rest.concat(args.slice(cut + 1));
      r = this.remote(o.rest[0], 'ssh'); cmd = o.rest.slice(1).join(' ').trim().split(/\s+/); f = r.h.files;
      var fwd = o.f.L || (r.cfg && r.cfg.localforward ? r.cfg.localforward.replace(/\s+/, ':') : null), t, self = this;
      if (fwd && !o.rest[1]) {                           // ssh -f -N -L 8080:localhost:5000 nas: a tunnel, left open in the background
        t = /^(?:(?:localhost|127\.0\.0\.1):)?(\d+):([\w.-]+):(\d+)$/.exec(fwd);
        if (!t) throw new Fail('Bad local forwarding specification \'' + fwd + '\'', 255);
        if (!o.f.f || !o.f.N) throw new Fail('ssh: this practice machine can’t hold a session open. To leave the tunnel open in the background, add -f -N: ssh -f -N -L ' + fwd + ' ' + o.rest[0], 255);
        if (this.listening().some(function (l) { return l.port === +t[1]; })) throw new Fail('bind [127.0.0.1]:' + t[1] + ': Address already in use\nchannel_setup_fwd_listener_tcpip: cannot listen to port: ' + t[1] + '\nCould not request local forwarding.', 255);
        this.lastPid = (this.lastPid || 2400) + 1;
        this.procs.push({ pid: this.lastPid, user: USER, cpu: 0.0, mem: 0.1, cmd: 'ssh ' + args.join(' '), tunnel: { lport: +t[1], rhost: t[2], rport: +t[3], h: r.h } });
        return '';
      }
      if (!o.rest[1]) throw new Fail('ssh: this practice machine can’t hold a session open on another computer. Give it one command to run there: ssh ' + (r.cfg ? o.rest[0] : r.user + '@' + r.host) + ' hostname');
      if (cmd[0] === 'hostname') return r.host.split('.')[0] + '\n';
      if (cmd[0] === 'whoami') return r.user + '\n';
      if (cmd[0] === 'uptime') return ' 10:30:02 up 41 days,  6:02,  0 users,  load average: 0.00, 0.01, 0.00\n';
      if (cmd[0] === 'uname') return 'Linux\n';
      if (cmd[0] === 'pwd') return '/home/' + r.user + '\n';
      if (cmd[0] === 'df') return 'Filesystem      Size  Used Avail Use% Mounted on\n/dev/md0        3.6T  1.2T  2.4T  34% /\n';
      if (cmd[0] === 'ls') {
        dir = (cmd.filter(function (c, k) { return k > 0 && c.charAt(0) !== '-'; })[0] || '').replace(/^~\/?/, '').replace(/\/+$/, '');
        list = {}; keys(f).forEach(function (p) { if (dir && p === dir) list[p.split('/').pop()] = 1; else if (!dir || p.indexOf(dir + '/') === 0) list[p.slice(dir ? dir.length + 1 : 0).split('/')[0]] = 1; });
        if (!keys(list).length && dir) throw new Fail("ls: cannot access '" + dir + "': No such file or directory", 2);
        return unlines(keys(list));
      }
      if (cmd[0] === 'curl' || cmd[0] === 'nc') {         // from over there, knock on a port of this machine
        var url = cmd.filter(function (c, k) { return k > 0 && c.charAt(0) !== '-' && !/^\d+$/.test(c); })[0] || '', m = /^(?:http:\/\/)?([^\/:]+)(?::(\d+))?/.exec(url), port, found, page, quiet = cmd.indexOf('-s') >= 0;
        port = cmd[0] === 'nc' ? +cmd[cmd.length - 1] : m && m[2] ? +m[2] : 80;
        if (!m || ['192.168.1.42', 'loop', 'loop.home'].indexOf(m[1]) < 0 || !port) throw new Fail(cmd[0] + ': from the other machine, this practice can only reach back to this one: ' + (cmd[0] === 'nc' ? 'nc -zv 192.168.1.42 8080' : 'curl -s http://192.168.1.42:8080'), 2);
        found = this.knock(port, r.h.ip);
        if (cmd[0] === 'nc') {
          if (found === 'open') return 'Connection to 192.168.1.42 ' + port + ' port [tcp/' + (NC_NAMES[port] || '*') + '] succeeded!\n';
          throw new Fail('nc: connect to 192.168.1.42 port ' + port + ' (tcp) ' + (found === 'silent' ? 'timed out: Operation now in progress' : 'failed: Connection refused'));
        }
        if (found === 'silent') throw new Fail(quiet ? '' : 'curl: (28) Failed to connect to 192.168.1.42 port ' + port + ' after 5000 ms: Timeout was reached', 28);
        if (found === 'refused') throw new Fail(quiet ? '' : 'curl: (7) Failed to connect to 192.168.1.42 port ' + port + ' after 0 ms: Couldn\'t connect to server', 7);
        found = this.listening().filter(function (x) { return x.port === port; })[0]; page = this.svc[found.name] && this.svc[found.name].root ? this.node(this.svc[found.name].root + '/index.html') : null;
        if (found.name === 'nginx' && this.svc.nginx.cfg && this.svc.nginx.cfg.servers) { page = this.nginxReq({ port: port, ssl: false, host: m[1], path: (/^(?:http:\/\/)?[^\/]+(\/.*)?$/.exec(url) || [])[1] || '/', client: r.h.ip }); return page ? page.page : ''; }      // through nginx, as the far machine: the app sees who really called
        return page && page.t === 'f' ? page.data : '<!doctype html>\n<title>' + found.name + '</title>\n<h1>' + found.name + '</h1>\n';
      }
      if (cmd[0] === 'cat') { dir = (cmd[1] || '').replace(/^~\//, ''); if (!has(f, dir)) throw new Fail('cat: ' + (cmd[1] || '') + ': No such file or directory'); return f[dir].indexOf(TAR) === 0 ? '(compressed data)\n' : f[dir]; }
      throw new Fail('bash: ' + cmd[0] + ': the other machine in this practice only knows a few commands: hostname, whoami, uptime, df, ls, cat, and curl or nc aimed back at this one', 127);
    },
    scp: function (args) {
      var self = this, o = parse(args, 'scp', 'rqpC', 'iP'), srcs = o.rest.slice(0, -1), dst = o.rest[o.rest.length - 1], far = function (x) { return /^[^\/:]+:/.test(x || ''); }, r, path, isDir;
      if (o.rest.length < 2) throw new Fail('usage: scp file user@host:folder/');
      if (far(dst) === srcs.some(far)) throw new Fail('scp: one side has to be on another machine, written user@host:path');
      if (far(dst)) {
        r = this.remote(dst.slice(0, dst.indexOf(':')), 'scp'); path = dst.slice(dst.indexOf(':') + 1).replace(/^~\/?/, '');
        isDir = path === '' || /\/$/.test(path) || keys(r.h.files).some(function (p) { return p.indexOf(path.replace(/\/+$/, '') + '/') === 0; }) || srcs.length > 1;
        srcs.forEach(function (s) {
          var n = self.get(s, 'scp', s);
          if (n.t === 'd') throw new Fail('scp: ' + s + ': not a regular file\nTo send a folder, pack it into one file with tar first.');
          r.h.files[isDir ? (path.replace(/\/+$/, '') ? path.replace(/\/+$/, '') + '/' : '') + self.parent(s).name : path] = self.read(s, 'scp');
        });
        return '';
      }
      srcs.forEach(function (s) {
        var name, dn = self.node(dst);
        r = self.remote(s.slice(0, s.indexOf(':')), 'scp'); path = s.slice(s.indexOf(':') + 1).replace(/^~\/?/, '');
        if (!has(r.h.files, path)) throw new Fail('scp: ' + path + ': No such file or directory');
        name = path.split('/').pop();
        self.write(dn && dn.t === 'd' ? dst.replace(/\/+$/, '') + '/' + name : dst, r.h.files[path], false, 'scp');
      });
      return '';
    },
    ipcalc: function (args) {
      var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/.exec(args[0] || ''), bits, ip, mask, net, bc, dot = function (n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); };
      if (!m || [m[1], m[2], m[3], m[4]].some(function (x) { return +x > 255; }) || (m[5] !== undefined && +m[5] > 32)) throw new Fail('ipcalc: give it an address and a prefix, such as 192.168.1.130/26');
      bits = m[5] === undefined ? 24 : +m[5]; ip = ((+m[1] << 24) | (+m[2] << 16) | (+m[3] << 8) | +m[4]) >>> 0;
      mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0; net = (ip & mask) >>> 0; bc = (net | (~mask >>> 0)) >>> 0;
      return 'Address:   ' + dot(ip) + '\nNetmask:   ' + dot(mask) + ' = ' + bits + '\nNetwork:   ' + dot(net) + '/' + bits + '\n' + (bits >= 31 ? '' : 'HostMin:   ' + dot(net + 1) + '\nHostMax:   ' + dot(bc - 1) + '\nBroadcast: ' + dot(bc) + '\n') + 'Hosts/Net: ' + (bits >= 31 ? (bits === 31 ? 2 : 1) : bc - net - 1) + '\n';
    },
    nc: function (args, stdin, res) {
      var o = parse(args, 'nc', 'zvu', 'w'), host = o.rest[0], port = +o.rest[1], r, state, h, open, names = NC_NAMES, self = this;
      if (!o.f.z) throw new Fail('nc: on this practice machine nc only tests whether a port is open: nc -zv host port');
      if (!host || !port) throw new Fail('usage: nc -zv host port');
      r = this.resolve(host);
      if (r.fail) throw new Fail('nc: getaddrinfo for host "' + host + '" port ' + port + ': ' + (r.fail === 'nx' ? 'Name or service not known' : 'Temporary failure in name resolution'));
      state = this.reach(r.ip);
      if (r.ip === '127.0.0.1' || r.ip === '192.168.1.42') open = this.listening().map(function (l) { return l.port; });
      else {
        if (state !== 'ok') throw new Fail('nc: connect to ' + host + ' (' + r.ip + ') port ' + port + ' (tcp) ' + (state === 'nonet' ? 'failed: Network is unreachable' : 'timed out: Operation now in progress'));
        h = this.hostByIp(r.ip); open = !h ? (has(self.net.dns, r.ip) ? [53] : []) : (h.ports || []).concat(h.web ? [80] : [], h.web && h.web.https ? [443] : [], h.ssh ? [22] : []);
      }
      if (open.indexOf(port) < 0) throw new Fail('nc: connect to ' + host + ' (' + r.ip + ') port ' + port + ' (tcp) failed: Connection refused');
      return 'Connection to ' + host + ' (' + r.ip + ') ' + port + ' port [tcp/' + (names[port] || '*') + '] succeeded!\n';
    },
  });

