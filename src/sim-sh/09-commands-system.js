  /* ── commands: permissions, who you are, and odds and ends ── */
  Object.assign(CMDS, {
    chmod: function (args, stdin, res) {
      var self = this, o = parse(args.filter(function (a) { return !/^-[rwxugoa=+,-]*[rwxXst]/.test(a) || a === '-R'; }), 'chmod', 'Rv'), all = args.filter(function (a) { return a !== '-R' && a !== '-v'; }), spec = all[0], files = all.slice(1);
      if (spec === undefined) throw new Fail('chmod: missing operand');
      if (!files.length) throw new Fail("chmod: missing operand after '" + spec + "'");
      var apply = function (mode) {
        if (/^[0-7]{3,4}$/.test(spec)) return oct(spec);
        spec.split(',').forEach(function (part) {
          var m = /^([ugoa]*)([+\-=])([rwxXst]*)$/.exec(part), who, bits = 0, sp = 0;
          if (!m) throw new Fail("chmod: invalid mode: '" + spec + "'");
          who = m[1] || 'a';
          m[3].split('').forEach(function (b) {          // s: set-user-ID (u) or set-group-ID (g); t: the sticky bit
            if (b === 's') { if (/[ua]/.test(who)) sp |= 2048; if (/[ga]/.test(who)) sp |= 1024; return; }
            if (b === 't') { sp |= 512; return; }
            bits |= b === 'r' ? 4 : b === 'w' ? 2 : 1;
          });
          if (m[2] === '+') mode |= sp; else if (m[2] === '-') mode &= ~sp;
          [['u', 6], ['g', 3], ['o', 0]].forEach(function (w) { if (who.indexOf(w[0]) < 0 && who.indexOf('a') < 0) return; if (m[2] === '+') mode |= bits << w[1]; else if (m[2] === '-') mode &= ~(bits << w[1]); else mode = (mode & ~(7 << w[1])) | (bits << w[1]); });
        });
        return mode;
      };
      files.forEach(function (p) {
        try {
          var n = self.get(p, 'chmod', "cannot access '" + p + "'");
          (function walk(x) { if (!self.su && x.own !== USER) throw new Fail("chmod: changing permissions of '" + p + "': Operation not permitted"); x.mode = apply(x.mode); if (o.f.R && x.t === 'd') keys(x.kids).forEach(function (k) { walk(x.kids[k]); }); })(n);
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      return '';
    },
    chown: function (args) {
      var self = this, o = parse(args, 'chown', 'R'), spec = o.rest[0], files = o.rest.slice(1), who, a;
      if (!spec || !files.length) throw new Fail('chown: missing operand');
      who = spec.split(':'); a = this.acct();
      if (who[0] && !has(a.u, who[0])) throw new Fail("chown: invalid user: '" + spec + "'");
      if (who[1] && !has(a.g, who[1])) throw new Fail("chown: invalid group: '" + spec + "'");
      files.forEach(function (p) {
        var n = self.get(p, 'chown', "cannot access '" + p + "'");
        if (!self.su) throw new Fail("chown: changing ownership of '" + p + "': Operation not permitted");
        (function walk(x) { if (who[0]) x.own = who[0]; if (who[1]) x.grp = who[1]; if (o.f.R && x.t === 'd') keys(x.kids).forEach(function (k) { walk(x.kids[k]); }); })(n);
      });
      return '';
    },
    whoami: function () { return this.me() + '\n'; },
    id: function (args) {
      var a, name = args[0], u, gs, gname = function (gid) { return keys(a.g).filter(function (x) { return a.g[x].gid === gid; })[0] || String(gid); };
      if (name === undefined && this.as && !this.su) name = this.as.u;
      if (name === undefined) return this.su ? 'uid=0(root) gid=0(root) groups=0(root)\n' : 'uid=1000(sam) gid=1000(sam) groups=1000(sam),4(adm),27(sudo)\n';
      a = this.acct(); u = a.u[name];
      if (!u) throw new Fail('id: ‘' + name + '’: no such user');
      gs = [u.gid].concat(keys(a.g).filter(function (k) { return a.g[k].who.indexOf(name) >= 0 && a.g[k].gid !== u.gid; }).map(function (k) { return a.g[k].gid; }).sort(function (x, y) { return x - y; }));
      return 'uid=' + u.uid + '(' + name + ') gid=' + u.gid + '(' + gname(u.gid) + ') groups=' + gs.map(function (g) { return g + '(' + gname(g) + ')'; }).join(',') + '\n';
    },
    groups: function (args) {
      var a, name = args[0], u, gid2name;
      if (name === undefined && this.as && !this.su) return this.as.g.join(' ') + '\n';
      if (name === undefined) return (this.su ? 'root' : GROUPS.join(' ')) + '\n';
      a = this.acct(); u = a.u[name];
      if (!u) throw new Fail('groups: ‘' + name + '’: no such user');
      gid2name = keys(a.g).filter(function (k) { return a.g[k].gid === u.gid; })[0] || String(u.gid);
      return name + ' : ' + [gid2name].concat(keys(a.g).filter(function (k) { return a.g[k].who.indexOf(name) >= 0 && a.g[k].gid !== u.gid; }).sort(function (x, y) { return a.g[x].gid - a.g[y].gid; })).join(' ') + '\n';
    },
    hostname: function (args) { return (args[0] === '-I' ? '192.168.1.42' : HOST) + '\n'; },
    date: function (args) {
      var f = args[0], map = { Y: '2026', m: '12', d: '06', H: '10', M: '30', S: '00', F: '2026-12-06', T: '10:30:00', R: '10:30', A: 'Sunday', a: 'Sun', B: 'December', b: 'Dec', j: '340', s: '1796553000', u: '7', y: '26', e: ' 6', Z: 'GMT' };
      if (f === undefined) return 'Sun  6 Dec 10:30:00 GMT 2026\n';
      if (f.charAt(0) !== '+') throw new Fail("date: invalid date ‘" + f + "’\nTo choose the layout, start with a plus sign: date +%F");
      return f.slice(1).replace(/%(.)/g, function (all, c) { return has(map, c) ? map[c] : all; }) + '\n';
    },
    uptime: function () { return ' 10:30:00 up 3 days,  2:14,  1 user,  load average: 0.08, 0.05, 0.01\n'; },
    uname: function (args) { return (args[0] === '-a' ? 'Linux loop 6.8.0-45-generic #45-Ubuntu SMP x86_64 GNU/Linux' : args[0] === '-r' ? '6.8.0-45-generic' : 'Linux') + '\n'; },
    lsb_release: function () { return 'Distributor ID: Ubuntu\nDescription:    Ubuntu 24.04 LTS\nRelease:        24.04\nCodename:       noble\n'; },
    df: function (args) {                                  // the main disk's use is 45% unless a lesson has set it, with sim disk 92
      var pct = this.disk || 45, used = this.disk ? Math.round(98 * pct / 100) : 41, rest = args.filter(function (a) { return a.charAt(0) !== '-'; });
      var g = function (v) { return (v < 10 ? v.toFixed(1) : String(v)) + 'G'; };      // as df -h writes sizes: one decimal place below 10, so 9.0G
      var rows = [['/dev/sda1', '98G', g(used), g(this.disk ? 98 - used : 52), pct + '%', '/'], ['tmpfs', '3.9G', '0', '3.9G', '0%', '/tmp']];
      if (rest.length) rows = rows.filter(function (r) { return rest.some(function (p) { return p === r[5] || p === r[0] || (r[5] === '/' && p.charAt(0) === '/' && p.indexOf('/tmp') !== 0) || (r[5] === '/' && p.charAt(0) !== '/'); }); });
      return 'Filesystem      Size  Used Avail Use% Mounted on\n' + unlines(rows.map(function (r) { return padR(r[0], 16) + pad(r[1], 4) + pad(r[2], 6) + pad(r[3], 6) + pad(r[4], 5) + ' ' + r[5]; }));
    },
    free: function () { return '               total        used        free\nMem:           7.7Gi       2.1Gi       4.9Gi\nSwap:          2.0Gi          0B       2.0Gi\n'; },
    du: function (args, stdin, res) {
      var self = this, o = parse(args, 'du', 'shac'), t = o.rest.length ? o.rest : ['.'], out = [], grand = 0;
      // the space on the disk, counted in whole blocks of 4 KiB as on ext4, so a small file takes 4.0K; without -s, every folder inside is listed too, and with -a every file
      var show = function (b, p) { out.push((o.f.h ? human(b) : b / 1024) + '\t' + p); };
      var walk = function (n, p, top) {
        var sum;
        if (n.t !== 'd') { sum = blocksOf(n); if (top || (o.f.a && !o.f.s)) show(sum, p); return sum; }
        sum = 4096 + keys(n.kids).reduce(function (s, k) { return s + walk(n.kids[k], p.replace(/\/$/, '') + '/' + k, false); }, 0);
        if (top || !o.f.s) show(sum, p);
        return sum;
      };
      t.forEach(function (p) { try { grand += walk(self.get(p, 'du', "cannot access '" + p + "'"), p, true); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; } });
      if (o.f.c) show(grand, 'total');
      return unlines(out);
    },
    file: function (args) {
      var self = this;
      if (!args.length) throw new Fail('Usage: file FILE...');
      return unlines(args.map(function (p) { var n = self.get(p, 'file', p), kind = n.t === 'd' ? 'directory' : !n.data ? 'empty' : n.data.indexOf(TAR) === 0 ? (n.data.charAt(TAR.length) === 'z' ? 'gzip compressed data, from Unix' : 'POSIX tar archive (GNU)') : /^#!/.test(n.data) ? 'Bourne-Again shell script, ASCII text executable' : /\.(jpg|jpeg)$/i.test(p) ? 'JPEG image data' : /\.png$/i.test(p) ? 'PNG image data' : /\.html?$/i.test(p) ? 'HTML document, ASCII text' : /\.csv$/i.test(p) ? 'CSV text' : 'ASCII text'; return p + ': ' + kind; }));
    },
    which: function (args) { var self = this, out = []; args.forEach(function (a) { var p; if (CMDS[a] && a !== 'sim' && a !== 'cd' && !(OPTIONAL[a] && !self.pkgs[OPTIONAL[a]])) out.push('/usr/bin/' + a); else if ((p = self.onPath(a))) out.push(p); }); if (!out.length) throw new Fail('', 1); return unlines(out); },
    history: function () { return unlines(this.hist.map(function (h, i) { return pad(i + 1, 5) + '  ' + h; })); },
    clear: function () { this.cleared = true; return ''; },
    exit: function (args) { var c; if (!this.inScript) throw new Fail('exit: this practice terminal stays open'); c = args[0] === undefined ? this.status : parseInt(args[0], 10) || 0; this.flow = { t: 'exit', code: c }; if (c) throw new Fail('', c); return ''; },
    'true': function () { return ''; },
    'false': function () { throw new Fail('', 1); },
    sleep: function () { return ''; },
    seq: function (args) { var a = args.map(Number), from = a.length > 1 ? a[0] : 1, to = a.length > 1 ? a[a.length - 1] : a[0], out = [], i; if (!args.length || a.some(isNaN)) throw new Fail('seq: give it one or two numbers'); for (i = from; i <= to && out.length < 500; i++) out.push(i); return unlines(out); },
    env: function () { var self = this; return unlines(keys(this.exported).map(function (k) { return k + '=' + self.env[k]; })); },
    printenv: function (args) { var self = this; if (!args.length) return CMDS.env.call(this); return unlines(args.filter(function (k) { return has(self.exported, k); }).map(function (k) { return self.env[k]; })); },
    'export': function (args) { var self = this; args.forEach(function (a) { var m = /^([A-Za-z_]\w*)(?:=(.*))?$/.exec(a); if (!m) throw new Fail("bash: export: `" + a + "': not a valid identifier"); if (m[2] !== undefined) self.env[m[1]] = m[2]; if (!has(self.env, m[1])) self.env[m[1]] = ''; self.exported[m[1]] = 1; }); return ''; },
    unset: function (args) {
      var self = this;
      args.forEach(function (a) { var m = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(a); if (m) { if (has(self.arrays, m[1])) delete self.arrays[m[1]][self.arith(m[2])]; return; } delete self.env[a]; delete self.exported[a]; delete self.arrays[a]; });
      return '';
    },
    man: function (args) { if (!args.length) throw new Fail('What manual page do you want?\nFor example, try \'man ls\'.'); if (!MAN[args[0]]) throw new Fail('No manual entry for ' + args[0]); return MAN[args[0]] + '\n'; },
    help: function () { return 'This is a practice Linux machine. Some commands to try:\n' + cols(keys(MAN)).join('\n') + '\nType man and a command’s name to see what it does.\n'; },
    base64: function (args, stdin) { var o = parse(args, 'base64', 'd', '', { '--decode': 'd' }), text = this.input(o.rest, stdin, 'base64'); return o.f.d ? b64dec(text) : b64enc(text) + '\n'; },
    sha256sum: function (args, stdin, res) {
      var self = this, bad = 0, out = [];
      var quiet = args.filter(function (x) { return x === '--quiet' || x === '--status'; }), status = args.indexOf('--status') >= 0;
      args = args.filter(function (x) { return quiet.indexOf(x) < 0; });
      if (args[0] === '-c' || args[0] === '--check') {     // check files against a list of checksums made earlier
        if (!args[1]) throw new Fail('sha256sum: -c needs the file of checksums to check against');
        lines(this.read(args[1], 'sha256sum')).forEach(function (l) {
          var m = /^([0-9a-f]{64})\s+\*?(.+)$/.exec(l), n;
          if (!m) return;
          n = self.node(m[2]);
          if (!n || n.t !== 'f') { res.err.push('sha256sum: ' + m[2] + ': No such file or directory'); out.push(m[2] + ': FAILED open or read'); bad++; return; }
          if (sha256(n.data) === m[1]) out.push(m[2] + ': OK'); else { out.push(m[2] + ': FAILED'); bad++; }
        });
        if (quiet.length) out = out.filter(function (l) { return !/: OK$/.test(l); });      // --quiet: only the failures; --status: nothing at all, just the exit code
        if (status) { if (bad) res.code = 1; res.err = []; return ''; }
        if (bad) { res.code = 1; bad = 'sha256sum: WARNING: ' + bad + ' computed checksum' + (bad === 1 ? '' : 's') + ' did NOT match'; if (res.piped) res.err.push(bad); else out.push(bad); }      // the warning is a message, so it stays out of a pipe; on the screen it comes last, as on a real machine
        return unlines(out);
      }
      if (!args.length) return sha256(this.input([], stdin, 'sha256sum')) + '  -\n';
      return unlines(args.map(function (p) { return sha256(self.read(p, 'sha256sum')) + '  ' + p; }));
    },
    md5sum: function () { throw new Fail('md5sum: this practice machine doesn’t have it. MD5 is broken for security work anyway: use sha256sum.'); },
    nano: function (args, stdin, res, name) { throw new Fail(name + ': there’s no text editor on this practice machine. Write a file with echo and >, like this: echo "some text" > file.txt'); },
    ssh: function () { throw new Fail('ssh: this practice machine can’t open a session on another computer'); },
    shutdown: function (args, stdin, res, name) { throw new Fail(name + ': this practice machine stays on'); },
    passwd: function (args, stdin, res, name) { throw new Fail(name + ': changing accounts isn’t available on this practice machine'); },
    tree: function (args) {
      var self = this, start = args.filter(function (a) { return a.charAt(0) !== '-'; })[0] || '.', n = this.get(start, 'tree', start), out = [start], nd = 0, nf = 0;
      (function walk(d, prefix) { var ks = keys(d.kids).filter(function (k) { return k.charAt(0) !== '.'; }); ks.forEach(function (k, i) { var last = i === ks.length - 1, c = d.kids[k]; out.push(prefix + (last ? '└── ' : '├── ') + k); if (c.t === 'd') { nd++; walk(c, prefix + (last ? '    ' : '│   ')); } else nf++; }); })(n, '');
      if (out.length > 1) nd++;      // tree 2.1.1, as on Ubuntu 24.04, counts the folder it started from too, unless that folder is empty
      out.push(''); out.push(nd + (nd === 1 ? ' directory, ' : ' directories, ') + nf + (nf === 1 ? ' file' : ' files'));
      return unlines(out);
    },
    cowsay: function (args, stdin) { var t = args.length ? args.join(' ') : norm(this.input([], stdin, 'cowsay')), bar = new Array(t.length + 3).join('-'); return ' ' + bar.replace(/-/g, '_') + '\n< ' + t + ' >\n ' + bar + '\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n'; },
  });

