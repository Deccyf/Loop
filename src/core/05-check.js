  /* ════════════ generic ════════════ */
  var SH = LOOP_SH, PC = LOOP_PC, RS = typeof LOOP_RS !== 'undefined' ? LOOP_RS : null, WIN = typeof LOOP_WIN !== 'undefined' ? LOOP_WIN : null, CW = typeof LOOP_CW !== 'undefined' ? LOOP_CW : null, isWin = function (l) { return l === 'win' || l === 'ps'; }, winOf = function (l) { return l === 'ps' ? WIN.ps : WIN; }, isSh = function (l) { return l === 'sh' || l === 'net' || l === 'sec'; };
  function run(lang, code, opts) {
    if (isSh(lang)) { var sh = SH.run(code, { world: lang, setup: opts && opts.setup }); if (opts && opts.onOut && sh.screen) opts.onOut(sh.screen + '\n'); return Promise.resolve({ out: sh.screen + '\n', screen: sh.screen, err: sh.err ? 'Shell: ' + sh.err : null, line: null, steps: [], runs: sh.runs }); }
    if (lang === 'pc') { var pc = PC.run(code); if (opts && opts.onOut && pc.screen) opts.onOut(pc.screen + '\n'); return Promise.resolve({ out: pc.screen + '\n', screen: pc.screen, err: pc.err ? 'Parts: ' + pc.err : null, line: null, steps: [] }); }
    if (lang === 'rs') { var rs = RS.run(code, { setup: opts && opts.setup }); if (opts && opts.onOut && rs.screen) opts.onOut(rs.screen + '\n'); return Promise.resolve({ out: rs.screen + '\n', screen: rs.screen, err: rs.err ? 'Device: ' + rs.err : null, line: null, steps: [] }); }
    if (lang === 'cw') { var cw = CW.run(code, { setup: opts && opts.setup, trace: opts && opts.trace }); if (opts && opts.onOut && cw.screen) opts.onOut(cw.screen + '\n'); return Promise.resolve({ out: cw.screen + '\n', screen: cw.screen, err: cw.err, line: cw.line, steps: cw.steps, more: cw.more, draw: cw.draw }); }
    if (isWin(lang)) { var w = winOf(lang).run(code, { setup: opts && opts.setup }); if (opts && opts.onOut && w.screen) opts.onOut(w.screen + '\n'); return Promise.resolve({ out: w.screen + '\n', screen: w.screen, err: w.err ? 'Windows: ' + w.err : null, line: null, steps: [] }); }
    if (lang === 'html') return Promise.resolve({ out: '', screen: ' ', err: null, line: null, steps: [], html: true });
    if (lang === 'tsql') return TSQL.run(code, opts);
    if (lang === 'cf') return CF.run(code, opts).then(function (r) { if (opts && opts.onOut && r.screen) opts.onOut(r.screen + '\n'); return r; });
    if (lang === 'mpy') return EL.run(code, opts);
    if (lang === 'git') { var g = GIT.run(code, opts); if (opts && opts.onOut) opts.onOut(g.screen + '\n'); return Promise.resolve({ out: g.screen + '\n', screen: g.screen, err: g.err ? 'Git: ' + g.err : null, line: null, steps: [] }); }
    return lang === 'js' ? runJs(code, opts) : lang === 'ts' ? runTs(code, opts) : lang === 'lua' ? runLua(code, opts) : lang === 'sql' ? runSql(code, opts) : runPy(code, opts);
  }
  function trace(lang, code, opts) { opts = opts || {}; opts.trace = true; return run(lang, code, opts); }
  /* A terminal session, for the app's terminal: the lines entered so far, run from the start. The engines run a whole script each time and
     are deterministic, so a session is simply the script so far, run again at each Enter (each engine's run takes `live` for this).
       screen   what is on the screen above the line being typed
       prompt   what that line starts with: the machine's prompt as it stands (the folder, the mode), or what a command is waiting on
       more     the line carries on a loop or a here-document that isn't finished: how many lines of it there are so far (0 if none)
       ask      the line answers a question a command asked (hide: it's a password, and isn't shown; blank: Enter on its own is an answer)
       closed   the window has closed, and takes no more commands       pend   a restart (r) or shutdown (s) is counting down
       err      what went wrong with the last command, if it failed, in the form friendly() reads */
  function session(lang, code, opts) {
    var o = { setup: opts && opts.setup, live: true, world: lang }, r = (isSh(lang) ? SH : lang === 'git' ? GIT : lang === 'rs' ? RS : winOf(lang)).run(code, o), at = r.screen.lastIndexOf('\n');
    return { screen: r.closed ? r.screen : at < 0 ? '' : r.screen.slice(0, at), prompt: r.closed ? '' : r.screen.slice(at + 1), more: r.more || 0, ask: !!r.ask, hide: !!r.hide, blank: !!r.blank, closed: !!r.closed, pend: r.pend || '',
      err: r.err ? (isSh(lang) ? 'Shell: ' : lang === 'git' ? 'Git: ' : lang === 'rs' ? 'Device: ' : 'Windows: ') + r.err : null, sim: r.sim };
  }
  function friendly(lang, err, code) {
    var m = String(err);
    if (/ENGINE_BLOCKED/.test(m)) return { name: 'Code can’t run here', line: null, detail: '', tip: 'This page isn’t being allowed to run code where it’s open. Let Claude know, and it can switch the app to a different engine.' };
    if (m === 'ENGINE') return { name: 'The engine didn’t load', line: null, detail: '', tip: 'The part of the app that runs code couldn’t be downloaded. Check your connection, then press Run again.' };
    if (lang === 'git') return GIT.friendly(m.replace(/^Git: /, ''));
    if (isSh(lang)) return SH.friendly(m.replace(/^Shell: /, ''));
    if (lang === 'pc') return PC.friendly(m.replace(/^Parts: /, ''));
    if (lang === 'rs') return RS.friendly(m.replace(/^Device: /, ''));
    if (lang === 'cw') return CW.friendly(m);
    if (isWin(lang)) return WIN.friendly(m.replace(/^Windows: /, ''));
    if (lang === 'cf') return CF.friendly(err, code);
    if (lang === 'tsql') return TSQL.friendly(err, code);
    if (lang === 'ts') return friendlyTs(err, code);
    if (lang === 'lua') return friendlyLua(err, code);
    if (lang === 'mpy') return EL.friendly(err, code);
    return lang === 'js' || lang === 'jsx' || lang === 'next' ? friendlyJs(err, code) : lang === 'sql' ? friendlySql(err) : lang === 'py' ? friendlyCpy(err, code) : friendlyPy(err, code);
  }

  /* Tidy-up tasks: the answer has to get shorter, as well as still work. Blank lines and comments aren't counted. */
  function overLimit(lang, step, code) {
    if (!step.maxLines) return null;
    var nl = stripComments(String(code || ''), lang).split('\n').filter(function (l) { return l.trim() !== ''; }).length;
    return nl > step.maxLines ? { ok: false, kind: 'must', msg: 'It still works, which is the first half. It’s ' + nl + ' lines long, and the aim is ' + step.maxLines + ' or fewer, not counting blank lines and comments.' } : null;
  }
  /* Check a code step. runFn(code, opts) -> Promise<result>; first = result of the learner's code already run with step.ins. */
  function checkCode(lang, step, code, first, runFn) {
    var limited = function (p) { return Promise.resolve(p).then(function (r) { return r && r.ok ? overLimit(lang, step, code) || r : r; }); };
    if (lang === 'git') return limited(GIT.check(step, code));
    if (isSh(lang)) return limited(SH.check(step, code, lang));
    if (lang === 'pc') return Promise.resolve(PC.check(step, code));
    if (lang === 'rs') return limited(RS.check(step, code));
    if (lang === 'cw') return limited(CW.check(step, code));
    if (isWin(lang)) return limited(winOf(lang).check(step, code));
    if (lang === 'cf') return limited(CF.check(step, code));
    if (lang === 'tsql') return limited(TSQL.check(step, code, runFn || function (c, o) { return run(lang, c, o); }));
    runFn = runFn || function (c, o) { return run(lang, c, o); };
    if (lang === 'mpy') {      // the practice Pico: every run gets the step's script for the inputs, and tasks without `expect` are judged on the board
      var base = runFn; runFn = function (c, o) { return base(c, Object.assign({ setup: step.setup }, o)); };
      if (EL.judged(step)) return limited(EL.check(step, code, first, runFn));
    }
    var src = stripComments(code, lang);
    var withIns = function (ins) { return ins ? { inputs: ins.slice() } : {}; };
    var sql = lang === 'sql';
    var canon = function (t) {
      t = norm(t);
      if (!sql) return t;
      var rows = t.toLowerCase().split('\n').map(function (l) { return l.replace(/\s*\|\s*/g, ' | ').replace(/\s+/g, ' ').trim(); });
      return (step.unordered ? [rows[0]].concat(rows.slice(1).sort()) : rows).join('\n');
    };
    var p = step.verify ? runFn(code + '\n;\n' + step.verify, { last: true }) : first ? Promise.resolve(first) : runFn(code, withIns(step.ins));
    return p.then(function (r) {
      if (r.err) return { ok: false, kind: 'err', res: r };
      var got = norm(r.out);
      if (step.expectRe) {
        if (!step.expectRe.test(got)) return { ok: false, kind: got ? 'out' : 'empty', res: r, got: got, want: null };
      } else if (canon(got) !== canon(step.expect)) {
        return { ok: false, kind: 'out', res: r, got: got, want: norm(step.expect), near: !sql && loose(got) === loose(step.expect) };
      }
      var i;
      for (i = 0; i < (step.must || []).length; i++) if (!step.must[i][0].test(src)) return { ok: false, kind: 'must', msg: step.must[i][1] };
      for (i = 0; i < (step.mustNot || []).length; i++) if (step.mustNot[i][0].test(src)) return { ok: false, kind: 'must', msg: step.mustNot[i][1] };
      var over = overLimit(lang, step, code); if (over) return over;
      var cases = [];
      if (step.vary) step.vary.cases.forEach(function (c) { cases.push({ name: step.vary.name, val: c[0], want: c[1] }); });
      (step.tests || []).forEach(function (t) { cases.push({ ins: t.ins, want: t.expect }); });
      var next = function () {
        if (!cases.length) return { ok: true };
        var c = cases.shift(), alt = code;
        if (c.name) {
          alt = replaceVar(lang, code, c.name, c.val);
          if (alt === null) return { ok: false, kind: 'must', msg: 'Keep the line that sets `' + c.name + '` at the top, so other values can be tried.' };
        }
        return runFn(alt, withIns(c.ins || step.ins)).then(function (r2) {
          var g2 = r2.err ? null : norm(r2.out);
          if (g2 !== norm(c.want)) return { ok: false, kind: c.name ? 'vary' : 'test', name: c.name, val: c.val, ins: c.ins, want: norm(c.want), got: g2, res: r2 };
          return next();
        });
      };
      return next();
    });
  }

