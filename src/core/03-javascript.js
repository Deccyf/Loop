  /* ════════════ JavaScript (Sval interpreter, no eval needed) ════════════ */
  function jsFmt(v, inner, depth) {
    depth = depth || 0;
    if (typeof v === 'string') return inner ? "'" + v + "'" : v;
    if (typeof v === 'function') return inner || depth ? 'function' : '[Function' + (v.name ? ': ' + v.name : '') + ']';
    if (v === null || typeof v !== 'object') return String(v);
    if (depth > 2) return Array.isArray(v) ? '[…]' : '{…}';
    try {
      if (Array.isArray(v)) return '[' + v.map(function (x) { return jsFmt(x, true, depth + 1); }).join(', ') + ']';
      var kind = v.constructor && v.constructor.name;   // Maps and Sets show what they hold, as Node.js does
      if (kind === 'Map' && typeof v.forEach === 'function' && typeof v.size === 'number') {
        var mp = []; v.forEach(function (val, key) { mp.push(jsFmt(key, true, depth + 1) + ' => ' + jsFmt(val, true, depth + 1)); });
        return 'Map(' + v.size + ') {' + mp.join(', ') + '}';
      }
      if (kind === 'Set' && typeof v.forEach === 'function' && typeof v.size === 'number') {
        var sp = []; v.forEach(function (val) { sp.push(jsFmt(val, true, depth + 1)); });
        return 'Set(' + v.size + ') {' + sp.join(', ') + '}';
      }
      if (v instanceof Error) return v.name + ': ' + v.message;
      var keys = Object.keys(v);
      var cn = v.constructor && v.constructor.name && v.constructor.name !== 'Object' ? v.constructor.name + ' ' : '';
      return cn + '{' + keys.map(function (k) { return k + ': ' + jsFmt(v[k], true, depth + 1); }).join(', ') + '}';
    } catch (e) { return String(v); }
  }

  var LOOPS = { ForStatement: 1, WhileStatement: 1, DoWhileStatement: 1, ForInStatement: 1, ForOfStatement: 1 };
  function jsNames(ast) {
    var names = [], seen = { __L: 1 };
    var add = function (p) {
      if (!p) return;
      if (p.type === 'Identifier') { if (!seen[p.name] && names.length < 16) { seen[p.name] = 1; names.push(p.name); } }
      else if (p.type === 'ObjectPattern') p.properties.forEach(function (q) { add(q.value || q.argument); });
      else if (p.type === 'ArrayPattern') p.elements.forEach(add);
      else if (p.type === 'AssignmentPattern') add(p.left);
      else if (p.type === 'RestElement') add(p.argument);
    };
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (typeof n.type !== 'string') return;
      if (n.type === 'VariableDeclarator') add(n.id);
      if (n.type === 'FunctionDeclaration') add(n.id);
      if (n.params) n.params.forEach(add);
      if (n.type === 'CatchClause') add(n.param);
      for (var k in n) walk(n[k]);
    })(ast);
    return names;
  }
  function jsInstrument(ast, code, probe, tpl) {
    var starts = [0], i;
    for (i = 0; i < code.length; i++) if (code.charAt(i) === '\n') starts.push(i + 1);
    var lineOf = function (pos) { var lo = 0, hi = starts.length - 1; while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo + 1; };
    var mk = function (pos) {
      var args = [{ type: 'Literal', value: lineOf(pos), raw: String(lineOf(pos)) }];
      if (probe) args.push(JSON.parse(JSON.stringify(probe)));
      return { type: 'ExpressionStatement', marker: true, expression: { type: 'CallExpression', optional: false, callee: { type: 'Identifier', name: '__L' }, arguments: args } };
    };
    var chain = 0;
    var back = function (c) {
      return tpl && !chain && c && (c.type === 'CallExpression' || c.type === 'NewExpression') && !c.marker && !c.optional && !(c.callee && c.callee.type === 'Super')
        ? { type: 'CallExpression', marker: true, optional: false, callee: { type: 'Identifier', name: '__K' }, arguments: [c, { type: 'Literal', value: lineOf(c.start), raw: String(lineOf(c.start)) }] } : c;
    };
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (var q = 0; q < n.length; q++) { walk(n[q]); n[q] = back(n[q]); } return; }
      if (typeof n.type !== 'string' || n.marker) return;
      var ch = n.type === 'ChainExpression' || n.type === 'TaggedTemplateExpression'; if (ch) chain++;
      for (var k in n) { var v = n[k]; if (v && typeof v === 'object') { walk(v); if (!Array.isArray(v)) n[k] = back(v); } }
      if (ch) chain--;
      var wrap = function (key) {
        var b = n[key];
        if (b && b.type !== 'BlockStatement' && !(key === 'alternate' && b.type === 'IfStatement')) n[key] = { type: 'BlockStatement', body: [mk(b.start), b] };
      };
      if (tpl && (n.type === 'ClassDeclaration' || n.type === 'ClassExpression') && n.superClass && n.body && n.body.body &&
        !n.body.body.some(function (mm) { return mm.kind === 'constructor'; })) n.body.body.unshift(JSON.parse(JSON.stringify(tpl.ctor)));
      if (LOOPS[n.type]) { wrap('body'); if (n.body.type === 'BlockStatement' && !n.body.body.length) n.body.body.push(mk(n.start)); }
      if (n.type === 'IfStatement') { wrap('consequent'); wrap('alternate'); }
      var list = n.type === 'Program' || n.type === 'BlockStatement' ? 'body' : n.type === 'SwitchCase' ? 'consequent' : null;
      if (list) {
        var o = [];
        n[list].forEach(function (s) {
          if (!s.marker && s.type !== 'EmptyStatement' && s.type !== 'FunctionDeclaration' && s.type !== 'ClassDeclaration') o.push(mk(s.start));
          o.push(s);
        });
        n[list] = o;
      }
    })(ast);
    if (probe) ast.body.push({ type: 'ExpressionStatement', marker: true, expression: { type: 'CallExpression', optional: false, callee: { type: 'Identifier', name: '__E' }, arguments: [JSON.parse(JSON.stringify(probe))] } });
  }

  function runJs(code, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var SvalX = (typeof Sval !== 'undefined') ? Sval : null;
      if (!SvalX) { resolve({ out: '', screen: '', err: 'ENGINE', line: null, steps: [] }); return; }
      var out = '', steps = [], cur = null, ticks = 0, t0 = Date.now(), limit = opts.limit || 2500;
      var presets = opts.inputs ? opts.inputs.slice() : [];
      var emit = function (t) {
        if (out.length > 20000) throw { name: 'TimeLimitError', message: 'too much output' };
        out += t; if (opts.onOut) opts.onOut(t);
      };
      var log = function () { emit(Array.prototype.map.call(arguments, function (a) { return jsFmt(a); }).join(' ') + '\n'); };
      var snap = function (o) {
        var vars = [], k, v;
        for (k in o) { v = o[k]; if (v === undefined) continue; vars.push([k, clip(jsFmt(v, true), 48), false]); }
        return vars;
      };
      var last = {}, fin = null, finished = false;
      // Timers run on a pretend clock: nothing really waits, but callbacks fire in the right order, after the main script and any promise callbacks.
      var timers = [], clock = 0, tid = 0, alive = {}, realLater = setTimeout, onReject = null;
      var addTimer = function (id, at, fn, args) { if (timers.length < 500) timers.push({ id: id, at: at, seq: ++tid, fn: fn, args: args }); };
      var finish = function (e) {
        if (finished) return; finished = true;
        if (onReject && typeof removeEventListener === 'function') removeEventListener('unhandledrejection', onReject);
        var err = null, line = null;
        if (e) {
          var nm = (e && e.name) || 'Error', msg = (e && e.message) || String(e);
          var lm = /\((\d+):(\d+)\)\s*$/.exec(msg);
          if (nm === 'SyntaxError' && lm) { line = +lm[1]; msg = msg.replace(/\s*\(\d+:\d+\)\s*$/, ''); }
          else line = cur;
          err = nm + ': ' + msg + (line ? ' on line ' + line : '');
        }
        var res = { out: out, screen: out, err: err, line: line, steps: steps };
        if (opts.trace) { res.more = steps.length >= TRACE_CAP; steps.push({ line: err ? line : null, vars: snap(err ? last : (fin || last)), out: out.length, end: true, err: err }); }
        resolve(res);
      };
      var it, ast;
      try {
        it = new SvalX({ ecmaVer: 'latest', sandBox: true });
        ast = it.parse(code);
      } catch (e) { finish(e); return; }
      try {
        var probe = null;
        if (opts.trace) {
          var names = jsNames(ast);
          probe = it.parse('(function(){var o={};' + names.map(function (n) { return 'try{o["' + n + '"]=' + n + '}catch(e){}'; }).join('') + 'return o})').body[0].expression;
        }
        // A constructor for subclasses that have none: the interpreter forgets to pass arguments up to the parent otherwise.
        var ctor = it.parse('class A extends B { constructor(...a) { super(...a); } }').body[0].body.body[0];
        ctor.value.marker = true;
        var tpl = { ctor: ctor };
        jsInstrument(ast, code, probe, tpl);
        it.import({
          console: { log: log, info: log, warn: log, error: log, debug: log },
          alert: function (m) { emit(String(m) + '\n'); },
          prompt: function (m) { var v = presets.length ? String(presets.shift()) : ''; emit((m === undefined ? '' : String(m)) + v + '\n'); return v; },
          setTimeout: function (fn, ms) { var id = ++tid; addTimer(id, clock + (+ms || 0), fn, Array.prototype.slice.call(arguments, 2)); return id; },
          clearTimeout: function (id) { timers = timers.filter(function (t) { return t.id !== id; }); },
          setInterval: function (fn, ms) {
            var id = ++tid, n = 0, gap = Math.max(1, +ms || 0);
            var tick = function () { fn(); if (alive[id] && ++n < 100) addTimer(id, clock + gap, tick, []); };
            alive[id] = true; addTimer(id, clock + gap, tick, []); return id;
          },
          clearInterval: function (id) { delete alive[id]; timers = timers.filter(function (t) { return t.id !== id; }); },
          __E: function (p) { try { fin = p(); } catch (e) { fin = {}; } },
          __K: function (v, l) { cur = l; return v; },
          __L: function (line, p) {
            cur = line;
            if ((++ticks & 1023) === 0 && Date.now() - t0 > limit) throw { name: 'TimeLimitError', message: 'ran too long' };
            if (ticks > 4000000) throw { name: 'TimeLimitError', message: 'ran too long' };
            if (p && steps.length < TRACE_CAP) { try { last = p(); } catch (e) { last = {}; } steps.push({ line: line, vars: snap(last), out: out.length }); }
          }
        });
        it.run(ast);
        if (!timers.length && !/\b(async|await|Promise|then)\b/.test(code)) { finish(null); return; }
        if (typeof addEventListener === 'function') {
          onReject = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); finish(ev && ev.reason ? ev.reason : { name: 'Error', message: 'a promise was rejected and nothing caught it' }); };
          addEventListener('unhandledrejection', onReject);
        }
        var rounds = 0, idle = 0;
        var drain = function () {
          realLater(function () {
            if (finished) return;
            if (++rounds > 1500 || Date.now() - t0 > limit + 1500) { finish({ name: 'TimeLimitError', message: 'ran too long' }); return; }
            if (!timers.length) { if (++idle >= 2) { finish(null); return; } drain(); return; }
            idle = 0;
            var best = 0;
            for (var i = 1; i < timers.length; i++) if (timers[i].at < timers[best].at || (timers[i].at === timers[best].at && timers[i].seq < timers[best].seq)) best = i;
            var t = timers.splice(best, 1)[0];
            clock = Math.max(clock, t.at);
            try { t.fn.apply(null, t.args); } catch (e) { finish(e); return; }
            drain();
          }, 0);
        };
        drain();
      } catch (e) { finish(e); }
    });
  }

  function friendlyJs(err, code) {
    var m = String(err);
    var lm = m.match(/ on line (\d+)$/);
    var line = lm ? +lm[1] : null;
    var name = (m.match(/^(\w+):/) || [])[1] || 'Error';
    var detail = m.replace(/^\w+:\s*/, '').replace(/ on line \d+$/, '');
    var lines = String(code || '').split('\n');
    var src = line ? (lines[line - 1] || '') : '';
    var bare = stripComments(src, 'js'), all = stripComments(String(code || ''), 'js');
    var L = line ? 'line ' + line : 'your code', LC = L.charAt(0).toUpperCase() + L.slice(1);
    var count = function (s, ch) { return s.split(ch).length - 1; };
    var tip = '', n;
    if (/TimeLimitError/.test(m)) {
      name = 'Stopped'; detail = 'Your code ran for too long';
      tip = 'It was stopped after a couple of seconds. That usually means a loop that never ends. Check that something inside the loop changes each time round.';
    } else if (name === 'SyntaxError') {
      var br = brackets(String(code || ''), 'js'), i, hit = null;
      detail = 'JavaScript couldn’t read this';
      if (/Unterminated string/.test(m)) tip = 'A string on ' + L + ' is missing its closing quote.';
      else if (/Unterminated template/.test(m)) tip = 'A backtick string is opened but never closed. Add the closing backtick.';
      else if (/already been declared/.test(m)) { n = (m.match(/'([^']+)'/) || [])[1] || 'that'; tip = 'You’ve already made a variable called `' + n + '`. To change it, leave off the `let`.'; }
      else if (/Unexpected character/.test(m)) tip = 'There’s a character on ' + L + ' that JavaScript doesn’t recognise.';
      else if (br && br.open) { line = br.line; tip = 'The `' + br.open + '` on line ' + br.line + ' is never closed.' + (br.open === '{' ? ' Every `{` needs a matching `}`.' : ''); }
      else if (br && br.extra) { line = br.line; tip = 'There’s a `' + br.extra + '` on line ' + br.line + ' with nothing to close.'; }
      else {
        for (i = 0; i < lines.length && !hit; i++) if (/^\s*(if|while|for)\b(?!\s*\()/.test(stripComments(lines[i], 'js'))) hit = i + 1;
        n = (m.match(/identifier '([^']+)'/) || [])[1];
        if (hit) { line = hit; tip = 'On line ' + hit + ', the test needs round brackets around it, like `if (score > 10) {`.'; }
        else if (n) {
          for (i = 0; i < lines.length && !hit; i++) if (new RegExp('[\\w)\\]"\'`]\\s+' + n.replace(/\$/g, '\\$') + '\\b').test(lines[i])) hit = i + 1;
          line = hit || line;
          tip = 'JavaScript didn’t expect `' + n + '` where it is' + (hit ? ' on line ' + hit : '') + '. Something is probably missing just before it, such as a comma, a `+` or a bracket.';
        }
        else if (/\b(if|while)\s*\([^=!<>]*[^=!<>]=[^=]/.test(bare)) tip = 'To compare two things use `===`. A single `=` stores a value.';
        else tip = 'Look for a missing bracket, quote or comma on ' + L + ', or on the line just above it.';
      }
    } else if (name === 'ReferenceError') {
      n = (m.match(/: (\S+) is not defined/) || [])[1] || '';
      if (/before initialization/.test(m)) tip = 'You’re using a variable above the line that creates it. Move the `let` line higher up.';
      else if (n === 'print') tip = 'In JavaScript it’s `console.log()`, not `print()`.';
      else if (n && n !== n.toLowerCase() && LANG.js.BI[n.toLowerCase()] === 1) tip = 'JavaScript is fussy about capitals. It’s `' + n.toLowerCase() + '`, not `' + n + '`.';
      else if (n === 'True' || n === 'False') tip = 'In JavaScript it’s lower case: `' + n.toLowerCase() + '`.';
      else tip = 'JavaScript doesn’t know anything called `' + n + '`. Check the spelling and the capitals. If it’s a new variable, create it with `let`. If it’s meant to be text, it needs quotes.';
    } else if (/Assignment to constant/.test(m)) {
      tip = 'A `const` can’t be given a new value. If it needs to change, create it with `let` instead.';
    } else if (/is not a function/.test(m)) {
      n = (m.match(/: (\S+) is not a function/) || [])[1] || '';
      tip = /^console\./i.test(n) ? '`' + n + '` isn’t something you can call. Check the spelling and the capitals: it’s `console.log`, all lower case.'
        : /\./.test(n) ? '`' + n + '` isn’t something you can call. Either the name after the dot is misspelt, or the value before the dot isn’t what you expect. Print it with `console.log` to see what it holds.'
        : '`' + n + '` isn’t a function, so it can’t be called with brackets. Check the spelling and the capitals.';
    } else if (/Cannot read propert/.test(m)) {
      tip = 'You’re using a dot on something that’s empty (undefined or null). Check the name just before the dot.';
    } else if (/call stack/.test(m)) {
      name = 'Stopped'; detail = 'a function kept calling itself'; tip = 'A function calls itself and never reaches a stopping point. Check that it has a base case, and that each call moves towards it.';
    } else if (name === 'Error' && /\bthrow\b/.test(String(code || ''))) {
      tip = 'Your code threw this error itself, and nothing caught it. Wrap the call in `try` and `catch` to deal with it.';
    } else {
      tip = 'Read the message, then look closely at ' + L + '.';
    }
    return { name: name, line: line, detail: detail, tip: tip };
  }

