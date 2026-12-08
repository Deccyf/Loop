  /* ════════════ TypeScript ════════════
     The real TypeScript compiler checks the types. ts-blank-space then swaps every type for spaces, so that what runs is plain JavaScript
     on the same lines as what was typed, and the JavaScript runner does the rest: output, timers, the step-through trace and its errors.
     The compiler is large, so the app fetches it the first time TypeScript is used (06-engines.js); the rest is in the page (engines/README.md).
     Only erasable syntax is allowed, as with Node.js's own type stripping and the erasableSyntaxOnly setting: no enum, namespace or
     parameter properties. Like an editor, and like tsc with noEmitOnError, nothing runs while there is a type error. */
  var tsLib = null, tsOld = null, TS_OPTS = null;
  function tsReady() {
    if (typeof tsBlankSpace !== 'function' && typeof LOOP_TS_BLANK === 'function' && typeof ts !== 'undefined') LOOP_TS_BLANK();
    return typeof ts !== 'undefined' && !!ts.createProgram && typeof tsBlankSpace === 'function' && typeof LOOP_TS_LIB === 'string';
  }
  function tsCheck(code) {
    if (!TS_OPTS) TS_OPTS = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, strict: true, noEmit: true, noLib: true, types: [], erasableSyntaxOnly: true };
    var files = { '/main.ts': code };
    var host = {
      getSourceFile: function (n) {
        if (n === '/lib.d.ts') return tsLib || (tsLib = ts.createSourceFile(n, LOOP_TS_LIB, ts.ScriptTarget.ES2022, false));
        return files[n] != null ? ts.createSourceFile(n, files[n], ts.ScriptTarget.ES2022, true) : undefined;
      },
      getDefaultLibFileName: function () { return '/lib.d.ts'; }, writeFile: function () { }, getCurrentDirectory: function () { return '/'; },
      getDirectories: function () { return []; }, fileExists: function (n) { return n === '/lib.d.ts' || files[n] != null; },
      readFile: function (n) { return n === '/lib.d.ts' ? LOOP_TS_LIB : files[n]; }, getCanonicalFileName: function (n) { return n; },
      useCaseSensitiveFileNames: function () { return true; }, getNewLine: function () { return '\n'; }
    };
    // the standard types are parsed once and kept; only the learner's file is new each time
    var p = ts.createProgram({ rootNames: ['/lib.d.ts', '/main.ts'], options: TS_OPTS, host: host, oldProgram: tsOld });
    tsOld = p;
    var sf = p.getSourceFile('/main.ts'), ds = p.getSyntacticDiagnostics(sf);
    if (!ds.length) ds = p.getSemanticDiagnostics(sf);
    return ds.map(function (d) {
      return { line: sf.getLineAndCharacterOfPosition(d.start || 0).line + 1, code: d.code, msg: ts.flattenDiagnosticMessageText(d.messageText, ' ') };
    });
  }
  /* A type error is reported the way tsc prints it, with the line on the end like the other languages' errors:
       error TS2322: Type 'string' is not assignable to type 'number'. on line 3 (and 1 more)
     The full list, up to five, goes to the console, as tsc would show it. */
  function runTs(code, opts) {
    opts = opts || {};
    if (!tsReady()) return Promise.resolve({ out: '', screen: '', err: 'ENGINE', line: null, steps: [] });
    var ds, js = null, bad = null;
    try { ds = tsCheck(String(code)); } catch (e) { ds = [{ line: 1, code: 0, msg: String((e && e.message) || e) }]; }
    if (!ds.length) {
      try { js = tsBlankSpace(String(code), function (n) { bad = n; }); } catch (e) { bad = e; }
      if (bad) ds = [{ line: 1, code: 1294, msg: 'This syntax is not allowed when \'erasableSyntaxOnly\' is enabled.' }];
    }
    if (ds.length) {
      var list = ds.slice(0, 5).map(function (d) { return 'line ' + d.line + ': error TS' + d.code + ': ' + d.msg; }).join('\n');
      if (opts.onOut) opts.onOut(list + '\n');
      var err = 'error TS' + ds[0].code + ': ' + ds[0].msg + ' on line ' + ds[0].line + (ds.length > 1 ? ' (and ' + (ds.length - 1) + ' more)' : '');
      var res = { out: '', screen: list, err: err, line: ds[0].line, steps: [], types: ds };
      if (opts.trace) { res.more = false; res.steps.push({ line: ds[0].line, vars: [], out: 0, end: true, err: err }); }
      return Promise.resolve(res);
    }
    return runJs(js, opts);
  }

  function friendlyTs(err, code) {
    var m = String(err);
    if (!/^error TS\d+/.test(m)) return friendlyJs(err, code);
    var num = +(m.match(/^error TS(\d+)/) || [])[1];
    var lm = m.match(/ on line (\d+)(?: \(and (\d+) more\))?$/), line = lm ? +lm[1] : null, more = lm && lm[2] ? +lm[2] : 0;
    var detail = m.replace(/^error TS\d+:\s*/, '').replace(/ on line \d+(?: \(and \d+ more\))?$/, '').replace(/\.$/, '');
    var q = function (i) { var all = detail.match(/'([^']*)'/g) || []; return all[i] ? all[i].slice(1, -1) : ''; };
    var L = line ? 'line ' + line : 'your code', tip;
    var name = num === 1294 ? 'Not allowed in Loop' : num < 2000 && num !== 1360 ? 'TypeScript couldn’t read this' : 'Type error';
    if (num === 2322 && q(1) === 'never') tip = 'A case has been left out. `' + q(0) + '` gets all the way to the `never` check on ' + L + ', where nothing should be left. Add a case for it.';
    else if (num === 2540) tip = '`' + q(0) + '` is `readonly`: it’s set once, when the object is made, and can’t be changed after that.';
    else if (num === 2341 || num === 2445) tip = '`' + q(0) + '` is ' + (num === 2341 ? 'private' : 'protected') + ', so only the code inside the class `' + q(1) + '` can use it. Add a method to the class that does what you need.';
    else if (num === 18046 || num === 2571) tip = 'The value on ' + L + ' is `unknown`, so TypeScript won’t let you use it until you’ve checked what it is, with `typeof`, `Array.isArray` or `in`.';
    else if (num === 2420) tip = 'The class says it `implements` `' + q(1) + '`, but it doesn’t have everything that `' + q(1) + '` lists. Read the rest of the message for what’s missing.';
    else if (num === 2564) tip = '`' + q(0) + '` is never given a value. Give it one where it’s declared, or set it in the `constructor`.';
    else if (num === 1360) tip = 'The value doesn’t fit the type after `satisfies`. Read the rest of the message for which part doesn’t match.';
    else if (num === 2739 || num === 2740) tip = 'The object on ' + L + ' is missing properties that its type says it must have: ' + detail.replace(/^.*from type '[^']*':\s*/, '') + '.';
    else if (num === 1294) tip = 'Loop runs TypeScript the way Node.js does, by removing the types, so `enum`, `namespace` and constructor parameter properties can’t be used. In place of an enum, use a union of strings, such as `type Size = "S" | "M" | "L"`.';
    else if (num === 2322) tip = 'The value on ' + L + ' doesn’t match its type. TypeScript says `' + q(0) + '` can’t go where a `' + q(1) + '` is expected. Change the value, or the type, so that they agree.';
    else if (num === 2345) tip = 'A function on ' + L + ' is given a `' + q(0) + '` where it expects a `' + q(1) + '`. Check what each parameter asks for.';
    else if ((num === 2339 || num === 2365) && /^Promise</.test(q(1))) tip = 'That’s a promise of a value, not the value itself yet. Put `await` in front of the call, inside an `async` function.';
    else if (num === 7053) {
      var ix = detail.match(/of type '([^']*)' can.t be used to index type '([^']*)'/);
      tip = ix ? 'A `' + ix[1] + '` could be anything, and not every ' + ix[1] + ' is a key of `' + ix[2] + '`. Give the key the type `keyof ' + ix[2] + '`.' : 'That can’t be used as a key here. Give the key a type made with `keyof`.';
    }
    else if (num === 2339 || num === 2551) tip = 'TypeScript knows of no property called `' + q(0) + '` on that value.' + (num === 2551 ? ' It suggests `' + q(2) + '` instead.' : ' Check the spelling, or add it to the type.');
    else if (num === 2304 || num === 2552) tip = q(0) === 'print' ? 'TypeScript is JavaScript underneath, so it’s `console.log()`, not `print()`.' : 'TypeScript knows nothing called `' + q(0) + '`. Check the spelling and the capitals. If it’s a new variable, create it with `let` or `const` first.';
    else if (num === 18047 || num === 18048 || num === 2531 || num === 2532) tip = 'The value on ' + L + ' might not be there. Check for it first, with an `if`, and TypeScript will know it’s safe after that.';
    else if (num === 7006 || num === 7031) tip = 'TypeScript can’t tell what type `' + q(0) + '` should be. Give it one, such as `' + q(0) + ': string`.';
    else if (num === 2554 || num === 2555) tip = 'The function on ' + L + ' is called with the wrong number of values. ' + detail.replace(/,/, ', and') + '.';
    else if (num === 2741) tip = 'The object on ' + L + ' is missing `' + q(0) + '`, which its type says it must have.';
    else if (num === 2353 || num === 2561) tip = 'The object on ' + L + ' has a property, `' + q(0) + '`, that its type doesn’t list. Check the spelling, or add it to the type.';
    else if (num === 2367) tip = 'The two sides of the comparison on ' + L + ' can never be equal, because their types have nothing in common. One of them is probably misspelt.';
    else if (num === 2588) tip = 'A `const` can’t be given a new value. If it needs to change, create it with `let` instead.';
    else if (num === 2366) tip = 'The function says it returns a value, but there’s a way through it that reaches the end without a `return`.';
    else if (num === 2355) tip = 'The function says it returns a value, but it never does. Add a `return`, or change the return type.';
    else if (num === 2451) tip = 'There are two variables called `' + q(0) + '`. To change the first one, leave off the `let`.';
    else if (num === 2820) tip = 'That value isn’t one of the choices the type allows. TypeScript suggests `' + q(2) + '`.';
    else if (num < 2000) {
      var br = brackets(String(code || ''), 'ts');
      tip = br && br.open ? 'The `' + br.open + '` on line ' + br.line + ' is never closed.' : br && br.extra ? 'There’s a `' + br.extra + '` on line ' + br.line + ' with nothing to close.'
        : 'Look for a missing bracket, quote, comma or colon on ' + L + ', or on the line just above it.';
      if (br) line = br.line;
    }
    else tip = 'Read the message, then look closely at ' + L + '. Nothing runs until TypeScript is happy with the types.';
    if (more) tip += ' There ' + (more === 1 ? 'is 1 more error' : 'are ' + more + ' more errors') + ' after this one, listed in the console.';
    return { name: name, line: line, detail: detail, tip: tip };
  }
