  /* ── the commands ── */
  /* Each group of commands is added to this table by its own file. A command is handed its arguments, what was piped in, and a place to leave an exit code. */
  var CMDS = {};
  /* ── commands: files and folders ── */
  Object.assign(CMDS, {
    pwd: function () { return this.cwd + '\n'; },
    cd: function (args) {
      var to = args[0] === undefined ? HOME : args[0] === '-' ? (this.env.OLDPWD || this.cwd) : args[0], n = this.get(to, 'bash: cd');
      if (n.t !== 'd') throw new Fail('bash: cd: ' + to + ': Not a directory');
      if (!this.can(n, 'x')) throw new Fail('bash: cd: ' + to + ': Permission denied');
      this.env.OLDPWD = this.cwd; this.cwd = this.abs(to); this.env.PWD = this.cwd; return '';
    },
    ls: function (args, stdin, res) {
      var self = this, o = parse(args, 'ls', 'laARh1drSFtp', '', { '--all': 'a', '--recursive': 'R', '--human-readable': 'h', '--reverse': 'r' }), f = o.f, targets = o.rest.length ? o.rest : ['.'], out = [], files = [], dirs = [];
      var mark = function (name, n) { return !res.piped && !f['1'] && !f.l && n.t === 'd' ? name + '/' : name; };
      // columns are as wide as their widest entry, as on a real machine
      var longAll = function (pairs) {
        var size = function (n) { return String(f.h ? human(sizeOf(n)) : sizeOf(n)); }, w = [0, 0, 0, 0], kind = function (n) { return n.t === 'd' ? 'd' : n.t === 'l' ? 'l' : '-'; };
        // the number of links: 1 for a file, and for a folder 2 (its name, and its own .) and one more for each folder inside it, whose .. points back
        var links = function (n) { return n.t === 'd' ? 2 + keys(n.kids).filter(function (k) { return n.kids[k].t === 'd'; }).length : 1; };
        var plus = pairs.some(function (x) { return !!x[1].acl; });      // a + after the permissions: this one has an access list. The others get a space, to keep the columns
        pairs.forEach(function (x) { w[0] = Math.max(w[0], x[1].own.length); w[1] = Math.max(w[1], x[1].grp.length); w[2] = Math.max(w[2], size(x[1]).length); w[3] = Math.max(w[3], String(links(x[1])).length); });
        return pairs.map(function (x) { var n = x[1]; return kind(n) + rwx(n.mode) + (plus ? (n.acl ? '+' : ' ') : '') + ' ' + pad(links(n), w[3]) + ' ' + padR(n.own, w[0]) + ' ' + padR(n.grp, w[1]) + ' ' + pad(size(n), w[2]) + ' ' + when(n) + ' ' + x[0] + (n.t === 'l' ? ' -> ' + n.to : ''); });
      };
      var order = function (names, kids) { names = names.slice().sort(function (a, b) { var x = a.replace(/^\./, '').toLowerCase(), y = b.replace(/^\./, '').toLowerCase(); return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0; }); if (f.S) names.sort(function (a, b) { return sizeOf(kids[b]) - sizeOf(kids[a]); }); if (f.t) names.sort(function (a, b) { return ageOf(kids[a]) - ageOf(kids[b]); }); if (f.r) names.reverse(); return names; };
      var list = function (d, path) {
        var names = order(keys(d.kids).filter(function (k) { return f.a || f.A || k.charAt(0) !== '.'; }), d.kids), rows;
        if (!self.can(d, 'r')) throw new Fail("ls: cannot open directory '" + path + "': Permission denied");
        // total: the disk space the entries take, in blocks of 1 KiB, as a real ls -l counts it (with -h, in sizes people can read)
        if (f.l) { rows = (f.a ? [['.', d], ['..', self.node(self.abs(path) + '/..') || d]] : []).concat(names.map(function (k) { return [k, d.kids[k]]; })); return ['total ' + (function (b) { return f.h ? human(b) : b / 1024; })(rows.reduce(function (t, x) { return t + blocksOf(x[1]); }, 0))].concat(longAll(rows)); }
        rows = (f.a ? ['.', '..'] : []).concat(names.map(function (k) { return mark(k, d.kids[k]); }));
        return res.piped || f['1'] ? rows : cols(rows);
      };
      // ls -l on a link shows the link itself, not what it points at
      targets.forEach(function (t) { try { var n = self.get(t, 'ls', "cannot access '" + t + "'", (f.l || f.d) && !/\/$/.test(t)); (n.t === 'd' && !f.d ? dirs : files).push([t, n]); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 2; } });
      if (files.length) out = out.concat(f.l ? longAll(files) : res.piped || f['1'] ? files.map(function (x) { return x[0]; }) : cols(files.map(function (x) { return mark(x[0], x[1]); })));
      dirs.forEach(function (x, i) {
        var walk = function (path, d, first) {
          if (!first || files.length || dirs.length > 1 || f.R) { if (out.length) out.push(''); out.push(path + ':'); }
          out = out.concat(list(d, path));
          if (f.R) order(keys(d.kids).filter(function (k) { return d.kids[k].t === 'd' && (f.a || k.charAt(0) !== '.'); }), d.kids).forEach(function (k) { walk(path.replace(/\/$/, '') + '/' + k, d.kids[k], false); });
        };
        try { walk(x[0], x[1], i === 0 && !files.length); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 2; }
      });
      return unlines(out);
    },
    ll: function (args, stdin, res) { return CMDS.ls.call(this, ['-l'].concat(args), stdin, res); },
    cat: function (args, stdin, res) {
      var self = this, o = parse(args, 'cat', 'n'), text = '';
      if (!o.rest.length) text = this.input([], stdin, 'cat');
      o.rest.forEach(function (p) { try { text += self.read(p, 'cat'); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; } });
      return o.f.n ? unlines(lines(text).map(function (l, i) { return pad(i + 1, 6) + '  ' + l; })) : text;
    },
    // less and more show a file a page at a time on a real machine; here the whole of it. Their errors are in their own words.
    less: function (args, stdin, res, name) {
      var self = this, files = args.filter(function (a) { return a.charAt(0) !== '-'; }), text = '', more = name === 'more';
      if (!files.length) return this.input([], stdin, name || 'less');
      files.forEach(function (p) {
        var n = self.node(p);
        if (n && n.t === 'd') { res.err.push(more ? '\n*** ' + p + ': directory ***\n' : p + ' is a directory'); res.code = 1; return; }
        try { text += self.read(p, name || 'less'); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push((more ? 'more: cannot open ' : '') + e.msg.replace(/^[a-z]+: /, '')); res.code = 1; }
      });
      return text;
    },
    more: function (args, stdin, res) { return CMDS.less.call(this, args, stdin, res, 'more'); },
    echo: function (args) {
      var n = false, e = false, text;
      while (args.length && /^-[neE]+$/.test(args[0])) { if (args[0].indexOf('n') > 0) n = true; if (args[0].indexOf('e') > 0) e = true; args = args.slice(1); }
      text = args.join(' ');
      if (e) text = text.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\');
      return text + (n ? '' : '\n');
    },
    printf: function (args) {
      if (!args.length) throw new Fail('printf: usage: printf format [arguments]');
      var fmt = args[0].replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\\/g, '\\'), rest = args.slice(1), out = '', used;
      do { used = false; out += fmt.replace(/%[sd]/g, function () { used = true; return rest.length ? rest.shift() : ''; }).replace(/%%/g, '%'); } while (rest.length && used);
      return out;
    },
    mkdir: function (args, stdin, res) {
      var self = this, o = parse(args, 'mkdir', 'pv', 'm', { '--parents': 'p' });
      if (o.f.m !== undefined && !/^[0-7]{3,4}$/.test(o.f.m)) throw new Fail("mkdir: invalid mode '" + o.f.m + "'");
      if (!o.rest.length) throw new Fail('mkdir: missing operand');
      o.rest.forEach(function (p) {
        try {
          var parts = self.abs(p).split('/').filter(Boolean), n = self.root, i, made;
          for (i = 0; i < parts.length; i++) {
            if (n.t !== 'd') throw new Fail("mkdir: cannot create directory '" + p + "': Not a directory");
            if (has(n.kids, parts[i])) { if (i === parts.length - 1 && !o.f.p) throw new Fail("mkdir: cannot create directory '" + p + "': File exists"); n = n.kids[parts[i]]; continue; }
            if (i < parts.length - 1 && !o.f.p) throw new Fail("mkdir: cannot create directory '" + p + "': No such file or directory");
            if (!self.can(n, 'w')) throw new Fail("mkdir: cannot create directory '" + p + "': Permission denied");
            made = self.fresh(n, true); made = Object.assign(D({}, made.mode, made.own, made.grp), made.acl ? { acl: made.acl } : {}); made.mt = NOW; if (o.f.m !== undefined && i === parts.length - 1) made.mode = oct(o.f.m); n.kids[parts[i]] = made; n = made;
          }
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      return '';
    },
    touch: function (args, stdin, res) {
      var self = this;
      if (!args.length) throw new Fail('touch: missing file operand');
      args.forEach(function (p) { try { var n = self.node(p); if (n) { n.mt = NOW; delete n.age; } else self.write(p, '', false, 'touch: cannot touch'); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg.replace(/^touch: cannot touch: (.*?): /, "touch: cannot touch '$1': ")); res.code = 1; } });
      return '';
    },
    rmdir: function (args) {
      var self = this;
      if (!args.length) throw new Fail('rmdir: missing operand');
      args.forEach(function (p) {
        var n = self.get(p, 'rmdir', "failed to remove '" + p + "'"), at = self.parent(p), d = self.node(at.dir);
        if (n.t !== 'd') throw new Fail("rmdir: failed to remove '" + p + "': Not a directory");
        if (keys(n.kids).length) throw new Fail("rmdir: failed to remove '" + p + "': Directory not empty");
        if (!self.can(d, 'w')) throw new Fail("rmdir: failed to remove '" + p + "': Permission denied");
        delete d.kids[at.name];
      });
      return '';
    },
    rm: function (args, stdin, res) {
      var self = this, o = parse(args, 'rm', 'rRfiv', '', { '--recursive': 'r', '--force': 'f' }), rec = o.f.r || o.f.R;
      if (!o.rest.length) { if (o.f.f) return ''; throw new Fail('rm: missing operand'); }
      o.rest.forEach(function (p) {
        try {
          var a = self.abs(p), n = self.node(p, true), at = self.parent(p), d = self.node(at.dir);   // on a link, rm removes the link and leaves what it points at
          if (a === '/' || a === '/home' || a === '/etc' || a === '/usr' || a === '/var' || a === HOME) throw new Fail("rm: this practice machine won’t delete '" + p + "'. On a real one, that command could destroy everything, with no way back.");
          if (!n) { if (o.f.f) return; throw new Fail("rm: cannot remove '" + p + "': No such file or directory"); }
          if (n.t === 'd' && !rec) throw new Fail("rm: cannot remove '" + p + "': Is a directory");
          if (!self.can(d, 'w')) throw new Fail("rm: cannot remove '" + p + "': Permission denied");
          delete d.kids[at.name];
          if (self.cwd === a || self.cwd.indexOf(a + '/') === 0) { self.cwd = at.dir; self.env.PWD = self.cwd; }
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      return '';
    },
    cp: function (args, stdin, res, name) {
      var self = this, move = name === 'mv', o = parse(args, name, move ? 'fiv' : 'rRfivap', '', { '--recursive': 'r', '--preserve': 'p' }), rec = o.f.r || o.f.R || o.f.a || move, dst, dn, srcs;
      if (o.rest.length < 2) throw new Fail(name + ': missing ' + (o.rest.length ? "destination file operand after '" + o.rest[0] + "'" : 'file operand'));
      dst = o.rest[o.rest.length - 1]; srcs = o.rest.slice(0, -1); dn = this.node(dst);
      if (srcs.length > 1 && (!dn || dn.t !== 'd')) throw new Fail(name + ": target '" + dst + "' is not a directory");
      // -p and -a keep each file's time, and its owner too when root copies it
      var um = self.umask === 18 || o.f.p || o.f.a ? 0 : self.umask, clone = function (n) { var c = n.t === 'd' ? D({}, n.mode & ~um, self.me()) : n.t === 'l' ? LN(n.to, self.me()) : F(n.data, n.mode & ~um, self.me()); c.mt = NOW; if (o.f.p || o.f.a) { c.mt = n.mt; if (n.age !== undefined) c.age = n.age; if (self.su) c.own = n.own; } if (n.size !== undefined) c.size = n.size; if (n.t === 'd') keys(n.kids).forEach(function (k) { c.kids[k] = clone(n.kids[k]); }); return c; };
      srcs.forEach(function (src) {
        try {
          var verb = move ? 'cannot move' : 'cannot stat', n = self.get(src, name, verb + " '" + src + "'", move), sat = self.parent(src), sdir = self.node(sat.dir), to, tat, tdir;
          if (n.t === 'd' && !rec) { res.err.push("cp: -r not specified; omitting directory '" + src + "'"); res.code = 1; return; }
          if (n.t === 'f' && !move && !self.can(n, 'r')) throw new Fail("cp: cannot open '" + src + "' for reading: Permission denied");
          to = dn && dn.t === 'd' ? self.abs(dst) + '/' + sat.name : self.abs(dst); tat = self.parent(to); tdir = self.node(tat.dir);
          if (!tdir || tdir.t !== 'd') throw new Fail(name + ": cannot " + (move ? 'move' : 'create regular file') + " '" + dst + "': No such file or directory");
          if (to === self.abs(src)) throw new Fail(name + ": '" + src + "' and '" + dst + "' are the same file");
          if (n.t === 'd' && (to + '/').indexOf(self.abs(src) + '/') === 0) throw new Fail(name + ": cannot " + (move ? 'move' : 'copy') + " a directory, '" + src + "', into itself, '" + dst + "'");
          if (!self.can(tdir, 'w') || (move && !self.can(sdir, 'w'))) throw new Fail(name + ": cannot " + (move ? "move '" + src + "' to '" + dst + "'" : "create regular file '" + dst + "'") + ': Permission denied');
          if (move) { tdir.kids[tat.name] = n; delete sdir.kids[sat.name]; }
          else tdir.kids[tat.name] = clone(n);
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      return '';
    },
  });

