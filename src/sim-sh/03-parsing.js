  /* ── reading a line: words, quotes and the joining symbols ── */
  var OPS = ['2>&1', '1>&2', '>&2', '2>>', '&&', '||', '>>', '<<', '2>', '&>', ';;', '|', ';', '>', '<', '&'];
  function lex(line) {
    var out = [], i = 0, n = line.length, c, cur = null, q, k, op, text;
    var push = function () { if (cur) { out.push(cur); cur = null; } };
    var add = function (s, quoted) { if (!cur) cur = { w: [] }; var last = cur.w[cur.w.length - 1]; if (last && last.q === quoted) last.s += s; else cur.w.push({ s: s, q: quoted }); };
    while (i < n) {
      c = line.charAt(i);
      if (c === ' ' || c === '\t') { push(); i++; continue; }
      if (c === '#' && !cur) break;
      if (c === "'") { q = line.indexOf("'", i + 1); if (q < 0) throw new Fail('bash: a single quote is opened and never closed', 2); add(line.slice(i + 1, q), 2); i = q + 1; continue; }
      if (c === '"') {
        text = ''; i++;
        while (i < n && line.charAt(i) !== '"') {
          if (line.charAt(i) === '\\' && /["\\$`]/.test(line.charAt(i + 1))) { add(text, 1); text = ''; add(line.charAt(i + 1), 2); i += 2; }
          else if (line.charAt(i) === '$' && line.charAt(i + 1) === '(') { k = closer(line, i + 1); if (k < 0) throw new Fail('bash: a $( is opened and never closed', 2); text += line.slice(i, k + 1); i = k + 1; }
          else text += line.charAt(i++);
        }
        if (i >= n) throw new Fail('bash: a double quote is opened and never closed', 2);
        add(text, 1); i++; continue;
      }
      if (c === '\\') { add(line.charAt(i + 1), 2); i += 2; continue; }
      if (c === '$' && line.charAt(i + 1) === '(') { k = closer(line, i + 1); if (k < 0) throw new Fail('bash: a $( is opened and never closed', 2); add(line.slice(i, k + 1), 0); i = k + 1; continue; }
      if (c === '$' && line.charAt(i + 1) === '{') { k = line.indexOf('}', i); if (k < 0) throw new Fail('bash: a ${ is opened and never closed', 2); add(line.slice(i, k + 1), 0); i = k + 1; continue; }      // ${ } is one piece, spaces and all
      op = null;
      for (k = 0; k < OPS.length; k++) if (line.substr(i, OPS[k].length) === OPS[k] && ((OPS[k].charAt(0) !== '2' && OPS[k].charAt(0) !== '1') || !cur)) { op = OPS[k]; break; }
      if (op) { push(); out.push({ op: op }); i += op.length; continue; }
      add(c, 0); i++;
    }
    push();
    return out;
  }
  /* ── whole commands: a loop or an if runs to its done or fi, and a here-document to its end word ── */
  function lexLines(all, i) {                            // one line into tokens; a here-document takes the lines after it
    var toks = lex(all[i]), j = i + 1, k, t, word, doc;
    for (k = 0; k < toks.length; k++) if (toks[k].op === '<<') {
      t = toks[k + 1];
      if (!t || t.op) throw new Fail('bash: syntax error near unexpected token `newline\'', 2);
      word = t.w.map(function (p) { return p.s; }).join(''); doc = [];
      while (j < all.length && all[j].trim() !== word) doc.push(all[j++]);
      if (j >= all.length) { t = new Fail('bash: the here-document is never closed: a line saying just ' + word + ' is missing', 2); t.eof = true; throw t; }
      j++;
      toks[k].doc = unlines(doc); toks[k].raw = t.w.some(function (p) { return p.q !== 0; });
    }
    return { toks: toks, next: j };
  }
  var xq = function (w) { return w === '' ? "''" : /[\s'"\\|&;()<>!{}*?\[\]^$`]|^[~#]/.test(w) ? "'" + w.replace(/'/g, "'\\''") + "'" : w; };
  var KEY = { 'if': 1, then: 1, 'else': 1, elif: 1, fi: 1, 'for': 1, 'while': 1, until: 1, 'do': 1, done: 1, 'case': 1, esac: 1, 'function': 1, '{': 1, '}': 1 };
  var plain = function (t) { return t && !t.op && t.w.length === 1 && t.w[0].q === 0 ? t.w[0].s : null; };       // an unquoted word, as typed
  var FNHEAD = /^[A-Za-z_][\w-]*\(\)$/;
  var kw = function (t) { return t && !t.op && t.w.length === 1 && t.w[0].q === 0 && has(KEY, t.w[0].s) ? t.w[0].s : null; };
  var joins = function (t) { return !!t && (t.op === ';' || t.op === ';;' || t.op === '&&' || t.op === '||' || t.op === '|'); };
  function nest(toks) {                                  // how many loops and ifs a line opens, less how many it closes
    var d = 0, cmd = true, head = false, k, i, w;
    for (i = 0; i < toks.length; i++) {
      if (toks[i].op) { if (joins(toks[i])) cmd = true; else if (toks[i].op !== '2>&1' && toks[i].op !== '&') i++; continue; }
      w = plain(toks[i]);
      if (w === '{' && (cmd || head)) { d++; cmd = true; head = false; continue; }      // the body of a function, or a group
      if (w === '()' && !cmd) { head = true; continue; }                                   // name () {
      if (cmd && w && (FNHEAD.test(w))) { head = true; cmd = false; continue; }            // name() {
      head = false;
      k = cmd ? kw(toks[i]) : null;
      if (k === 'if' || k === 'while' || k === 'until') d++;
      else if (k === 'for' || k === 'case') { d++; cmd = false; }
      else if (k === 'function') { i++; head = true; cmd = false; }
      else if (k === 'fi' || k === 'done' || k === 'esac' || k === '}') { d--; cmd = false; }
      else if (cmd && w && /\)$/.test(w) && w.indexOf('(') < 0) cmd = true;               // a case label, such as start) : a command follows it
      else if (!k) cmd = false;
    }
    return d;
  }
  function chunks(all, notes) {                          // the lines of a script, grouped into whole commands
    var out = [], i = 0, start, depth, r, cut;
    out.open = false;                                    // true when the last command is a loop or a here-document that the lines run out on (a terminal waits for more)
    while (i < all.length) {
      if (!all[i].trim()) { i++; continue; }
      if (all[i].trim().charAt(0) === '#') { if (notes) { r = [all[i]]; r.note = true; out.push(r); } i++; continue; }      // a terminal shows a comment that was typed; a script passes over it
      start = i; depth = 0; cut = false;
      do {
        try { r = lexLines(all, i); } catch (e) { if (!(e instanceof Fail)) throw e; cut = !e.eof; out.open = !!e.eof; i = e.eof ? all.length : i + 1; break; }
        depth += nest(r.toks); i = r.next;
      } while (depth > 0 && i < all.length);
      if (depth > 0 && !cut && i >= all.length) out.open = true;
      r = all.slice(start, i); r.at = start; out.push(r);      // at: the line it starts on, for a script's error messages
    }
    return out;
  }
  function parseAll(toks) {                              // tokens into a tree: lists of pipelines, with if, for and while inside
    var i = 0, list, pipe, command;
    var text = function (t) { return t.op || t.w.map(function (p) { return p.s; }).join(''); };
    var unexpected = function (t) { return new Fail('bash: syntax error near unexpected token `' + (t ? text(t) : 'newline') + '\'', 2); };
    var want = function (word) { if (kw(toks[i]) === word) { i++; return; } if (i >= toks.length) throw new Fail('bash: syntax error: unexpected end of file, with no `' + word + '\'', 2); throw unexpected(toks[i]); };
    var redirs = function () {
      var r = [];
      while (toks[i] && toks[i].op && !joins(toks[i])) {
        if (toks[i].op === '2>&1' || toks[i].op === '&' || toks[i].op === '>&2' || toks[i].op === '1>&2') { i++; continue; }
        if (!toks[i + 1] || toks[i + 1].op) throw unexpected(toks[i + 1]);
        r.push({ op: toks[i].op, to: toks[i + 1], doc: toks[i].doc, raw: toks[i].raw }); i += 2;
      }
      return r;
    };
    list = function (stop) {
      var items = [], chain, op;
      for (;;) {
        while (toks[i] && toks[i].op === ';') i++;
        if (i >= toks.length || toks[i].op === ';;' || (stop && has(stop, kw(toks[i]) || ' '))) break;
        chain = [{ op: ';', pipe: pipe() }];
        while (toks[i] && (toks[i].op === '&&' || toks[i].op === '||')) { op = toks[i++].op; chain.push({ op: op, pipe: pipe() }); }
        items.push(chain);
        if (toks[i] && !toks[i].op && !(stop && has(stop, kw(toks[i]) || ' '))) throw unexpected(toks[i]);
      }
      return items;
    };
    pipe = function () { var neg = false, stages; if (toks[i] && !toks[i].op && text(toks[i]) === '!' && toks[i].w[0].q === 0) { neg = true; i++; } stages = [command()]; while (toks[i] && toks[i].op === '|') { i++; stages.push(command()); } stages.neg = neg; return stages; };
    var label = function () {                            // one choice in a case: its patterns, then commands up to ;;
      var pats = [], t, last, cut;
      if (plain(toks[i]) === '(') i++;
      for (;;) {
        t = toks[i];
        if (!t || t.op) throw unexpected(t);
        last = t.w[t.w.length - 1];
        if (last.q === 0 && /\)$/.test(last.s)) {
          cut = { w: t.w.slice(0, -1).concat(last.s.length > 1 ? [{ s: last.s.slice(0, -1), q: 0 }] : []) };
          if (cut.w.length) pats.push(cut);
          i++; break;
        }
        pats.push(t); i++;
        if (toks[i] && toks[i].op === '|') { i++; continue; }
        if (plain(toks[i]) === ')') { i++; break; }
        throw new Fail('bash: each choice in a case ends its pattern with a bracket, like this: start) echo "Starting" ;;', 2);
      }
      if (!pats.length) throw unexpected(toks[i]);
      t = { pats: pats, body: list({ esac: 1 }) };
      if (toks[i] && toks[i].op === ';;') i++;
      return t;
    };
    var body = function (name) {                         // name() { commands; }
      var b;
      while (toks[i] && toks[i].op === ';') i++;
      if (kw(toks[i]) !== '{') throw new Fail('bash: a function’s commands go between curly brackets, like this: ' + name + '() { echo hello; }', 2);
      i++; b = list({ '}': 1 });
      if (kw(toks[i]) !== '}') throw new Fail('bash: the function ' + name + ' is never closed. It needs a } on a line of its own, or after a ; on the same line', 2);
      i++;
      return { k: 'fndef', name: name, body: b, redirs: [] };
    };
    command = function () {
      var k = kw(toks[i]), node, start, arm = function () { var c = list({ then: 1 }), b; if (!c.length) throw unexpected(toks[i]); want('then'); b = list({ elif: 1, 'else': 1, fi: 1 }); return { cond: c, body: b }; };
      if (k === 'if') {
        i++; node = { k: 'if', arms: [arm()], els: null };
        while (kw(toks[i]) === 'elif') { i++; node.arms.push(arm()); }
        if (kw(toks[i]) === 'else') { i++; node.els = list({ fi: 1 }); }
        want('fi'); node.redirs = redirs(); return node;
      }
      if (k === 'for') {
        i++; node = { k: 'for', words: [] };
        if (!toks[i] || toks[i].op || kw(toks[i])) throw unexpected(toks[i]);
        node.name = text(toks[i++]);
        if (!/^[A-Za-z_]\w*$/.test(node.name)) throw new Fail("bash: `" + node.name + "': not a valid identifier");
        if (!toks[i] || toks[i].op || text(toks[i]) !== 'in') throw new Fail('bash: a for loop needs its list, like this: for name in one two three', 2);
        i++; while (toks[i] && !toks[i].op) node.words.push(toks[i++]);
        if (toks[i] && toks[i].op !== ';') throw unexpected(toks[i]);
        while (toks[i] && toks[i].op === ';') i++;
        want('do'); node.body = list({ done: 1 }); want('done'); node.redirs = redirs(); return node;
      }
      if (k === 'while' || k === 'until') {
        i++; node = { k: k, cond: list({ 'do': 1 }) };
        if (!node.cond.length) throw unexpected(toks[i]);
        want('do'); node.body = list({ done: 1 }); want('done'); node.redirs = redirs(); return node;
      }
      if (k === 'case') {
        i++; node = { k: 'case', arms: [] };
        if (!toks[i] || toks[i].op) throw unexpected(toks[i]);
        node.word = toks[i++];
        if (plain(toks[i]) !== 'in') throw new Fail('bash: a case needs the word in after the value, like this: case "$1" in', 2);
        i++;
        for (;;) {
          while (toks[i] && toks[i].op === ';') i++;
          if (i >= toks.length) throw new Fail('bash: syntax error: unexpected end of file, with no `esac\'', 2);
          if (kw(toks[i]) === 'esac') break;
          node.arms.push(label());
        }
        want('esac'); node.redirs = redirs(); return node;
      }
      if (k === '{') { i++; node = { k: 'group', body: list({ '}': 1 }) }; want('}'); node.redirs = redirs(); return node; }
      if (k === 'function') { i++; if (!toks[i] || toks[i].op) throw unexpected(toks[i]); start = text(toks[i++]).replace(/\(\)$/, ''); if (plain(toks[i]) === '()') i++; return body(start); }
      if (FNHEAD.test(plain(toks[i]) || '')) { start = plain(toks[i++]).slice(0, -2); return body(start); }
      if (/^[A-Za-z_][\w-]*$/.test(plain(toks[i]) || '') && plain(toks[i + 1]) === '()') { start = plain(toks[i]); i += 2; return body(start); }
      if (k) throw unexpected(toks[i]);
      start = i;
      while (toks[i] && !joins(toks[i])) i++;
      return { k: 'simple', toks: toks.slice(start, i) };
    };
    var all = list(null);
    if (i < toks.length) throw unexpected(toks[i]);
    return all;
  }
  P.exec = function (text, base) {      // base: the line of a script this text starts on, so that its errors can say which line
    var all = String(text).split('\n'), toks = [], i = 0, r, tree, out;
    this.hist.push(all[0]);
    if (this.depth === 0) this.flow = null;
    try {
      while (i < all.length) { r = lexLines(all, i); if (base !== undefined) r.toks.forEach(function (t) { t.ln = base + i; }); if (toks.length && r.toks.length) toks.push({ op: ';' }); toks = toks.concat(r.toks); i = r.next; }
      tree = parseAll(toks);
    } catch (e) {
      if (!(e instanceof Fail)) throw e;
      this.status = e.code; this.err = e.msg;
      if (this.errSink) { this.errSink.push(e.msg); return ''; }
      return e.msg;
    }
    out = this.evalList(tree);
    if (this.depth === 0) this.flow = null;
    return out;
  };
  P.evalList = function (items) {
    var shown = [], x, y, link, out;
    for (x = 0; x < items.length; x++) for (y = 0; y < items[x].length; y++) {
      if (this.flow) return shown.join('\n');
      link = items[x][y];
      if (link.pipe.length === 1 && link.pipe[0].k === 'simple' && !link.pipe[0].toks.length) continue;
      if (link.op === '&&' && this.status !== 0) continue;
      if (link.op === '||' && this.status === 0) continue;
      out = this.evalPipe(link.pipe);
      if (link.pipe.neg) this.status = this.status === 0 ? 1 : 0;      // ! in front turns success into failure, and back
      if (out !== '') shown.push(out);
      if (this.traps.ERR !== undefined && this.status !== 0 && !this.cond && !this.inTrap && !link.pipe.neg && y === items[x].length - 1) {     // trap '…' ERR
        var st = this.status; this.inTrap = true;
        try { out = this.exec(this.traps.ERR); this.hist.pop(); } finally { this.inTrap = false; }
        if (out !== '') shown.push(out);
        this.status = st;
      }
      // set -e: a command that fails ends the script, unless something is already looking at whether it worked
      if (this.opts.e && this.status !== 0 && !this.cond && !this.flow && !link.pipe.neg && y === items[x].length - 1) this.flow = { t: 'exit', code: this.status };
    }
    return shown.join('\n');
  };
  P.evalPipe = function (stages) {
    var stdin = null, screen = [], i, st, r, last = stages.length - 1;
    if (stages.every(function (s) { return s.k === 'simple'; })) return this.pipeline(stages.map(function (s) { return s.toks; }));
    for (i = 0; i <= last; i++) {                        // a loop or an if somewhere in the pipe
      st = stages[i];
      if (st.k === 'simple') {
        if (!st.toks.length) { this.status = 2; this.err = 'bash: syntax error near unexpected token `|\''; return this.err; }
        r = this.simple(st.toks, stdin, i < last);
        if (this.pend.length) { (this.errSink || screen).push(this.pend.join('\n')); this.pend = []; }
        if (r.err) (this.errSink || screen).push(r.err);
        stdin = r.out; this.status = r.code;
      } else {
        try { stdin = this.compound(st, stdin); if (stdin && i < last) stdin += '\n'; }
        catch (e) {
          if (!(e instanceof Fail)) throw e;
          if (e.msg) { (this.errSink || screen).push(e.msg); this.err = e.msg; }
          this.status = e.code; stdin = '';
          if (e.stop) this.flow = { t: 'stop', code: 1 };
        }
      }
    }
    if (stdin) screen.push(stdin.replace(/\n$/, ''));
    return screen.join('\n');
  };
  P.compound = function (node, stdin) {                  // an if, a loop, a case, a group or a function being defined: runs it, and hands back what it printed
    var self = this, out = [], inWas = this.inq, to = null, n = 0, i, words, hit, loop = node.k === 'for' || node.k === 'while' || node.k === 'until', text;
    if (node.k === 'fndef') { this.funcs[node.name] = node.body; this.status = 0; return ''; }
    var keep = function (o) { if (o !== '') out.push(o); };
    var runaway = function () { var f = new Fail('bash: that loop went round too many times and was stopped'); f.stop = true; return f; };
    var jumped = function () { var t = self.flow && self.flow.t; if (t === 'break' || t === 'continue') { self.flow = null; return t; } return ''; };
    node.redirs.forEach(function (r) {
      var target = r.op === '<<' ? '' : self.word(r.to)[0];
      if (r.op === '<') stdin = self.read(target, 'bash');
      else if (r.op === '<<') stdin = r.raw ? r.doc : self.vars(r.doc);
      else if (r.op === '>' || r.op === '>>') { self.writable(target, 'bash'); to = { path: target, add: r.op === '>>' }; }
      else throw new Fail('bash: only <, > and >> can follow done or fi on this practice machine');
    });
    if (stdin !== null && stdin !== undefined) this.inq = lines(stdin);
    if (loop) this.loops++;
    try {
      if (node.k === 'if') {
        for (i = 0, hit = false; i < node.arms.length && !hit && !this.flow; i++) {
          this.cond++; try { keep(this.evalList(node.arms[i].cond)); } finally { this.cond--; }
          if (this.status === 0 && !this.flow) { hit = true; keep(this.evalList(node.arms[i].body)); }
        }
        if (!hit && !this.flow) { if (node.els) keep(this.evalList(node.els)); else this.status = 0; }
      } else if (node.k === 'group') {
        keep(this.evalList(node.body));
      } else if (node.k === 'case') {
        text = this.word(node.word).join(' '); this.status = 0;
        for (i = 0; i < node.arms.length; i++) if (node.arms[i].pats.some(function (p) { return self.caseRe(p).test(text); })) { keep(this.evalList(node.arms[i].body)); break; }
      } else if (node.k === 'for') {
        words = []; node.words.forEach(function (w) { words = words.concat(self.word(w)); });
        this.status = 0;
        for (i = 0; i < words.length && !this.flow; i++) {
          if (++this.steps > 5000) throw runaway();
          this.env[node.name] = words[i];
          keep(this.evalList(node.body));
          if (jumped() === 'break') break;
        }
      } else {
        for (;;) {
          this.cond++; try { keep(this.evalList(node.cond)); } finally { this.cond--; }
          if (this.flow) break;
          if ((this.status === 0) === (node.k === 'until')) { this.status = 0; break; }
          if (++n > 1000 || ++this.steps > 5000) throw runaway();
          keep(this.evalList(node.body));
          if (jumped() === 'break') break;
          if (this.flow) break;
        }
      }
    } finally { this.inq = inWas; if (loop) this.loops--; }
    text = out.join('\n');
    if (to) { this.write(to.path, text ? text + '\n' : '', to.add, 'bash'); return ''; }
    return text;
  };
  /* A pattern in a case: * and ? are wildcards, [abc] is any one of those letters, and anything in quotes is taken as it stands. */
  P.caseRe = function (tok) {
    var self = this, src = '';
    tok.w.forEach(function (p) {
      var s = p.q === 2 ? p.s : self.vars(p.s, false);
      if (p.q !== 0) { src += rx(s); return; }
      src += s.replace(/\[!?[^\]]*\]|[\s\S]/g, function (c) { return c === '*' ? '[\\s\\S]*' : c === '?' ? '[\\s\\S]' : c.length > 1 ? '[' + (c.charAt(1) === '!' ? '^' : '') + c.slice(c.charAt(1) === '!' ? 2 : 1, -1).replace(/[\\\]^]/g, '\\$&') + ']' : rx(c); });
    });
    return new RegExp('^' + src + '$');
  };
  /* Calling a function: its arguments become $1, $2 and so on while it runs, and what it changes in the shell stays changed. */
  P.callFn = function (name, args, stdin, res) {
    var self = this, was = { args: this.args, pos: {}, locals: this.locals, inq: this.inq, loops: this.loops }, out;
    if (++this.fdepth > 40) { this.fdepth--; throw new Fail('bash: ' + name + ': the function keeps calling itself and was stopped'); }
    keys(this.env).forEach(function (k) { if (/^[1-9]\d*$/.test(k)) { was.pos[k] = self.env[k]; delete self.env[k]; } });
    args.forEach(function (a, k) { self.env[k + 1] = a; });
    this.args = args; this.locals = {}; this.loops = 0;
    if (stdin !== null && stdin !== undefined) this.inq = lines(stdin);
    try {
      out = this.evalList(this.funcs[name]);
      if (this.flow && this.flow.t === 'return') { this.status = this.flow.code; this.flow = null; }
    } finally {
      this.fdepth--;
      keys(this.locals).forEach(function (k) { if (self.locals[k] === undefined) delete self.env[k]; else self.env[k] = self.locals[k]; });   // a local name gets its old value back
      keys(this.env).forEach(function (k) { if (/^[1-9]\d*$/.test(k)) delete self.env[k]; });
      keys(was.pos).forEach(function (k) { self.env[k] = was.pos[k]; });
      this.args = was.args; this.locals = was.locals; this.inq = was.inq; this.loops = was.loops;
    }
    res.code = this.status;
    return out ? out + '\n' : '';
  };
  P.pipeline = function (cmds) {
    var stdin = null, screen = [], i, r = { code: 0 }, bad = 0;
    for (i = 0; i < cmds.length; i++) {
      if (!cmds[i].length) { this.status = 2; this.err = 'bash: syntax error near unexpected token `|\''; return this.err; }
      r = this.simple(cmds[i], stdin, i < cmds.length - 1);
      if (this.pend.length) { (this.errSink || screen).push(this.pend.join('\n')); this.pend = []; }
      if (r.err) (this.errSink || screen).push(r.err);
      if (r.code !== 0 && !bad) bad = r.code;
      stdin = r.out;
    }
    if (stdin) screen.push(stdin.replace(/\n$/, ''));
    this.status = this.opts.pipefail && bad ? bad : r.code;                // set -o pipefail: a failure anywhere along the pipe counts
    return screen.join('\n');
  };
  P.simple = function (tokens, stdin, piped) {
    var self = this, words = [], redirs = [], i, t, argv = [], res = { out: '', err: [], code: 0, piped: piped }, m, errText, ran = false, blocked = false, doc = null, bg = false, set = [];
    // in a script, the shell's own messages name the script and the line, as bash's do: ./tidy.sh: line 2: cd: …
    var where = this.inScript && tokens.length && typeof tokens[0].ln === 'number' ? this.env[0] + ': line ' + (tokens[0].ln + 1) + ': ' : null;
    var said = function (msg) { return !where ? msg : /^bash: /.test(msg) ? where + msg.slice(6) : /^[^\s:]+: command not found$/.test(msg) ? where + msg : msg; };
    this.subCode = null;
    try {
      for (i = 0; i < tokens.length; i++) {
        t = tokens[i];
        if (!t.op) { words.push(t); continue; }
        if (t.op === '2>&1') { redirs.push({ op: t.op }); continue; }
        if (t.op === '>&2' || t.op === '1>&2') { redirs.push({ op: '>&2' }); continue; }      // what it prints goes to the error stream, as a script's warnings should
        if (t.op === '&') { if (i !== tokens.length - 1) throw new Fail('bash: on this practice machine an & goes at the very end of the line'); bg = true; continue; }
        if (t.op === '<<') { doc = t; i++; continue; }
        if (!tokens[i + 1] || tokens[i + 1].op) throw new Fail('bash: syntax error near unexpected token `newline\'', 2);
        redirs.push({ op: t.op, to: this.word(tokens[++i])[0] });
      }
      while (words.length && this.arrayAssign(words)) { }                                   // name=(a b c), name+=(d), name[2]=e
      if (!words.length) { m = this.subCode !== null ? this.subCode : 0; this.status = m; return { out: '', err: '', code: m }; }
      words.forEach(function (w) { if (w.w[0].q === 0 && /^[A-Za-z_]\w*=/.test(w.w[0].s)) w.whole = true; argv = argv.concat(self.word(w)); });   // a value being stored is never split
      while (argv.length && words[0].w[0].q === 0 && (m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(argv[0]))) { this.env[m[1]] = m[2]; set.push(argv[0]); argv.shift(); words.shift(); if (!words.length) break; }
      if (argv.length && words.length && plain(words[0]) !== null && has(this.alias, argv[0])) {      // an alias stands for the start of a command
        t = lex(this.alias[argv[0]]);
        if (t.some(function (x) { return x.op; })) throw new Fail('bash: on this practice machine an alias stands for one command and its options, with no pipes or redirects');
        m = []; t.forEach(function (x) { m = m.concat(self.word(x)); }); argv = m.concat(argv.slice(1));
      }
      // bash -x: + before each command (one more inside $( )), with any word that needs them in single quotes, as bash shows them
      if (this.opts.x) this.pend.push(new Array((this.subs || 0) + 2).join('+') + ' ' + (argv.length ? argv.map(xq) : set.map(function (a) { var k = a.indexOf('='); return a.slice(0, k + 1) + xq(a.slice(k + 1)); })).join(' '));
      if (bg && argv.length) { this.pend.push(this.background(argv)); argv = []; }      // the job's number and process ID go to the screen, never down a pipe
      redirs.forEach(function (r) { if (r.op === '<') stdin = self.read(r.to, 'bash'); else if (r.op === '>&2') res.piped = true; else if (r.op !== '2>&1') { self.writable(r.to, 'bash'); if (r.op !== '2>' && r.op !== '2>>') res.piped = true; if (r.op !== '>' && r.op !== '>>') res.errTo = true; } });
      if (doc) stdin = doc.raw ? (doc.doc || '') : self.vars((doc.doc || '').replace(/\\\$/g, DOLLAR)).split(DOLLAR).join('$');
      // > empties a file before the command starts, as the shell does: so sort list > list leaves list empty
      redirs.forEach(function (r) { var n; if ((r.op === '>' || r.op === '&>') && argv.length && (n = self.node(r.to)) && n.t === 'f' && r.to !== '/dev/null') { if (r.op === '>' && stdin === null && argv.slice(1).some(function (a) { return self.node(a) === n; })) n.data = ''; } });
      ran = true;
      if (argv.length) res.out = this.run(argv, stdin, res) || '';
      else if (this.subCode !== null) res.code = this.subCode;                 // x=$(cmd): the assignment fails if the command did
    } catch (e) {
      if (!(e instanceof Fail)) throw e;
      if (e.msg) res.err.push(said(e.msg));
      res.code = e.code; res.out = res.out || ''; blocked = !ran;
      if (e.stop && this.inScript) this.flow = { t: 'stop', code: 1 };      // ${name:?message}: a script goes no further without it
    }
    errText = res.err.join('\n');
    if (!blocked && redirs.some(function (r) { return r.op === '>&2'; })) { m = res.out.replace(/\n$/, ''); if (m !== '') errText = (errText ? errText + '\n' : '') + m; res.out = ''; }
    // a redirect is done by your own shell, which is why sudo in front of the command doesn't help it
    if (!blocked && redirs.some(function (r) { return r.op === '2>&1'; })) { res.out = (errText ? errText + '\n' : '') + res.out; errText = ''; }
    if (!blocked) redirs.forEach(function (r) {
      try {
        if (r.op === '2>&1' || r.op === '>&2') return;
        else if (r.op === '>' || r.op === '>>') { self.write(r.to, res.out, r.op === '>>', 'bash'); res.out = ''; }
        else if (r.op === '2>' || r.op === '2>>') { self.write(r.to, errText ? errText + '\n' : '', r.op === '2>>', 'bash'); errText = ''; }
        else if (r.op === '&>') { self.write(r.to, (errText ? errText + '\n' : '') + res.out, false, 'bash'); res.out = ''; errText = ''; }
      } catch (e) { if (!(e instanceof Fail)) throw e; errText = (errText ? errText + '\n' : '') + said(e.msg); }
    });
    if (errText && !(res.info && !res.code)) this.err = errText;     // a tool that reports its progress on stderr (gpg) hasn't failed
    return { out: res.out, err: errText, code: res.code };
  };
  /* Storing into an array, at the start of a command. Takes the words it uses off the front, and says whether it found one. */
  P.arrayAssign = function (words) {
    var self = this, p0 = words[0].w[0], m, end = -1, k, last, toks, elems = [], a, idx, tok;
    if (!p0 || p0.q !== 0) return false;
    if ((m = /^([A-Za-z_]\w*)\[([^\]]+)\]=/.exec(p0.s))) {                                // name[i]=value
      idx = this.arith(m[2]);
      tok = { w: words[0].w.map(function (p, j) { return { s: j === 0 ? p.s.slice(m[0].length) : p.s, q: p.q }; }) }; tok.whole = true;
      a = has(this.arrays, m[1]) ? this.arrays[m[1]] : has(this.env, m[1]) ? [this.env[m[1]]] : [];
      if (idx < 0) idx += a.length;
      if (idx < 0) throw new Fail('bash: ' + m[1] + '[' + m[2] + ']: bad array subscript');
      a[idx] = this.word(tok).join(' '); this.arrays[m[1]] = a; delete this.env[m[1]];
      words.shift(); return true;
    }
    if (!(m = /^([A-Za-z_]\w*)(\+?)=\(/.exec(p0.s))) return false;
    for (k = 0; k < words.length; k++) { last = words[k].w[words[k].w.length - 1]; if (last.q === 0 && /\)$/.test(last.s) && !(k === 0 && words[0].w.length === 1 && last.s === m[0])) { end = k; break; } }
    if (end < 0) throw new Fail('bash: the list for ' + m[1] + ' is opened with ( and never closed with ). On this practice machine, keep it on one line', 2);
    toks = words.slice(0, end + 1).map(function (w) { return { w: w.w.map(function (p) { return { s: p.s, q: p.q }; }) }; });
    toks[0].w[0].s = toks[0].w[0].s.slice(m[0].length);
    last = toks[end].w[toks[end].w.length - 1]; last.s = last.s.slice(0, -1);
    toks.forEach(function (t) { t.w = t.w.filter(function (p) { return p.s !== '' || p.q !== 0; }); if (t.w.length) elems = elems.concat(self.word(t)); });
    a = m[2] ? this.items(m[1]) : [];
    this.arrays[m[1]] = a.concat(elems); delete this.env[m[1]];
    words.splice(0, end + 1);
    return true;
  };
  P.run = function (argv, stdin, res) {
    var name = argv[0], args = argv.slice(1), was = this.su, fn;
    if (name === 'sudo') {
      if (!args.length) throw new Fail('usage: sudo command');
      if (/^-/.test(args[0])) return this.sudoOpts(args, stdin, res);      // sudo -u kim …, sudo -l: in the part for Linux Level 5
      this.sudoWarn(res);
      this.su = true;
      try { return this.run(args, stdin, res); } finally { this.su = was; }
    }
    if (name.indexOf('/') >= 0) { if (this.abs(name).indexOf('/usr/bin/') !== 0) return this.script(name, args, true, res); name = this.abs(name).slice(9); }
    if (name === 'bash' || name === 'sh') {
      fn = {}; while (args.length && /^-[xeu]+$/.test(args[0])) { args[0].slice(1).split('').forEach(function (c) { fn[c] = true; }); args = args.slice(1); }
      if (!args.length) throw new Fail(name + ': give it the name of a script to run');
      return this.script(args[0], args.slice(1), false, res, fn);
    }
    if (name === 'sim' && !this.setupMode) throw new Fail('sim: command not found', 127);
    if (has(this.funcs, name)) return this.callFn(name, args, stdin, res);
    fn = CMDS[name];
    if (!fn && (was = this.onPath(name))) return this.script(was, args, true, res);
    if (OPTIONAL[name] && !this.pkgs[OPTIONAL[name]]) throw new Fail("Command '" + name + "' not found, but can be installed with:\nsudo apt install " + OPTIONAL[name], 127);
    if (!fn) throw new Fail(name + ': command not found', 127);
    if (args[0] === '--help' && MAN[name]) return MAN[name] + '\n';
    return fn.call(this, args, stdin, res, name);
  };
  P.onPath = function (name) {                           // a script of your own, found by looking through the folders in PATH
    var dirs = String(this.env.PATH || '').split(':'), i, p, n;
    for (i = 0; i < dirs.length; i++) {
      if (!dirs[i] || dirs[i] === '/usr/bin' || dirs[i] === '/bin') continue;
      p = dirs[i].replace(/\/$/, '') + '/' + name; n = this.node(p);
      if (n && n.t === 'f' && (n.mode & 73)) return p;
    }
    return null;
  };
  P.background = function (argv) {                       // command & : it's set going, and the prompt comes straight back
    var ni = 0, ns; if (argv[0] === 'nice' && argv.length > 1) { ns = niceSplit(argv, this.su); argv = ns.argv; ni = ns.ni; }      // nice -n 10 job &: the job runs with a lower priority
    var id = this.jobs.length ? this.jobs[this.jobs.length - 1].id + 1 : 1, pid = 2294 + id * 7, hup = argv[0] !== 'nohup', cmd = (hup ? argv : argv.slice(1)).join(' ');     // the same job gets the same process ID whatever else has gone on
    if (!cmd) throw new Fail('nohup: missing operand');
    while (this.procs.some(function (p) { return p.pid === pid; })) pid++;
    this.jobs.push({ id: id, pid: pid, cmd: cmd, hup: hup });
    this.procs.push({ pid: pid, user: this.me(), cpu: 0.0, mem: 0.1, cmd: cmd, job: id }); if (ni) this.procs[this.procs.length - 1].ni = ni;
    if (!hup) { this.write('nohup.out', '', true, 'nohup'); return '[' + id + '] ' + pid + "\nnohup: ignoring input and appending output to 'nohup.out'"; }
    return '[' + id + '] ' + pid;
  };
  P.script = function (path, args, direct, res, flags) {      // a script runs in a shell of its own: it sees exported variables, and what it changes stays behind
    var self = this, n = this.get(path, 'bash'), out = [], was, code = null, errs = [];
    if (n.t === 'd') throw new Fail('bash: ' + path + ': Is a directory', 126);
    if (direct && !(n.mode & 73)) throw new Fail('bash: ' + path + ': Permission denied', 126);
    if (!this.can(n, 'r')) throw new Fail('bash: ' + path + ': Permission denied', 126);
    if (++this.depth > 6) { this.depth--; throw new Fail('bash: scripts are calling each other too deeply'); }
    was = { env: this.env, exported: this.exported, cwd: this.cwd, args: this.args, inScript: this.inScript, loops: this.loops, inq: this.inq, funcs: this.funcs, alias: this.alias, opts: this.opts, cond: this.cond, locals: this.locals, arrays: this.arrays, traps: this.traps, optpos: this.optpos, umask: this.umask };
    this.env = {}; this.exported = {}; this.funcs = {}; this.alias = {}; this.opts = flags || {}; this.cond = 0; this.locals = null; this.arrays = {}; this.traps = {}; this.optpos = 1;
    keys(was.exported).forEach(function (k) { self.exported[k] = 1; if (has(was.env, k)) self.env[k] = was.env[k]; });
    this.env[0] = path; this.env.OPTIND = '1'; args.forEach(function (a, k) { self.env[k + 1] = a; });
    this.args = args; this.inScript = true; this.loops = 0; this.inq = null;
    was.sink = this.errSink; if (res && (res.piped || res.errTo)) this.errSink = errs;      // sent somewhere else: its errors are kept apart from what it prints
    try {
      chunks(lines(n.data)).some(function (c) {
        var o = self.exec(c.join('\n'), c.at); self.hist.pop(); if (o !== '') out.push(o);
        if (self.flow) { code = self.flow.code === undefined ? self.status : self.flow.code; self.flow = null; return true; }
        return false;
      });
      if (code === null) code = this.status;
      if (this.traps.EXIT !== undefined) {               // trap '…' EXIT: runs as the script finishes, however it finishes
        var last = this.traps.EXIT, o2; delete this.traps.EXIT;
        this.status = code; o2 = this.exec(last); this.hist.pop(); if (o2 !== '') out.push(o2);
        if (this.flow && this.flow.t === 'exit') code = this.flow.code;
        this.flow = null;
      }
    } finally {
      this.errSink = was.sink; this.depth--; this.env = was.env; this.exported = was.exported; this.cwd = was.cwd; this.args = was.args; this.inScript = was.inScript; this.loops = was.loops; this.inq = was.inq; this.funcs = was.funcs; this.alias = was.alias; this.opts = was.opts; this.cond = was.cond; this.locals = was.locals; this.arrays = was.arrays; this.traps = was.traps; this.optpos = was.optpos; this.umask = was.umask; }
    if (res) { res.code = code; if (errs.length) res.err = res.err.concat(errs); }
    return out.length ? out.join('\n') + '\n' : '';
  };

