  /* ── commands: the shell’s own words for scripts, links, comparing files, and jobs in the background ── */
  var runLines = function (sim, text) {                  // run a file's lines in this very shell, as source does
    var out = [];
    if (++sim.depth > 6) { sim.depth--; throw new Fail('bash: files are sourcing each other too deeply'); }
    try { chunks(lines(text)).some(function (c) { var o = sim.exec(c.join('\n')); sim.hist.pop(); if (o !== '') out.push(o); return !!sim.flow; }); } finally { sim.depth--; }
    return out.length ? out.join('\n') + '\n' : '';
  };
  /* The lines two files share, in order: the longest run of them. Everything else is what diff reports. */
  var common = function (a, b) {
    var n = a.length, m = b.length, t = [], i, j, pairs = [];
    for (i = 0; i <= n; i++) { t.push([]); for (j = 0; j <= m; j++) t[i].push(0); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    i = 0; j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
    return pairs;
  };
  var SIGNALS = { HUP: 1, INT: 2, KILL: 9, TERM: 15, STOP: 19, CONT: 18 };
  // a job's line: + marks the current job (the newest), - the one before it, and a space any older one, as bash marks them
  var jobMark = function (k, n) { return k === n - 1 ? '+' : k === n - 2 ? '-' : ' '; };
  var jobLine = function (j, state, mark) { return '[' + j.id + ']' + mark + '  ' + padR(state, 24) + j.cmd + (state === 'Running' ? ' &' : ''); };
  Object.assign(CMDS, {
    local: function (args) {
      var self = this;
      if (!this.locals) throw new Fail('bash: local: can only be used in a function');
      args.forEach(function (a) {
        var m = /^([A-Za-z_]\w*)(?:=([\s\S]*))?$/.exec(a);
        if (!m) throw new Fail("bash: local: `" + a + "': not a valid identifier");
        if (!has(self.locals, m[1])) self.locals[m[1]] = has(self.env, m[1]) ? self.env[m[1]] : undefined;
        self.env[m[1]] = m[2] === undefined ? '' : m[2];
      });
      return '';
    },
    'return': function (args) {
      var c = args[0] === undefined ? this.status : parseInt(args[0], 10);
      if (!this.locals) throw new Fail('bash: return: can only `return\' from a function');
      if (isNaN(c)) throw new Fail('bash: return: ' + args[0] + ': numeric argument required', 2);
      this.flow = { t: 'return', code: c & 255 };
      return '';
    },
    /* getopts: one option at a time from the script's arguments, for a while loop with a case inside. OPTIND says which argument is next. */
    getopts: function (args, stdin, res) {
      var self = this, spec, name, list, silent, ind, arg, c, k, who = this.inScript ? (this.env[0] || 'bash') : 'bash';
      if (args.length < 2) throw new Fail('getopts: usage: getopts optstring name [arg ...]', 2);
      spec = args[0]; name = args[1]; list = args.length > 2 ? args.slice(2) : this.args; silent = spec.charAt(0) === ':'; if (silent) spec = spec.slice(1);
      if (!/^[A-Za-z_]\w*$/.test(name)) throw new Fail("bash: getopts: `" + name + "': not a valid identifier");
      ind = parseInt(this.env.OPTIND || '1', 10) || 1; delete this.env.OPTARG;
      var stop = function () { self.env[name] = '?'; self.optpos = 1; res.code = 1; return ''; };
      var step = function () { if (self.optpos >= arg.length - 1) { self.optpos = 1; ind++; } else self.optpos++; };
      if (ind > list.length) return stop();
      arg = list[ind - 1];
      if (this.optpos === 1 || this.optpos >= arg.length) {
        this.optpos = 1;
        if (arg === '--') { this.env.OPTIND = String(ind + 1); return stop(); }
        if (arg.charAt(0) !== '-' || arg === '-') return stop();
      }
      c = arg.charAt(this.optpos); k = c === ':' ? -1 : spec.indexOf(c);
      if (k < 0) {
        step(); this.env.OPTIND = String(ind); this.env[name] = '?';
        if (silent) this.env.OPTARG = c; else res.err.push(who + ': illegal option -- ' + c);
        return '';
      }
      if (spec.charAt(k + 1) === ':') {                    // this option takes a value: the rest of this word, or the next word
        if (this.optpos < arg.length - 1) { this.env.OPTARG = arg.slice(this.optpos + 1); this.optpos = 1; ind++; }
        else {
          this.optpos = 1; ind++;
          if (ind > list.length) {
            this.env.OPTIND = String(ind);
            if (silent) { this.env[name] = ':'; this.env.OPTARG = c; } else { this.env[name] = '?'; res.err.push(who + ': option requires an argument -- ' + c); }
            return '';
          }
          this.env.OPTARG = list[ind - 1]; ind++;
        }
        this.env.OPTIND = String(ind); this.env[name] = c; return '';
      }
      step(); this.env.OPTIND = String(ind); this.env[name] = c; return '';
    },
    /* trap 'commands' EXIT: commands to run as the script ends, however it ends. ERR runs them after any command that fails. */
    trap: function (args) {
      var self = this, cmd, out = [];
      if (!args.length || args[0] === '-p') return unlines(keys(this.traps).map(function (k) { return "trap -- '" + self.traps[k] + "' " + k; }));
      if (args.length < 2) throw new Fail('trap: usage: trap [-p] [command signal_spec ...]', 2);
      cmd = args[0];
      args.slice(1).forEach(function (sig) {
        var s = sig.toUpperCase().replace(/^SIG/, '');
        if (s === '0') s = 'EXIT';
        if (!/^(EXIT|ERR|INT|TERM|HUP)$/.test(s)) throw new Fail('bash: trap: ' + sig + ': invalid signal specification');
        if (cmd === '-') delete self.traps[s]; else self.traps[s] = cmd;
      });
      return unlines(out);
    },
    /* mktemp: a new, empty file (or with -d a folder) under a name nobody else is using, and prints that name. */
    mktemp: function (args, stdin, res) {
      var dir = args.indexOf('-d') >= 0, rest = args.filter(function (a) { return a !== '-d'; }), tpl = rest[0] || '/tmp/tmp.XXXXXXXXXX', n = ++this.tmpn, path, x;
      var ABC = 'k3TfQ9pLx2Wm7Bt4Rc8Yn6Hv1Ds5Jg0';
      if (/^-/.test(tpl)) throw new Fail('mktemp: this practice machine knows mktemp, mktemp -d, and a name ending in X’s, such as mktemp /tmp/report.XXXXXX');
      if (!/XXX$/.test(tpl)) throw new Fail("mktemp: too few X's in template ‘" + tpl + "’");
      path = tpl.replace(/X+$/, function (m) { var s = ''; for (x = 0; x < m.length; x++) s += ABC.charAt((n * 11 + x * 7 + x * x * 3) % ABC.length); return s; });
      if (dir) CMDS.mkdir.call(this, [path], null, res); else this.write(path, '', false, 'mktemp');
      this.node(path).mode = dir ? oct('700') : oct('600');      // for its maker alone, whatever the umask: a scratch file can hold anything
      return path + '\n';
    },
    shift: function (args) {
      var self = this, n = args[0] === undefined ? 1 : parseInt(args[0], 10), old = this.args.length, i;
      if (isNaN(n) || n < 0) throw new Fail('bash: shift: ' + args[0] + ': numeric argument required');
      if (n > old) throw new Fail('', 1);
      this.args = this.args.slice(n);
      for (i = 1; i <= old; i++) delete this.env[i];
      this.args.forEach(function (a, k) { self.env[k + 1] = a; });
      return '';
    },
    set: function (args) {
      var self = this, i, a, on;
      for (i = 0; i < args.length; i++) {
        a = args[i]; on = a.charAt(0) === '-';
        if (!/^[-+][euxo]+$/.test(a)) throw new Fail('bash: set: this practice machine knows set -e, set -u, set -x and set -o pipefail (and + in place of - to switch one off)');
        a.slice(1).split('').forEach(function (c) {
          if (c !== 'o') { self.opts[c] = on; return; }
          if (args[i + 1] !== 'pipefail') throw new Fail('bash: set: -o is followed by pipefail on this practice machine');
          self.opts.pipefail = on; i++;
        });
      }
      return '';
    },
    source: function (args, stdin, res, name) {
      if (!args.length) throw new Fail('bash: ' + name + ': filename argument required', 2);
      return runLines(this, this.read(args[0], 'bash'));
    },
    alias: function (args) {
      var self = this, out = [];
      if (!args.length) return unlines(keys(this.alias).map(function (k) { return 'alias ' + k + "='" + self.alias[k] + "'"; }));
      args.forEach(function (a) {
        var m = /^([^=\s]+)=([\s\S]*)$/.exec(a);
        if (m) { self.alias[m[1]] = m[2]; return; }
        if (!has(self.alias, a)) throw new Fail('bash: alias: ' + a + ': not found');
        out.push('alias ' + a + "='" + self.alias[a] + "'");
      });
      return unlines(out);
    },
    unalias: function (args) {
      var self = this;
      args.forEach(function (a) { if (!has(self.alias, a)) throw new Fail('bash: unalias: ' + a + ': not found'); delete self.alias[a]; });
      return '';
    },
    type: function (args, stdin, res) {
      var self = this, out = [];
      args.forEach(function (a) {
        var p;
        if (has(self.alias, a)) out.push(a + " is aliased to `" + self.alias[a] + "'");
        else if (has(self.funcs, a)) out.push(a + ' is a function');
        else if (/^(cd|echo|export|unset|read|local|return|shift|set|source|alias|unalias|type|exit|break|continue|jobs|wait|true|false)$/.test(a)) out.push(a + ' is a shell builtin');
        else if (CMDS[a] && a !== 'sim' && !(OPTIONAL[a] && !self.pkgs[OPTIONAL[a]])) out.push(a + ' is /usr/bin/' + a);
        else if ((p = self.onPath(a))) out.push(a + ' is ' + p);
        else { res.err.push('bash: type: ' + a + ': not found'); res.code = 1; }
      });
      return unlines(out);
    },
    xargs: function (args, stdin, res) {
      var self = this, n = 0, slot = null, words, out = '', i, batch;
      while (args.length && args[0].charAt(0) === '-') {
        if (args[0] === '-n') { n = parseInt(args[1], 10); if (!(n > 0)) throw new Fail('xargs: -n needs a number, such as -n 1'); args = args.slice(2); }
        else if (/^-n\d+$/.test(args[0])) { n = parseInt(args[0].slice(2), 10); args = args.slice(1); }
        else if (args[0] === '-I') { slot = args[1]; if (!slot) throw new Fail('xargs: -I needs a placeholder, such as -I {}'); args = args.slice(2); }
        else if (args[0] === '-r' || args[0] === '-0' || args[0] === '-t') args = args.slice(1);
        else throw new Fail("xargs: this practice machine knows -n and -I");
      }
      if (!args.length) args = ['echo'];
      // with -I each line is one item; without it, every word is
      words = slot ? lines(stdin || '').filter(function (l) { return l.trim() !== ''; }) : String(stdin || '').split(/\s+/).filter(Boolean);
      if (!words.length) return '';
      var go = function (argv) {
        var r = { out: '', err: [], code: 0, piped: true };
        try { out += self.run(argv, null, r) || ''; } catch (e) { if (!(e instanceof Fail)) throw e; if (e.msg) res.err.push(e.msg); r.code = e.code || 1; }
        res.err = res.err.concat(r.err); if (r.code) res.code = 123;
      };
      if (slot) words.forEach(function (w) { go(args.map(function (a) { return a.split(slot).join(w); })); });
      else for (i = 0; i < words.length; i += (n || words.length)) { batch = words.slice(i, i + (n || words.length)); go(args.concat(batch)); }
      return out;
    },
    ln: function (args) {
      var self = this, o = parse(args, 'ln', 'sfvn'), target, name, at, d, old, n;
      if (o.rest.length < 1) throw new Fail('ln: missing file operand');
      if (o.rest.length < 2) throw new Fail("ln: say what to call the link, after what it points at: ln -s target name");
      target = o.rest[0]; name = o.rest[1];
      n = this.node(name, !!o.f.n);                       // -n: if the name is already a link to a folder, replace the link instead of going inside
      if (n && n.t === 'd') name = name.replace(/\/$/, '') + '/' + target.replace(/\/$/, '').split('/').pop();     // into a folder: the link takes the target's own name
      at = this.parent(name); d = this.node(at.dir);
      if (!d || d.t !== 'd') throw new Fail("ln: failed to create " + (o.f.s ? 'symbolic ' : '') + "link '" + name + "': No such file or directory");
      if (!this.can(d, 'w')) throw new Fail("ln: failed to create " + (o.f.s ? 'symbolic ' : '') + "link '" + name + "': Permission denied");
      old = has(d.kids, at.name) ? d.kids[at.name] : null;
      if (old && !o.f.f) throw new Fail("ln: failed to create " + (o.f.s ? 'symbolic ' : '') + "link '" + name + "': File exists");
      if (old && old.t === 'd') throw new Fail("ln: '" + name + "': cannot overwrite directory");
      if (o.f.s) { d.kids[at.name] = LN(target, self.su ? 'root' : USER); return ''; }
      n = this.get(target, 'ln', "failed to access '" + target + "'");
      if (n.t === 'd') throw new Fail("ln: " + target + ": hard link not allowed for directory");
      d.kids[at.name] = n;                                // a hard link: a second name for the very same file
      return '';
    },
    readlink: function (args, stdin, res) {
      var self = this, out = [];
      if (!args.length) throw new Fail('readlink: missing operand');
      args.filter(function (a) { return a.charAt(0) !== '-'; }).forEach(function (p) { var n = self.node(p, true); if (n && n.t === 'l') out.push(args.indexOf('-f') >= 0 ? self.follow(p) : n.to); else res.code = 1; });
      return unlines(out);
    },
    diff: function (args, stdin, res) {
      var o = parse(args, 'diff', 'uq'), a, b, pairs, out = [], i = 0, j = 0, k, x, y, na, nb, range, shown;
      if (o.rest.length !== 2) throw new Fail('diff: give it two files to compare', 2);
      try { a = lines(this.read(o.rest[0], 'diff')); b = lines(this.read(o.rest[1], 'diff')); } catch (e) { if (e instanceof Fail) e.code = 2; throw e; }
      if (a.join('\n') === b.join('\n')) return '';
      res.code = 1;                                       // 1 means the files differ, which isn't an error
      if (o.f.q) return 'Files ' + o.rest[0] + ' and ' + o.rest[1] + ' differ\n';
      pairs = common(a, b).concat([[a.length, b.length]]);
      if (o.f.u) {                                        // one block, the whole of both files, as git shows changes
        out.push('--- ' + o.rest[0] + '\t' + stampOf(this.node(o.rest[0])), '+++ ' + o.rest[1] + '\t' + stampOf(this.node(o.rest[1])), '@@ -' + (a.length ? 1 : 0) + ',' + a.length + ' +' + (b.length ? 1 : 0) + ',' + b.length + ' @@');
        pairs.forEach(function (p) { while (i < p[0]) out.push('-' + a[i++]); while (j < p[1]) out.push('+' + b[j++]); if (i < a.length) { out.push(' ' + a[i]); i++; j++; } });
        return unlines(out);
      }
      range = function (from, n) { return n === 0 ? String(from) : n === 1 ? String(from + 1) : (from + 1) + ',' + (from + n); };
      for (k = 0; k < pairs.length; k++) {
        x = pairs[k][0]; y = pairs[k][1]; na = x - i; nb = y - j;
        if (na || nb) {
          shown = range(i, na) + (na && nb ? 'c' : na ? 'd' : 'a') + range(j, nb);
          out.push(shown);
          a.slice(i, x).forEach(function (l) { out.push('< ' + l); });
          if (na && nb) out.push('---');
          b.slice(j, y).forEach(function (l) { out.push('> ' + l); });
        }
        i = x + 1; j = y + 1;
      }
      return unlines(out);
    },
    jobs: function () {
      var self = this;
      return unlines(this.jobs.map(function (j, k) { return jobLine(j, 'Running', jobMark(k, self.jobs.length)); }));
    },
    wait: function () {
      var self = this, out = this.jobs.map(function (j, k) { return jobLine(j, 'Done', jobMark(k, self.jobs.length)); });
      this.procs = this.procs.filter(function (p) { return !p.job; }); this.jobs = [];
      return unlines(out);
    },
    fg: function () {
      if (!this.jobs.length) throw new Fail('bash: fg: current: no such job');
      throw new Fail('bash: fg: this practice terminal can’t hand the screen over to a job. On a real one, fg brings it back to the front, and Ctrl+C then stops it. Here, stop it with kill %' + this.jobs[this.jobs.length - 1].id);
    },
    bg: function () { if (!this.jobs.length) throw new Fail('bash: bg: current: no such job'); return ''; },
    nohup: function (args, stdin, res) {
      if (!args.length) throw new Fail('nohup: missing operand');
      this.pend.push("nohup: ignoring input and appending output to 'nohup.out'");
      this.write('nohup.out', this.run(args, stdin, res) || '', true, 'nohup');
      return '';
    },
    command: function (args, stdin, res) {
      if (args[0] === '-v') { var p = args[1] && (has(this.funcs, args[1]) || has(this.alias, args[1]) ? args[1] : CMDS[args[1]] && args[1] !== 'sim' ? '/usr/bin/' + args[1] : this.onPath(args[1])); if (!p) throw new Fail('', 1); return p + '\n'; }
      if (!args.length) return '';
      return this.run(args, stdin, res);
    }
  });
  CMDS['.'] = CMDS.source;

