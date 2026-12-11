  /* ════════════ Python (Skulpt) ════════════ */
  function pyRepr(v) {
    try {
      if (v === undefined || v === null) return null;
      var tn = v.tp$name;
      if (tn === 'function' || tn === 'builtin_function_or_method' || tn === 'method') return 'function';
      if (tn === 'module' || tn === 'type') return null;
      return clip(Sk.ffi.remapToJs(Sk.builtin.repr(v)), 48);
    } catch (e) { return null; }
  }
  function pySnap(s, gbl) {
    var vars = [], seen = {}, k, r, name;
    var take = function (o, local) {
      if (!o) return;
      for (k in o) {
        if (k.charAt(0) === '$' || k.slice(0, 2) === '__') continue;
        name = k.replace(/_\$rw\$$/, '');
        if (seen[name]) continue;
        r = pyRepr(o[k]);
        if (r === null) continue;
        seen[name] = 1; vars.push([name, r, local]);
      }
    };
    if (s && s.$tmps) take(s.$tmps, true);
    take(gbl, false);
    return vars;
  }

  /* Skulpt prints a decimal number to sixteen significant figures, so 0.94 came out as 0.9399999999999999 and round(x, 2) looked broken.
     Python itself prints the shortest text that reads back as the same number. This puts that right, once, when the engine is first used. */
  function pyFloats(Skx) {
    var F = Skx.builtin && Skx.builtin.float_ && Skx.builtin.float_.prototype;
    if (!F || F.loopStr) return;
    var old = F.str$;
    F.loopStr = true;
    F.str$ = function (base, sign) {
      var v = this.v;
      if (typeof v !== 'number' || !isFinite(v) || (base !== undefined && base !== 10)) return old.call(this, base, sign);
      var b = sign === false ? Math.abs(v) : v, a = Math.abs(b), c;
      if (a !== 0 && (a >= 1e16 || a < 1e-4)) c = b.toExponential().replace(/e([-+])(\d)$/, 'e$10$2');     // 1e+16 and 1e-05, as Python writes them
      else { c = String(b); if (c.indexOf('.') < 0) c += '.0'; }
      if (v === 0 && 1 / v === -Infinity && sign !== false) c = '-' + c;
      return c;
    };
  }
  /* Skulpt pauses a long run every 100 ms, so that the page can repaint. Its check for a pause sits at the top of each frame's loop, ahead
     of the code that picks up what a called function gave back, and the pause didn't keep that value. When a pause fell just as a function
     returned, or while one was itself paused, the value was lost, and loops inside functions quietly stopped early: the same program gave
     different answers on a slow phone. This carries the value through the pause. */
  function pyPauses(Skx) {
    if (!Skx.compile || Skx.compile.loopPauses) return;
    var old = Skx.compile, from = "var $susp = $saveSuspension({data: {type: 'Sk.yield'}, resume: function() {}},",
      to = "var $susp = $saveSuspension({data: {type: 'Sk.yield'}, resume: (function ($r0) { return function () { return $r0; }; })(typeof $ret === 'undefined' ? undefined : $ret)},";
    var compile = function () { var r = old.apply(this, arguments); if (r && typeof r.code === 'string') r.code = r.code.split(from).join(to); return r; };
    compile.loopPauses = true;
    Skx.compile = compile;
  }
  /* Skulpt shifted a whole number right with JavaScript's own >>, which only works on 32 bits: (2 ** 40) >> 8 gave 0, and 3 >> 32 gave 3.
     Python shifts the whole number, so these are worked out by halving instead (whole numbers too big for that already went another way). */
  function pyShift(Skx) {
    var I = Skx.builtin && Skx.builtin.int_ && Skx.builtin.int_.prototype;
    if (!I || I.loopShift) return;
    var old = I.nb$rshift;
    I.loopShift = true;
    I.nb$rshift = function (o) {
      var a = this.v, k = o && o.v;
      if (typeof a === 'number' && typeof k === 'number' && o instanceof Skx.builtin.int_ && k >= 0 && (k >= 32 || a > 2147483647 || a < -2147483648))
        return new Skx.builtin.int_(k >= 54 ? (a < 0 ? -1 : 0) : Math.floor(a / Math.pow(2, k)));
      return old.call(this, o);
    };
  }
  /* opts: onOut(text), input(prompt)->Promise<string>, inputs[] (preset answers), limit ms, trace bool, files { path: source } (modules of a course's own) */
  function runPy(code, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var Skx = (typeof Sk !== 'undefined') ? Sk : null;
      if (!Skx || !Skx.misceval) { resolve({ out: '', screen: '', err: 'ENGINE', line: null, steps: [] }); return; }
      pyFloats(Skx); pyPauses(Skx); pyShift(Skx);
      var out = '', screen = '', steps = [], gbl = null;
      var presets = opts.inputs ? opts.inputs.slice() : null;
      var show = function (t) { screen += t; if (opts.onOut) opts.onOut(t); };
      var conf = {
        output: function (t) {
          if (out.length > 20000) { Skx.execLimit = 1; return; }
          out += t; show(t);
        },
        read: function (f) {
          // modules of a course's own (opts.files, such as the practice Pico's machine and time) come first, and hide Skulpt's of the same name
          if (opts.files && opts.files[f] !== undefined) return opts.files[f];
          if (opts.files && opts.files[f.replace(/\.js$/, '.py')] !== undefined) throw "File not found: '" + f + "'";
          if (!Skx.builtinFiles || Skx.builtinFiles.files[f] === undefined) throw "File not found: '" + f + "'";
          return Skx.builtinFiles.files[f];
        },
        __future__: Skx.python3,
        inputfun: function (p) {
          if (presets) { var v = presets.length ? String(presets.shift()) : ''; show(p + v + '\n'); return Promise.resolve(v); }
          if (!opts.input) return Promise.resolve('');
          return opts.input(p).then(function (v2) { screen += p + v2 + '\n'; Skx.execStart = new Date(); return v2; });
        },
        inputfunTakesPrompt: true,
        execLimit: opts.limit || 4000, killableWhile: true, killableFor: true, yieldLimit: 100,
        debugging: !!opts.trace,
        breakpoints: function (f) { return !!opts.trace && f === '<stdin>.py' && steps.length < TRACE_CAP; }
      };
      Skx.configure(conf);
      Skx.execStart = new Date();
      var handlers = opts.trace ? {
        'Sk.debug': function (susp) {
          var s = susp;
          while (s.child && s.child.$lineno !== undefined) s = s.child;
          gbl = s.$gbl || gbl;
          steps.push({ line: s.$lineno, vars: pySnap(s, gbl), out: screen.length });
          return null;
        }
      } : undefined;
      var done = function (err) {
        var line = null;
        if (err) {
          var m = String(err).match(/on line (\d+)/);
          line = m ? +m[1] : (err.traceback && err.traceback[0] && err.traceback[0].lineno) || null;
        }
        var res = { out: out, screen: screen, err: err ? String(err) : null, line: line, steps: steps };
        if (err && err.traceback) res.tb = err.traceback;
        if (opts.trace) {
          res.more = steps.length >= TRACE_CAP;
          steps.push({ line: err ? line : null, vars: pySnap(null, gbl), out: screen.length, end: true, err: res.err });
        }
        resolve(res);
      };
      try {
        Skx.misceval.asyncToPromise(function () {
          return Skx.importMainWithBody('<stdin>', false, code, true);
        }, handlers).then(function () { done(null); }, function (e) { done(e || 'Error'); });
      } catch (e) { done(e); }
    });
  }

  /* Some of Skulpt's error messages are worded as Python 2 or an older Python 3 had them. The Python and AI courses show Python 3.13's words,
     which a learner's own computer prints (the practice Pico keeps Skulpt's, which are nearer MicroPython's). */
  function friendlyCpy(err, code) {
    var f = friendlyPy(err, code), d = f.detail || '', m, q = function (s) { return "'" + s + "'"; };
    var src = f.line ? String(code || '').split('\n')[f.line - 1] || '' : '';
    if (f.name === 'ExternalError' && (m = d.match(/^(\w+): ([\s\S]*)$/))) { f.name = m[1]; d = m[2]; }
    if ((m = d.match(/^cannot concatenate '(\w+)' and '(\w+)' objects$/))) d = 'can only concatenate ' + m[1] + ' (not "' + m[2] + '") to ' + m[1];
    else if ((m = d.match(/^(.*\(\)) missing (\d+) required arguments?: (.+)$/))) {
      var ns = m[3].split(/,\s*/).map(q);
      d = m[1] + ' missing ' + m[2] + ' required positional argument' + (ns.length > 1 ? 's' : '') + ': ' + (ns.length > 2 ? ns.slice(0, -1).join(', ') + ', and ' + ns[ns.length - 1] : ns.join(' and '));
    }
    else if ((m = d.match(/^local variable '(\w+)' referenced before assignment$/))) d = 'cannot access local variable ' + q(m[1]) + ' where it is not associated with a value';
    else if ((m = d.match(/^'(\w+)' does not support item assignment$/))) d = q(m[1]) + ' object does not support item assignment';
    else if ((m = d.match(/^__str__ should return str \(returned (\w+)\)$/))) d = '__str__ returned non-string (type ' + m[1] + ')';
    else if (/^m(in|ax)\(\) arg is an empty sequence$/.test(d)) d = (/\bmax\s*\(/.test(src) && !/\bmin\s*\(/.test(src) ? 'max' : 'min') + '() iterable argument is empty';
    else if (f.name === 'ImportError' && (m = d.match(/^No module named (\S+)$/))) { f.name = 'ModuleNotFoundError'; d = 'No module named ' + q(m[1].replace(/^'|'$/g, '')); }
    else if (f.name === 'KeyError' && !/^(-?[\d.]+|True|False|None|\(.*\)|'.*'|".*")$/.test(d)) d = q(d);
    f.detail = d.replace(/ were {2}given/, ' were given');
    return f;
  }
  function friendlyPy(err, code) {
    var m = String(err);
    var lm = m.match(/ on line (\d+)/);
    var line = lm ? +lm[1] : null;
    var name = (m.match(/^(\w+):/) || [])[1] || 'Error';
    var detail = m.replace(/^\w+:\s*/, '').replace(/ on line \d+$/, '');
    var lines = String(code || '').split('\n');
    var src = line ? (lines[line - 1] || '') : '';
    var prev = line > 1 ? (lines[line - 2] || '') : '';
    var bare = stripComments(src, 'py'), bprev = stripComments(prev, 'py');
    var L = line ? 'line ' + line : 'your code', LC = L.charAt(0).toUpperCase() + L.slice(1);
    var tip = '';
    var count = function (s, ch) { return s.split(ch).length - 1; };
    var indent = function (s) { return (s.match(/^[ \t]*/) || [''])[0].length; };
    var G = LANG.py;

    if (/TimeLimitError/.test(m)) {
      name = 'Stopped'; detail = 'Your code ran for too long';
      tip = 'It was stopped after a few seconds. That usually means a loop that never ends. Check that something inside the loop changes each time round.';
    } else if (/NameError/.test(m)) {
      var n = (m.match(/name '([^']+)'/) || [])[1] || '';
      var low = n.toLowerCase(), cap = n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
      if (n !== low && (G.BI[low] === 1 || G.KW[low] === 1)) tip = 'Python is fussy about capitals. It’s `' + low + '`, not `' + n + '`.';
      else if (G.CONST[cap] === 1 && G.CONST[n] !== 1) tip = 'It needs a capital first letter: `' + cap + '`.';
      else tip = 'Python doesn’t know anything called `' + n + '`. Check the spelling and the capitals. If it’s meant to be text, it needs quotes around it.';
    } else if (/EOF in multi-line/.test(m)) {
      name = 'SyntaxError'; detail = 'something was opened and never closed'; line = null;
      var brp = brackets(String(code || ''), 'py');
      if (brp && brp.open) { line = brp.line; tip = 'The `' + brp.open + '` on line ' + brp.line + ' is never closed.'; }
      else tip = 'Python reached the end still waiting for a closing bracket or quote. Count your `(` and `)`.';
    } else if (/unindent does not match|IndentationError/.test(m)) {
      tip = 'The indent on ' + L + ' doesn’t line up with the lines above. Use four spaces for each level, which is one tap of the ⇥ key.';
    } else if (/bad token/.test(m)) {
      tip = 'There’s a character on ' + L + ' that Python doesn’t recognise. Curly quotes and odd symbols are the usual culprits.';
    } else if (/SyntaxError/.test(m)) {
      detail = 'Python couldn’t read this line';
      var dq = count(bare.replace(/\\"/g, ''), '"'), sq = count(bare.replace(/\\'/g, ''), "'");
      var open = count(bare, '(') - count(bare, ')') + count(bare, '[') - count(bare, ']') + count(bare, '{') - count(bare, '}');
      var pOpen = count(bprev, '(') - count(bprev, ')') + count(bprev, '[') - count(bprev, ']') + count(bprev, '{') - count(bprev, '}');
      if (dq % 2 === 1 || (sq % 2 === 1 && dq === 0)) tip = 'A string on ' + L + ' is missing its closing quote.';
      else if (pOpen > 0) tip = 'Line ' + (line - 1) + ' opens a bracket that never closes.';
      else if (open > 0) tip = LC + ' is missing a closing bracket.';
      else if (open < 0) tip = LC + ' has one closing bracket too many.';
      else if (/^\s*(if|elif|while)\b[^=!<>]*[^=!<>]=[^=]/.test(bare)) tip = 'To compare two things use `==`. A single `=` stores a value.';
      else if (/^\s*(if|elif|else|for|while|def)\b/.test(bare) && !/:\s*$/.test(bare)) tip = LC + ' needs a colon at the end.';
      else if (/:\s*$/.test(bprev) && indent(src) <= indent(prev)) tip = LC + ' needs indenting, because it belongs to the line above. Tap ⇥ at the start of it.';
      else if (indent(src) > indent(prev) && prev.trim() !== '' && !/:\s*$/.test(bprev)) tip = LC + ' is indented, but nothing above it starts a block. Remove the spaces at the start.';
      else if (/^\s*print\s+[^(\s]/.test(bare)) tip = '`print` needs round brackets: `print("...")`.';
      else tip = 'Look for a missing bracket, quote or colon on ' + L + ', or on the line just above it.';
    } else if (/TypeError/.test(m) && /concatenate|unsupported operand/.test(m)) {
      tip = /input\s*\(/.test(code || '') ? 'You’re mixing text and a number. Whatever comes from `input()` is text, so wrap it in `int()` before doing sums with it.'
        : 'You’re mixing text and a number with `+`. Use an f-string like `f"I had {cups} cups"`, or wrap the number in `str()`.';
    } else if (/TypeError/.test(m) && /takes (exactly|at least|at most|no)|positional argument|argument/.test(m)) {
      tip = 'A function was called with the wrong number of values. Check how many its `def` line asks for.';
    } else if (/TypeError/.test(m) && /not callable/.test(m)) {
      tip = 'You’ve put brackets after something that isn’t a function. Check for a missing `+` or comma before the bracket.';
    } else if (/ZeroDivisionError/.test(m)) {
      detail = 'division by zero'; tip = 'Nothing can be divided by zero. Check what the number underneath is at that point.';
    } else if (/ValueError/.test(m) && /invalid literal/.test(m)) {
      tip = 'Python tried to turn some text into a number, but the text isn’t a number.';
    } else if (/IndexError/.test(m)) {
      tip = 'You asked for an item that’s past the end. Counting starts at 0, so the last index is one less than the length.';
    } else if (/KeyError/.test(m)) {
      tip = 'That key isn’t in the dictionary. Keys have to match exactly, including capitals and quotes.';
    } else if (/AttributeError/.test(m)) {
      tip = /object has no attribute/.test(m) && /\bclass\b/.test(code || '') ? 'That object doesn’t have what comes after the dot. Check the spelling, and that it was set with `self.` inside `__init__`.' : 'That tool doesn’t exist for this kind of value. Check the spelling after the dot.';
    } else if (/ImportError|ModuleNotFoundError/.test(m)) {
      tip = 'That module isn’t available in this app.';
    } else if (/RecursionError|call stack/.test(m)) {
      name = 'Stopped'; detail = 'a function kept calling itself';
      tip = 'A function calls itself and never reaches a stopping point. Check that it has a base case, and that each call moves towards it.';
    } else if (/UnboundLocalError/.test(m)) {
      tip = 'A function is trying to change a variable that lives outside it. Pass the value in as an argument and `return` the new one instead.';
    } else if (/AssertionError/.test(m)) {
      tip = 'An `assert` found something that wasn’t true. The message says which check failed.';
    } else if (/\braise\b/.test(code || '') && /^(ValueError|TypeError|KeyError|Exception|RuntimeError)/.test(m)) {
      tip = 'Your code raised this error itself with `raise`, and nothing caught it. Wrap the call in `try` and `except` to deal with it.';
    } else {
      tip = 'Read the message, then look closely at ' + L + '.';
    }
    return { name: name, line: line, detail: detail, tip: tip };
  }

