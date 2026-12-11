  /* ── commands: tests inside scripts, archives, timed jobs and logs ── */
  Object.assign(CMDS, {
    '[': function (args, stdin, res, name) {
      var self = this, a = args.slice(), end = name === '[[' ? ']]' : ']', not = false, r, n;
      var num = function (x) { if (!/^\s*-?\d+\s*$/.test(x)) throw new Fail('bash: ' + name + ': ' + x + ': integer expression expected', 2); return parseInt(x, 10); };
      if (name !== 'test') { if (a[a.length - 1] !== end) throw new Fail('bash: ' + name + ': missing `' + end + '\'', 2); a.pop(); }
      while (a[0] === '!') { not = !not; a.shift(); }
      if (a.length === 0) r = false;
      else if (a.length === 1) r = a[0] !== '';
      else if (a.length === 2) {
        n = /^-[edfrwxs]$/.test(a[0]) ? this.node(a[1]) : null;
        if (a[0] === '-z') r = a[1] === '';
        else if (a[0] === '-n') r = a[1] !== '';
        else if (a[0] === '-e') r = !!n;
        else if (a[0] === '-f') r = !!n && n.t === 'f';
        else if (a[0] === '-d') r = !!n && n.t === 'd';
        else if (a[0] === '-s') r = !!n && n.t === 'f' && n.data !== '';
        else if (a[0] === '-r') r = !!n && self.can(n, 'r');
        else if (a[0] === '-w') r = !!n && self.can(n, 'w');
        else if (a[0] === '-x') r = !!n && self.can(n, 'x');
        else throw new Fail('bash: ' + name + ': ' + a[0] + ': unary operator expected', 2);
      } else if (a.length === 3) {
        if (a[1] === '=' || a[1] === '==') r = a[0] === a[2];
        else if (a[1] === '!=') r = a[0] !== a[2];
        else if (a[1] === '-eq') r = num(a[0]) === num(a[2]);
        else if (a[1] === '-ne') r = num(a[0]) !== num(a[2]);
        else if (a[1] === '-lt') r = num(a[0]) < num(a[2]);
        else if (a[1] === '-le') r = num(a[0]) <= num(a[2]);
        else if (a[1] === '-gt') r = num(a[0]) > num(a[2]);
        else if (a[1] === '-ge') r = num(a[0]) >= num(a[2]);
        else throw new Fail('bash: ' + name + ': ' + a[1] + ': binary operator expected', 2);
      } else throw new Fail('bash: ' + name + ': too many arguments', 2);
      if (r === not) throw new Fail('', 1);
      return '';
    },
    read: function (args, stdin) {
      var self = this, names = args.filter(function (a) { return a !== '-r'; }), line, parts, sep = has(this.env, 'IFS') && this.env.IFS !== '' ? new RegExp('[' + rx(this.env.IFS) + ']') : /\s+/;
      if (stdin !== null && stdin !== undefined) line = lines(stdin)[0];
      else if (this.inq) line = this.inq.shift();
      else throw new Fail('bash: read: nobody is there to type on this practice machine. Feed it a file instead: while read line; do echo "$line"; done < notes.txt');
      if (!names.length) names = ['REPLY'];
      if (line === undefined) { names.forEach(function (n) { self.env[n] = ''; }); throw new Fail('', 1); }
      if (names.length === 1) { this.env[names[0]] = line.trim(); return ''; }
      parts = line.trim().split(sep);
      names.forEach(function (n, k) { self.env[n] = k < names.length - 1 ? (parts[k] || '') : parts.slice(k).join(has(self.env, 'IFS') && self.env.IFS ? self.env.IFS.charAt(0) : ' '); });
      return '';
    },
    'break': function (args, stdin, res, name) { if (!this.loops) throw new Fail('bash: ' + name + ': only meaningful in a `for\', `while\', or `until\' loop', 0); this.flow = { t: name }; return ''; },
    basename: function (args) { if (!args.length) throw new Fail('basename: missing operand'); var b = args[0].replace(/\/+$/, '').split('/').pop(); if (args[1] && b !== args[1] && b.slice(-args[1].length) === args[1]) b = b.slice(0, -args[1].length); return b + '\n'; },
    dirname: function (args) { if (!args.length) throw new Fail('dirname: missing operand'); var p = args[0].replace(/\/+$/, ''), i = p.lastIndexOf('/'); return (i < 0 ? '.' : i === 0 ? '/' : p.slice(0, i)) + '\n'; },
    tar: function (args, stdin, res) {
      var self = this, a = args.slice(), f = {}, file, dir = null, rest = [], first = true, x, entries = [], n, out = [], base, at, d;
      if (!a.length) throw new Fail('tar: say what to do: -c to create, -t to list or -x to extract\nTry \'man tar\' for more information.', 2);
      while (a.length) {
        x = a.shift();
        if (first || (x.charAt(0) === '-' && x.length > 1)) x.replace(/^-/, '').split('').forEach(function (c) { if (c === 'f') file = a.shift(); else if (c === 'C') dir = a.shift(); else if ('cxtzv'.indexOf(c) >= 0) f[c] = 1; else throw new Fail("tar: invalid option -- '" + c + "'\nTry 'man tar' for more information.", 2); });
        else rest.push(x);
        first = false;
      }
      if (!f.c && !f.x && !f.t) throw new Fail('tar: say what to do: -c to create, -t to list or -x to extract', 2);
      if (file === undefined) throw new Fail('tar: give the archive’s name after -f, as in: tar -czf backup.tar.gz documents', 2);
      if (f.c) {
        if (!rest.length) throw new Fail('tar: Cowardly refusing to create an empty archive', 2);
        this.writable(file, 'tar');
        var fileAt = this.abs(file), here = this.cwd;                                    // -C: the names that follow are found in that folder; the archive itself is still named from here
        if (dir !== null) { var cd = this.get(dir, 'tar', dir + ': Cannot open'); if (cd.t !== 'd') throw new Fail('tar: ' + dir + ': Cannot open: Not a directory', 2); this.cwd = this.abs(dir); }
        try { rest.forEach(function (p) {
          var shown = p.replace(/\/+$/, '');
          if (shown.charAt(0) === '/') { res.err.push("tar: Removing leading `/' from member names"); shown = shown.replace(/^\/+/, ''); }
          (function walk(node, path, real) {
            if (real === fileAt) return;                                                // an archive never swallows itself
            if (node.t === 'f' && !self.can(node, 'r')) { res.err.push('tar: ' + path + ': Cannot open: Permission denied'); res.code = 2; return; }
            entries.push(node.t === 'd' ? { p: path, t: 'd', m: node.mode } : { p: path, t: 'f', m: node.mode, d: node.data });
            if (node.t === 'd') keys(node.kids).forEach(function (k) { walk(node.kids[k], path + '/' + k, real + '/' + k); });
          })(self.get(p, 'tar', p + ': Cannot stat'), shown, self.abs(p));
        }); } finally { this.cwd = here; }
        this.write(file, TAR + (f.z ? 'z' : '-') + b64enc(JSON.stringify(entries)) + '\n', false, 'tar');
        return f.v ? unlines(entries.map(function (e) { return e.p + (e.t === 'd' ? '/' : ''); })) : '';
      }
      n = this.get(file, 'tar', file + ': Cannot open');
      if (n.t !== 'f' || n.data.indexOf(TAR) !== 0) throw new Fail('tar: This does not look like a tar archive\ntar: Exiting with failure status due to previous errors', 2);
      try { entries = JSON.parse(b64dec(n.data.slice(TAR.length + 1).trim())); } catch (e) { throw new Fail('tar: Unexpected EOF in archive', 2); }
      if (rest.length) entries = entries.filter(function (e) { return rest.some(function (r) { r = r.replace(/\/+$/, ''); return e.p === r || e.p.indexOf(r + '/') === 0; }); });
      if (f.t) return unlines(entries.map(function (e) { return e.p + (e.t === 'd' ? '/' : ''); }));
      base = dir === null ? this.cwd : this.abs(dir);
      d = this.get(base, 'tar', (dir === null ? '.' : dir) + ': Cannot open');
      if (d.t !== 'd') throw new Fail('tar: ' + dir + ': Cannot open: Not a directory', 2);
      entries.forEach(function (e) {
        var to = base + '/' + e.p, parts = e.p.split('/'), k, p = base, node;
        for (k = 0; k < parts.length - (e.t === 'd' ? 0 : 1); k++) {                    // make the folders on the way
          p += '/' + parts[k]; node = self.node(p);
          if (node) continue;
          at = self.parent(p); node = self.node(at.dir);
          if (!self.can(node, 'w')) throw new Fail('tar: ' + e.p + ': Cannot mkdir: Permission denied', 2);
          node.kids[at.name] = D({}, e.t === 'd' && k === parts.length - 1 ? e.m : 493, self.su ? 'root' : USER); node.kids[at.name].mt = NOW;
        }
        if (e.t === 'f') { self.write(to, e.d, false, 'tar'); self.node(to).mode = e.m; }
        if (f.v) out.push(e.p + (e.t === 'd' ? '/' : ''));
      });
      return unlines(out);
    },
    crontab: function (args, stdin) {
      var self = this, user = this.su ? 'root' : USER, dir = this.node('/var/spool/cron/crontabs'), o = parse(args, 'crontab', 'lre', 'u'), text, bad = null, src;
      var limits = [[0, 59, 'minute'], [0, 23, 'hour'], [1, 31, 'day-of-month'], [1, 12, 'month'], [0, 7, 'day-of-week']];
      var okField = function (f, lo, hi, names) { return f.split(',').every(function (part) { var m = /^(\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/.exec(part); if (!m) return names && /^[A-Za-z]{3}$/.test(part); if (m[2] !== undefined && (+m[2] < lo || +m[2] > hi)) return false; if (m[3] !== undefined && (+m[3] < lo || +m[3] > hi || +m[3] < +m[2])) return false; return m[4] === undefined || +m[4] >= 1; }); };
      if (!dir) throw new Fail('crontab: the cron folder is missing from this machine');
      if (o.f.u) { if (!this.su && o.f.u !== USER) throw new Fail('must be privileged to use -u'); user = o.f.u; }
      if (o.f.e) throw new Fail('crontab: there’s no text editor on this practice machine. Put the jobs in a file, and load it: crontab jobs.txt');
      if (o.f.l) { if (!dir.kids[user]) throw new Fail('no crontab for ' + user); return dir.kids[user].data; }
      if (o.f.r) { if (!dir.kids[user]) throw new Fail('no crontab for ' + user); delete dir.kids[user]; return ''; }
      if (!o.rest.length) throw new Fail('crontab: usage: crontab file, crontab -l to list, crontab -r to remove');
      src = o.rest[0];
      text = src === '-' ? this.input([], stdin, 'crontab') : this.read(src, 'crontab');
      lines(text).forEach(function (l, k) {
        var p = l.trim().split(/\s+/), j;
        if (bad || !l.trim() || l.trim().charAt(0) === '#' || /^[A-Za-z_]\w*\s*=/.test(l.trim())) return;
        if (/^@(reboot|hourly|daily|midnight|weekly|monthly|yearly|annually)$/.test(p[0])) { if (p.length < 2) bad = [k + 1, 'command']; return; }
        for (j = 0; j < 5; j++) if (p[j] === undefined || !okField(p[j], limits[j][0], limits[j][1], j > 2)) { bad = [k + 1, limits[j][2]]; return; }
        if (p.length < 6) bad = [k + 1, 'command'];
      });
      if (bad) throw new Fail('"' + src + '":' + bad[0] + ': bad ' + bad[1] + '\nerrors in crontab file, can\'t install.');
      dir.kids[user] = F(text.replace(/\n*$/, '\n'), oct('600'), user, 'crontab'); dir.kids[user].mt = NOW;
      return '';
    },
    journalctl: function (args) {
      var a = args.slice(), since = null, until = null, grep = null, fmt = 'short', kern = false, ident = null, rest = [], x, i, self = this, n, ls = [];
      for (i = 0; i < a.length; i++) {                  // the options that take a value, read first: --since, --until, --grep, --output
        x = a[i];
        if (x === '--since' || x === '-S') since = a[++i]; else if (/^--since=/.test(x)) since = x.slice(8);
        else if (x === '--until' || x === '-U') until = a[++i]; else if (/^--until=/.test(x)) until = x.slice(8);
        else if (x === '--grep' || x === '-g') grep = a[++i]; else if (/^--grep=/.test(x)) grep = x.slice(7);
        else if (x === '-o' || x === '--output') fmt = a[++i]; else if (/^--output=/.test(x)) fmt = x.slice(9);
        else if (x === '-k' || x === '--dmesg') kern = true;
        else if (x === '-t' || x === '--identifier') ident = a[++i];
        else if (x === '-b' || x === '--boot') continue;
        else rest.push(x);
      }
      var o = parse(rest, 'journalctl', 'rfxe', 'un', { '--no-pager': 'x' }), unit = (o.f.u || '').replace(/\.service$/, ''), tag = unit === 'ssh' ? 'sshd' : unit;
      var when = function (l) { var m = /^(\w{3}) ([ \d]\d) (\d\d):(\d\d):(\d\d)/.exec(l); return m ? ((m[1] === 'Dec' ? +m[2] - 6 : -40) * 86400) + +m[3] * 3600 + +m[4] * 60 + +m[5] : null; };
      var stampOf = function (t) {                       // --since and --until: today, yesterday, a time today, a date and time, or so long ago
        var m, v = String(t).trim();
        if (v === 'today') return 0; if (v === 'yesterday') return -86400; if (v === 'now') return 37800; if (v === 'tomorrow') return 86400;
        if ((m = /^(\d\d?):(\d\d)(?::(\d\d))?$/.exec(v))) return +m[1] * 3600 + +m[2] * 60 + +(m[3] || 0);
        if ((m = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d?):(\d\d)(?::(\d\d))?)?$/.exec(v))) return Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) - Date.UTC(2026, 11, 6)) / 1000);
        if ((m = /^-?(\d+)\s*(h|hours?|min|minutes?|m|s|sec|seconds?|d|days?)(\s+ago)?$/.exec(v)) && (m[3] || v.charAt(0) === '-')) return 37800 - +m[1] * (/^h/.test(m[2]) ? 3600 : /^d/.test(m[2]) ? 86400 : /^s/.test(m[2]) ? 1 : 60);
        throw new Fail('Failed to parse timestamp: ' + v, 1);
      };
      var msg = function (l) { var m = /^\w{3} [ \d]\d \d\d:\d\d:\d\d \S+ [^:]+: ([\s\S]*)$/.exec(l); return m ? m[1] : l; };
      var mark = function (l) { var k = l.indexOf('\u0003'); return k < 0 ? null : l.slice(k + 1); }, bare = function (l) { return l.replace(/\u0003.*$/, ''); };
      var lo = since === null ? null : stampOf(since), hi = until === null ? null : stampOf(until), re = null;
      if (o.f.f) throw new Fail('journalctl: following a log as it grows isn’t available on this practice machine');
      if (grep !== null) { try { re = new RegExp(grep, /[A-Z]/.test(grep) ? '' : 'i'); } catch (e) { throw new Fail('Failed to compile pattern "' + grep + '"', 1); } }
      ['/var/log/syslog', '/var/log/auth.log'].forEach(function (p) { var node = self.node(p); if (node && self.can(node, 'r')) ls = ls.concat(lines(node.data)); });
      ls.sort(function (a, b) { return a.slice(0, 15) < b.slice(0, 15) ? -1 : a.slice(0, 15) > b.slice(0, 15) ? 1 : 0; });
      ls = ls.concat(this.journal);
      if (unit) ls = ls.filter(function (l) { var k = mark(l); if (k !== null) return k === unit; return new RegExp(' ' + rx(tag) + '(\\[\\d+\\])?:').test(l) || (l.indexOf(' systemd[1]: ') > 0 && l.indexOf(' ' + unit + (/\.timer$/.test(unit) ? '' : '.service')) > 0); });
      if (kern) ls = ls.filter(function (l) { return / kernel: /.test(l); });
      if (ident !== null) ls = ls.filter(function (l) { return new RegExp('^\\w{3} [ \\d]\\d \\S+ \\S+ ' + rx(ident) + '(\\[\\d+\\])?:').test(l); });
      if (lo !== null || hi !== null) ls = ls.filter(function (l) { var t = when(l); return t !== null && (lo === null || t >= lo) && (hi === null || t <= hi); });
      if (re) ls = ls.filter(function (l) { return re.test(msg(bare(l))); });
      if (o.f.n !== undefined) { n = parseInt(o.f.n, 10); if (isNaN(n)) throw new Fail('journalctl: -n needs a number of lines'); ls = n > 0 ? ls.slice(-n) : []; }
      if (o.f.r) ls.reverse();
      ls = ls.map(bare);
      // journalctl writes the day with a nought in front (Dec 06), where the old log files have a space (Dec  6)
      if (fmt === 'cat') ls = ls.map(msg); else if (fmt === 'short') ls = ls.map(function (l) { return l.replace(/^(\w{3}) +(\d) /, '$1 0$2 '); }); else throw new Fail('journalctl: on this practice machine, the ways of showing entries are -o short (the usual) and -o cat (the messages alone)', 1);
      return ls.length ? unlines(ls) : '-- No entries --\n';
    },
  });

