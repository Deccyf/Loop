  /* ── commands: reading and reshaping text ── */
  Object.assign(CMDS, {
    head: function (args, stdin, res, name) {
      var n = 10, files = [], i, a, tail = name === 'tail', all, from = false, but = false;
      for (i = 0; i < args.length; i++) {
        a = args[i];
        if (/^-\d+$/.test(a)) n = +a.slice(1);
        // tail -n +3 starts at line 3; head -n -3 stops 3 lines short of the end
        else if (a === '-n') { a = String(args[++i]); n = parseInt(a, 10); if (isNaN(n)) throw new Fail(name + ': -n needs a number after it'); from = tail && a.charAt(0) === '+'; but = !tail && a.charAt(0) === '-'; n = Math.abs(n); }
        else if (tail && /^\+\d+$/.test(a)) { n = +a.slice(1); from = true; }
        else if (/^-n\d+$/.test(a)) n = +a.slice(2);
        else if (a === '-f') throw new Fail('tail: following a file with -f isn’t available on this practice machine');
        else if (a.charAt(0) === '-' && a.length > 1) throw new Fail(name + ": invalid option -- '" + a.charAt(1) + "'", 2);
        else files.push(a);
      }
      var self = this, out = [], heads = 0, pick = function (all) { return from ? all.slice(Math.max(0, n - 1)) : but ? all.slice(0, Math.max(0, all.length - n)) : tail ? all.slice(Math.max(0, all.length - n)) : all.slice(0, n); };
      if (!files.length) return unlines(pick(lines(this.input(files, stdin, name))));
      // more than one file: each gets a heading, ==> name <==, with a blank line before every heading but the first, as GNU head and tail do
      files.forEach(function (p) {
        var nd = self.node(p), text;
        if (nd && nd.t === 'd') { if (files.length > 1) { if (heads++) out.push(''); out.push('==> ' + p + ' <=='); } res.err.push(name + ": error reading '" + p + "': Is a directory"); res.code = 1; return; }
        try { text = self.read(p, name); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(name + ": cannot open '" + p + "' for reading: " + e.msg.replace(/^.*: /, '')); res.code = 1; return; }
        if (files.length > 1) { if (heads++) out.push(''); out.push('==> ' + p + ' <=='); }
        out = out.concat(pick(lines(text)));
      });
      return unlines(out);
    },
    wc: function (args, stdin, res) {
      var self = this, o = parse(args, 'wc', 'lwcm'), f = o.f, any = f.l || f.w || f.c || f.m, rows = [], tot = [0, 0, 0], got = [], bytes = 0, width;
      var count = function (text) { var c = [(String(text).match(/\n/g) || []).length, text.split(/\s+/).filter(Boolean).length, utf8(text).length]; tot = tot.map(function (t, i) { return t + c[i]; }); return c; };
      var many = ((!any || f.l) ? 1 : 0) + ((!any || f.w) ? 1 : 0) + ((!any || f.c || f.m) ? 1 : 0);
      // GNU wc's columns: as wide as the total size of the files it read has digits, at least 7 for input from a pipe, and no padding at all for one count of one thing
      var fmt = function (c, label) { var show = []; if (!any || f.l) show.push(c[0]); if (!any || f.w) show.push(c[1]); if (!any || f.c || f.m) show.push(c[2]); return show.map(function (x) { return pad(x, width); }).join(' ') + (label ? ' ' + label : ''); };
      if (!o.rest.length) { width = many > 1 ? 7 : 1; return fmt(count(this.input([], stdin, 'wc')), '') + '\n'; }
      o.rest.forEach(function (p) { try { var text = self.read(p, 'wc'); got.push([count(text), p]); bytes += utf8(text).length; } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; } });      // a file that can't be read is reported, and the rest are still counted
      width = o.rest.length === 1 && many === 1 ? 1 : String(bytes).length;
      got.forEach(function (g) { rows.push(fmt(g[0], g[1])); });
      if (o.rest.length > 1) rows.push(fmt(tot, 'total'));
      return unlines(rows);
    },
    grep: function (args, stdin, res) {
      var self = this, o = parse(args, 'grep', 'ivcnrRlEowqFxh', 'ef', { '--ignore-case': 'i', '--invert-match': 'v', '--count': 'c', '--line-number': 'n', '--recursive': 'r' }), f = o.f, pat = f.f !== undefined ? null : f.e !== undefined ? f.e : o.rest.shift(), files = o.rest, re, out = [], hit = false, targets = [], rec = f.r || f.R;
      if (pat === undefined) throw new Fail('Usage: grep [OPTION]... PATTERNS [FILE]...', 2);
      var es = []; args.forEach(function (x, q) { if (x === '-e' && q + 1 < args.length) es.push(args[q + 1]); });
      if (es.length > 1 && pat !== null) { pat = es.map(function (l) { return f.F ? rx(l) : basic(l, f.E); }).join('|'); f.E = true; f.F = false; }      // -e more than once: a line matches if any of them does
      if (pat === null) { pat = lines(this.read(f.f, 'grep')).filter(function (l) { return l !== ''; }).map(function (l) { return f.F ? rx(l) : basic(l, f.E); }).join('|') || '$^'; f.E = true; f.F = false; }      // -f: one pattern on each line of a file
      try { re = new RegExp(f.x ? '^(?:' + (f.F ? rx(pat) : basic(pat, f.E)) + ')$' : f.F ? rx(pat) : f.w ? '\\b(?:' + basic(pat, f.E) + ')\\b' : basic(pat, f.E), f.i ? 'i' : ''); } catch (e) { throw new Fail('grep: that pattern isn’t valid: ' + pat, 2); }
      var each = function (text, label) {
        var n = 0, m;
        lines(text).forEach(function (l, i) {
          var ok = re.test(l) !== !!f.v; if (!ok) return; n++; hit = true;
          if (f.c || f.l || f.q) return;
          if (f.o && !f.v) { m = l.match(new RegExp(re.source, 'g' + (f.i ? 'i' : ''))) || []; m.forEach(function (x) { out.push((label ? label + ':' : '') + (f.n ? (i + 1) + ':' : '') + x); }); return; }
          out.push((label ? label + ':' : '') + (f.n ? (i + 1) + ':' : '') + l);
        });
        if (f.c) out.push((label ? label + ':' : '') + n); else if (f.l && n) out.push(label || '(standard input)');
      };
      if (rec) {
        (files.length ? files : [null]).forEach(function (start) {
          (function walk(path, shown) { var n = self.get(path, 'grep', shown || path); if (n.t === 'd') keys(n.kids).forEach(function (k) { walk(path.replace(/\/$/, '') + '/' + k, shown === null ? k : shown.replace(/\/$/, '') + '/' + k); }); else if (self.can(n, 'r')) targets.push([path, shown]); })(start === null ? '.' : start, start);
        });
        targets.forEach(function (t) { each(self.node(t[0]).data, t[1]); });
      } else if (!files.length) each(this.input([], stdin, 'grep'), '');
      else files.forEach(function (p) { try { var n = self.get(p, 'grep'); if (n.t === 'd') throw new Fail('grep: ' + p + ': Is a directory'); each(self.read(p, 'grep'), (files.length > 1 && !f.h) || f.l ? p : ''); } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 2; } });
      if (!hit && !res.err.length) res.code = 1;
      return unlines(out);
    },
    sort: function (args, stdin) {
      var o = parse(args, 'sort', 'rnufh', 'kt', { '--reverse': 'r', '--numeric-sort': 'n', '--unique': 'u', '--human-numeric-sort': 'h' }), f = o.f, all = lines((function (sim) { try { return sim.input(o.rest, stdin, 'sort'); } catch (e) { if (e instanceof Fail && /^sort: /.test(e.msg)) e.msg = e.msg.replace(/^sort: (.*): (Is a directory)$/, 'sort: read failed: $1: $2').replace(/^sort: (?!read failed)(.*): ([^:]+)$/, 'sort: cannot read: $1: $2'); throw e; } })(this)), k = f.k ? parseInt(f.k, 10) - 1 : -1, sep = f.t;
      var size = function (x) { var m = /^\s*(-?[\d.]+)([kKMGT]?)/.exec(x); return m ? parseFloat(m[1]) * Math.pow(1024, ' KMGT'.indexOf((m[2] || ' ').toUpperCase())) : 0; };      // -h: 4.0K before 1.2M
      var key = function (l) { if (k < 0) return l; var p = sep ? l.split(sep) : l.trim().split(/\s+/); return p[k] === undefined ? '' : p[k]; };
      all = all.map(function (l, i) { return [l, i]; }).sort(function (a, b) {
        var x = key(a[0]), y = key(b[0]), d;
        if (f.h) { d = size(x) - size(y); if (d) return d; }
        else if (f.n) { d = (parseFloat(x) || 0) - (parseFloat(y) || 0); if (d) return d; }
        else { if (f.f) { x = x.toLowerCase(); y = y.toLowerCase(); } if (x < y) return -1; if (x > y) return 1; }
        return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1];
      }).map(function (p) { return p[0]; });
      if (f.r) all.reverse();
      if (f.u) all = all.filter(function (l, i) { return i === 0 || (k < 0 ? l !== all[i - 1] : key(l) !== key(all[i - 1])); });
      return unlines(all);
    },
    uniq: function (args, stdin) {
      var o = parse(args, 'uniq', 'cdui', '', { '--count': 'c' }), f = o.f, all = lines(this.input(o.rest, stdin, 'uniq')), groups = [], same = function (a, b) { return f.i ? a.toLowerCase() === b.toLowerCase() : a === b; };
      all.forEach(function (l) { var g = groups[groups.length - 1]; if (g && same(g[0], l)) g[1]++; else groups.push([l, 1]); });
      if (f.d) groups = groups.filter(function (g) { return g[1] > 1; });
      if (f.u) groups = groups.filter(function (g) { return g[1] === 1; });
      return unlines(groups.map(function (g) { return f.c ? pad(g[1], 7) + ' ' + g[0] : g[0]; }));
    },
    cut: function (args, stdin) {
      var o = parse(args, 'cut', 's', 'dfc'), f = o.f, list = f.f || f.c, sep = f.d === undefined ? '\t' : f.d, want = [];
      if (!list) throw new Fail('cut: you must specify a list of fields with -f, or characters with -c');
      list.split(',').forEach(function (r) { var m = /^(\d*)(-?)(\d*)$/.exec(r); if (!m || (!m[1] && !m[3])) throw new Fail("cut: invalid field value '" + r + "'"); want.push([m[1] ? +m[1] : 1, m[2] ? (m[3] ? +m[3] : 9999) : +m[1]]); });
      var pick = function (parts) { return parts.filter(function (x, i) { return want.some(function (w) { return i + 1 >= w[0] && i + 1 <= w[1]; }); }); };
      return unlines(lines(this.input(o.rest, stdin, 'cut')).map(function (l) { return f.c ? pick(l.split('')).join('') : l.indexOf(sep) < 0 ? l : pick(l.split(sep)).join(sep); }));
    },
    tr: function (args, stdin) {
      var o = parse(args, 'tr', 'ds'), a = o.rest[0], b = o.rest[1], text = this.input([], stdin, 'tr'), from, to, out = '', i, c, k, last = '';
      if (a === undefined) throw new Fail('tr: missing operand');
      from = trSet(a);
      if (o.f.d) { for (i = 0; i < text.length; i++) if (from.indexOf(text.charAt(i)) < 0) out += text.charAt(i); return out; }
      if (o.f.s && b === undefined) { for (i = 0; i < text.length; i++) { c = text.charAt(i); if (c === last && from.indexOf(c) >= 0) continue; out += c; last = c; } return out; }
      if (b === undefined) throw new Fail("tr: missing operand after '" + a + "'\nTwo sets are needed: what to change, and what to change it into.");
      to = trSet(b); while (to.length < from.length) to += to.charAt(to.length - 1);
      for (i = 0; i < text.length; i++) { c = text.charAt(i); k = from.lastIndexOf(c); c = k < 0 ? c : to.charAt(k); if (o.f.s && c === last && to.indexOf(c) >= 0) continue; out += c; last = c; }
      return out;
    },
    sed: function (args, stdin) {
      var bak = null; args = args.map(function (x) { var m = /^-i(\.\w+)$/.exec(x); if (m) { bak = m[1]; return '-i'; } return x; });       // sed -i.bak keeps the old file as name.bak
      var self = this, o = parse(args, 'sed', 'Eni', 'e'), prog = o.f.e !== undefined ? o.f.e : o.rest.shift(), m, d, parts, re, rep, flags, kind, s1, s2, endNum = null, a;
      var only = 'sed: this practice machine knows five sed commands: s/old/new/ to swap text, d to delete lines, p to print them, and a or i to add a line after or before them', addText = '';
      var sel = function (x) {
        var r;
        if (x === undefined) return null;
        if (x === '$') return function (n, l, last) { return last; };
        if (/^\d+$/.test(x)) return function (n) { return n === +x; };
        try { r = new RegExp(basic(x.slice(1, -1), o.f.E)); } catch (e) { throw new Fail('sed: that pattern isn’t valid: ' + x); }
        return function (n, l) { return r.test(l); };
      };
      if (prog === undefined) throw new Fail('sed: give it a command, such as s/old/new/');
      a = /^(\d+|\$|\/(?:[^\/\\]|\\.)*\/)?(?:,(\d+|\$|\/(?:[^\/\\]|\\.)*\/))?\s*([\s\S]*)$/.exec(prog.trim());
      s1 = sel(a[1]); s2 = sel(a[2]); if (a[2] !== undefined && /^\d+$/.test(a[2])) endNum = +a[2];
      kind = a[3].charAt(0);
      if (kind === 's') {
        d = a[3].charAt(1); parts = ['s'];
        (function () { var cur = '', i, ch; for (i = 2; i < a[3].length; i++) { ch = a[3].charAt(i); if (ch === '\\' && i + 1 < a[3].length) { cur += a[3].charAt(i + 1) === d ? d : ch + a[3].charAt(i + 1); i++; continue; } if (ch === d) { parts.push(cur); cur = ''; continue; } cur += ch; } parts.push(cur); })();      // a divider with a backslash before it is part of the text
        if (parts.length < 3) throw new Fail('sed: the substitute command has three dividers: s/old/new/');
        flags = parts[3] || '';
        try { re = new RegExp(basic(parts[1], o.f.E), (flags.indexOf('g') >= 0 ? 'g' : '') + (/[iI]/.test(flags) ? 'i' : '')); } catch (e) { throw new Fail('sed: that pattern isn’t valid: ' + parts[1]); }
        rep = parts[2].replace(/\$/g, '$$$$').replace(/&/g, '$$&').replace(/\\(\d)/g, '$$$1').replace(/\\n/g, '\n').replace(/\\t/g, '\t');      // GNU sed: \n in the new text is a new line
      } else if (kind === 'a' || kind === 'i') {          // a: add a line after each match; i: before it. GNU sed takes the text after a space, or after a\
        addText = /^\\/.test(a[3].slice(1)) ? a[3].slice(2).replace(/^\n/, '') : a[3].slice(1).replace(/^\s+/, '');      // a\  keeps the spaces after it; a with a space drops them
        if (!addText) throw new Fail('sed: expected \\ after `a\', `c\' or `i\'');
      } else if ((kind !== 'd' && kind !== 'p') || a[3].trim().length !== 1) throw new Fail(a[3] === '' ? 'sed: give it a command, such as s/old/new/' : only);
      if (o.f.i && !o.rest.length) throw new Fail('sed: -i changes a file where it is, so it needs a file name');
      var run1 = function (text) {
        var ls = lines(text), out = [], inr = false;
        ls.forEach(function (l, k) {
          var n = k + 1, last = k === ls.length - 1, hit, r, found;
          if (!s1) hit = true;
          else if (!s2) hit = s1(n, l, last);
          else if (inr) { hit = true; if (endNum !== null ? n >= endNum : s2(n, l, last)) inr = false; }
          else if (s1(n, l, last)) { hit = true; inr = !(endNum !== null && endNum <= n); }
          else hit = false;
          if (!hit) { if (!o.f.n) out.push(l); return; }
          if (kind === 'd') return;
          if (kind === 'p') { out.push(l); if (!o.f.n) out.push(l); return; }
          if (kind === 'a' || kind === 'i') { if (kind === 'i') out.push(addText); if (!o.f.n) out.push(l); if (kind === 'a') out.push(addText); return; }
          re.lastIndex = 0; found = re.test(l); re.lastIndex = 0; r = l.replace(re, rep);
          if (!o.f.n) out.push(r);
          if (found && flags.indexOf('p') >= 0) out.push(r);
        });
        return unlines(out);
      };
      if (o.f.i) { o.rest.forEach(function (p) { var t = self.read(p, 'sed'); if (bak) self.write(p + bak, t, false, 'sed'); self.write(p, run1(t), false, 'sed'); }); return ''; }
      return run1(this.input(o.rest, stdin, 'sed'));
    },
    awk: function (args, stdin) {
      var self = this, o = parse(args, 'awk', '', 'Fv'), prog = o.rest.shift(), pre = {}, m;
      if (prog === undefined) throw new Fail('awk: give it a program, such as \'{print $1}\'');
      if (o.f.v !== undefined) { m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(o.f.v); if (!m) throw new Fail('awk: -v needs name=value'); pre[m[1]] = m[2]; }
      return awk(prog, function () { return self.input(o.rest, stdin, 'awk'); }, o.f.F === undefined ? undefined : o.f.F.replace(/\\t/g, '\t'), pre);
    },
    tee: function (args, stdin) {
      var self = this, o = parse(args, 'tee', 'a'), text = this.input([], stdin, 'tee');
      o.rest.forEach(function (p) { self.write(p, text, !!o.f.a, 'tee'); });
      return text;
    },
    find: function (args, stdin, res) {
      var self = this, starts = [], i = 0, tests = [], out = [], a, v, not = false, maxd = Infinity, mind = 0, del = false, exec = null, print = false, hits = [], j;
      var add = function (t) { tests.push(not ? function (n, name, d) { return !t(n, name, d); } : t); not = false; };
      var num = function (flag, s) { var m = /^([+-]?)(\d+)([ckMG]?)$/.exec(s || ''); if (!m) throw new Fail('find: ' + flag + ' needs a number, such as ' + flag + (flag === '-size' ? ' +100k' : ' +7')); return { cmp: m[1], n: +m[2], unit: m[3] }; };
      var than = function (c, x) { return c.cmp === '+' ? x > c.n : c.cmp === '-' ? x < c.n : x === c.n; };
      while (i < args.length && args[i].charAt(0) !== '-') starts.push(args[i++]);
      if (!starts.length) starts = ['.'];
      for (; i < args.length; i++) {
        a = args[i]; v = args[i + 1];
        if (a === '-name' || a === '-iname') { if (v === undefined) throw new Fail("find: missing argument to `" + a + "'"); add((function (re) { return function (n, name) { return re.test(name); }; })(new RegExp(globRe(v).source, a === '-iname' ? 'i' : ''))); i++; }
        else if (a === '-type') { if (v !== 'f' && v !== 'd' && v !== 'l') throw new Fail('find: -type needs f for files, d for folders or l for links'); add((function (t) { return function (n) { return n.t === t; }; })(v)); i++; }
        else if (a === '-user') { add((function (u) { return function (n) { return n.own === u; }; })(v)); i++; }
        else if (a === '-not' || a === '!') not = !not;
        else if (a === '-size') { add((function (c) { var unit = c.unit === 'c' ? 1 : c.unit === 'M' ? 1048576 : c.unit === 'G' ? 1073741824 : c.unit === 'k' ? 1024 : 512; return function (n) { return than(c, Math.ceil(sizeOf(n) / unit)); }; })(num(a, v))); i++; }
        else if (a === '-mtime') { add((function (c) { return function (n) { return than(c, ageOf(n)); }; })(num(a, v))); i++; }       // whole days since it was last changed
        else if (a === '-newer') { add((function (ref) { return function (n) { return ageOf(n) < ageOf(ref); }; })(this.get(v || '', 'find'))); i++; }
        else if (a === '-empty') add(function (n) { return n.t === 'd' ? !keys(n.kids).length : sizeOf(n) === 0; });
        else if (a === '-maxdepth' || a === '-mindepth') { if (!/^\d+$/.test(v || '')) throw new Fail('find: ' + a + ' needs a number, such as ' + a + ' 1'); if (a === '-maxdepth') maxd = +v; else mind = +v; i++; }
        else if (a === '-delete') del = true;
        else if (a === '-print') print = true;
        else if (a === '-exec') {
          for (j = i + 1; j < args.length && args[j] !== ';' && args[j] !== '+'; j++);
          if (j >= args.length) throw new Fail("find: missing argument to `-exec'. The command ends with \\; (or + to hand over every name at once), like this: -exec rm {} \\;");
          if (j === i + 1) throw new Fail("find: -exec needs a command, such as -exec rm {} \\;");
          exec = { argv: args.slice(i + 1, j), all: args[j] === '+' }; i = j;
        }
        else if (a === '-perm') {
          if (v === undefined) throw new Fail("find: missing argument to `-perm'");
          tests.push((function (spec) {
            var all = spec.charAt(0) === '-', any = spec.charAt(0) === '/', body = all || any ? spec.slice(1) : spec, bits, m;
            if (/^[0-7]{3,4}$/.test(body)) bits = oct(body);
            else if ((m = /^([ugoa]+)[+=]([rwxst]+)$/.exec(body))) { bits = 0; m[1].split('').forEach(function (w) { m[2].split('').forEach(function (b) { if (b === 's' || b === 't') { if (b === 't') bits |= oct('1000'); else if (w === 'u' || w === 'a') bits |= oct('4000'); if (b === 's' && (w === 'g' || w === 'a')) bits |= oct('2000'); return; } var base = b === 'r' ? 4 : b === 'w' ? 2 : 1; if (w === 'u' || w === 'a') bits |= base << 6; if (w === 'g' || w === 'a') bits |= base << 3; if (w === 'o' || w === 'a') bits |= base; }); }); all = all || !any; }
            else throw new Fail("find: invalid mode '" + spec + "'");
            return function (n) { var mode = n.mode & 4095; return all ? (mode & bits) === bits : any ? !!(mode & bits) : mode === bits; };      // 4000 is set-user-ID, 2000 set-group-ID
          })(v)); i++;
        }
        else if (a === '-ls') { /* the default */ }
        else if (a === '-o' || a === '-or') throw new Fail('find: this practice machine joins its tests with “and” only. Run find twice for an “or”');
        else throw new Fail("find: unknown predicate `" + a + "'");
      }
      starts.forEach(function (s) {
        try {
          (function walk(path, shown, n, depth) {
            var name = shown === '.' || shown === '/' ? shown : shown.slice(shown.lastIndexOf('/') + 1);
            if (depth >= mind && tests.every(function (t) { return t(n, name, depth); })) { out.push(shown); hits.push({ path: path, shown: shown, n: n }); }
            if (n.t === 'd' && depth < maxd) { if (!self.can(n, 'r') || !self.can(n, 'x')) { res.err.push("find: '" + shown + "': Permission denied"); res.code = 1; return; } keys(n.kids).forEach(function (k) { walk(path + '/' + k, shown.replace(/\/$/, '') + '/' + k, n.kids[k], depth + 1); }); }
          })(self.abs(s), s, self.get(s, 'find', "'" + s + "'"), 0);
        } catch (e) { if (!(e instanceof Fail)) throw e; res.err.push(e.msg); res.code = 1; }
      });
      if (exec) {                                         // -exec: run a command on what was found, with {} standing for each name
        var shownOut = '', go = function (names) {
          var r = { out: '', err: [], code: 0, piped: true }, argv = [];
          exec.argv.forEach(function (x) { if (x === '{}' && exec.all) argv = argv.concat(names); else argv.push(x.split('{}').join(names[0])); });
          try { shownOut += self.run(argv, null, r) || ''; } catch (e) { if (!(e instanceof Fail)) throw e; if (e.msg) res.err.push(e.msg); res.code = 1; }
          res.err = res.err.concat(r.err); if (r.code) res.code = 1;
        };
        if (exec.all) { if (print) shownOut = unlines(out); if (out.length) go(out); } else out.forEach(function (name) { if (print) shownOut += name + '\n'; go([name]); });
        return shownOut;
      }
      if (del) {                                          // -delete: deepest first, so that a folder is empty by the time its turn comes
        hits.reverse().forEach(function (h) {
          var at = self.parent(h.path), d = self.node(at.dir);
          if (h.shown === '.' || h.path === HOME || h.path === '/') return;
          if (h.n.t === 'd' && keys(h.n.kids).length) { res.err.push("find: cannot delete '" + h.shown + "': Directory not empty"); res.code = 1; return; }
          if (!d || !self.can(d, 'w')) { res.err.push("find: cannot delete '" + h.shown + "': Permission denied"); res.code = 1; return; }
          delete d.kids[at.name];
        });
        return print ? unlines(out) : '';
      }
      return unlines(out);
    },
  });

