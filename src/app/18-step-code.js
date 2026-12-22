  /* ── Terminal tasks: a session of commands, or a script to edit? ──
     In the six terminal courses a task is played in a terminal (Term): type a command, press Enter, see what it did. Some tasks are
     truly a script to edit, and keep the editor (s.asScript):
       a `fix`, which is a broken script to mend, and a tidy-up with a line limit, which is a script to shorten;
       a task whose model answer changes what the task starts with, instead of only adding to it: a template to fill in, a script that
         grows inside a here-document, a rewrite. In a terminal, what has been entered can't be edited;
       an earlier stage of the same build, if a later stage will change a line that it wrote: then there is one clean script to edit,
         and not a session with every slip still in it.
     Everything else is commands to enter, one after another. A starter whose last line is begun and not finished (no line break after
     it, and the model answer carries it on) is left on the terminal's line, ready to be finished. */
  const solLines = t => { t = String(t || '').replace(/\s+$/, ''); return t ? t.split('\n') : []; };
  /* Where a task's model answer first departs from what the task starts with: -1 if it only adds to it. */
  function departs(s) {
    const a = solLines(s.starter), b = solLines(s.sol);
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) continue;
      return i === a.length - 1 && !/\n\s*$/.test(s.starter) && b[i] !== undefined && b[i].indexOf(a[i]) === 0 ? -1 : i;
    }
    return -1;
  }
  const ownScript = s => s.t !== 'code' || !s.sol || !!s.maxLines || departs(s) >= 0;
  COURSES.forEach(c => {
    if (!isTerm(c.lang)) return;
    c.lessons.forEach(l => {
      let chain = [];
      const settle = () => {
        chain.forEach((y, k) => {
          if (!ownScript(y)) return;
          y.asScript = true;
          const d = y.t === 'code' && y.sol && !y.maxLines ? departs(y) : 0;
          chain.slice(0, k).forEach(x => { if (solLines(x.sol).length > d) x.asScript = true; });
        });
        chain = [];
      };
      l.steps.forEach(s => { if (s.t !== 'code' && s.t !== 'fix') return; if (!s.carry) settle(); chain.push(s); });
      settle();
    });
  });
  /* What a terminal task starts with, as text: every line that is already entered ends with a line break, and a line begun and not
     finished comes last, without one. */
  function termStart(s, carried) {
    if (carried) return /\n$/.test(carried) ? carried : carried.replace(/\s*$/, '\n');
    const t = String(s.starter || ''), a = solLines(t), b = solLines(s.sol);
    if (!a.length) return '';
    return a.length && a[a.length - 1] !== b[a.length - 1] && !/\n\s*$/.test(t) ? a.slice(0, -1).map(l => l + '\n').join('') + a[a.length - 1] : a.join('\n') + '\n';
  }

  /* An editor wired to a console that can swap to the step-through viewer. In a terminal course it is a terminal instead, unless the task
     is a script to edit (o.script) or the learner has asked for the script view (S.script, the switch at the head of both): the same text
     is in whichever is showing, and callers read it the same way (bench.ed.value, bench.run, bench.con). */
  function Bench(edHost, conHost, o) {
    const canTerm = isTerm(o.lang) && !o.script;
    let impl = null;
    const make = value => { impl = canTerm && !S.script ? termBench(edHost, conHost, Object.assign({}, o, { value: value }), swap) : editBench(edHost, conHost, Object.assign({}, o, { value: value }), canTerm ? swap : null); };
    function swap() {
      if (impl.busy) return;
      const text = impl.ed.value;
      S.script = !S.script; save(true); make(text); fit();
      toast(S.script ? 'Script view: write the commands, then press Run' : 'Terminal: one command at a time');
      if (o.onSwap) o.onSwap();
    }
    make(o.value);
    return { get ed() { return impl.ed; }, get con() { return impl.con; }, get busy() { return impl.busy; }, get term() { return impl.term || null; }, run: mode => impl.run(mode) };
  }
  /* The terminal's side of a bench. Nothing is run by a Run button: each Enter has already run its command. `run` hands back what the
     whole session comes to, for the checker, as the editor's Run did. */
  function termBench(edHost, conHost, o, swap) {
    conHost.innerHTML = '';
    const changed = () => { if (o.onChange) o.onChange(t.value); };
    const t = Term(edHost, { lang: o.lang, setup: o.setup, start: o.start === undefined ? '' : o.start, value: o.value, from: o.from, typeOnly: !!o.typeOnly, swap: swap, fresh: o.fresh, long: !!o.long,
      onType: changed, onReset: changed,
      onEnter: (code, sess) => { changed(); if (o.afterRun) o.afterRun(code, { err: sess.err, screen: sess.screen, out: sess.screen }, t.con); if (o.onEnter) o.onEnter(code, sess); } });
    return { term: t, con: t.con, busy: false,
      ed: { get value() { return t.value; }, set: v => t.set(v), busy() { }, mark() { } },
      run() { return runCode(o.lang, t.code, { setup: o.setup }); } };
  }
  function editBench(edHost, conHost, o, swap) {
    let con = makeOut(conHost, o.idle, o.lang, o.xl), busy = false, stepping = false;
    con.css = o.css || ''; con.setup = o.setup || ''; con.net = o.net || null; con.cf = o.cf || null; con.stored = o.stored || null; con.env = o.env || null; con.cookies = o.cookies || null; con.headers = o.headers || null; con.show = o.show || null;
    const closeStep = () => { if (!stepping) return; stepping = false; ed.mark(0); con = makeOut(conHost, o.idle, o.lang, o.xl); };
    const ed = Editor(edHost, {
      value: o.value, file: o.file, lang: o.lang, min: o.min || 4, max: o.max || 12, typeOnly: !!o.typeOnly, swap: swap,
      onRun: () => api.run('live'),
      onStep: !canStep(o.lang) ? null : async () => {
        if (busy) return;
        const code = ed.value;
        if (!code.trim()) { toast(o.lang === 'pc' ? 'Write a parts list first' : isTerm(o.lang) ? 'Type a command first' : 'Write some code first'); return; }
        closeStep(); busy = true; ed.busy(true);
        const tr = await runInto(con, o.lang, code, o.ins || 'live', true);
        busy = false; ed.busy(false);
        if (tr.steps.length < 2) { if (o.lang === 'cw' && !tr.err) toast('Only a program for the CPU can be stepped through'); return; }
        stepping = true;
        Stepper(conHost, tr, { lang: o.lang, code: code, onLine: n => ed.mark(n), onDone: closeStep });
        peek(conHost);
      },
      onChange: v => { closeStep(); if (o.onChange) o.onChange(v); }
    });
    const api = {
      ed: ed, get con() { return con; }, get busy() { return busy; },
      async run(mode) {
        if (busy) return null;
        closeStep(); busy = true; ed.busy(true);
        const code = ed.value, r = await runInto(con, o.lang, code, mode, false);
        busy = false; ed.busy(false);
        if (o.afterRun) o.afterRun(code, r, con);
        return r;
      }
    };
    return api;
  }

  function stepCode(s, el, idx) {
    const lang = L.lang, xl = lang === 'xl', goal = s.hideGoal ? null : xl ? xlGoal(s) : (s.goal || s.expect);
    const live = isTerm(lang) && !!s.sol && !s.asScript;      // commands to enter in a terminal; if not, a script in the editor
    const startCode = live ? termStart(s, s.carry && L.carry ? L.carry : '') : s.carry && L.carry ? L.carry.replace(/\s*$/, '\n') : (s.starter || '');
    const rx = isRx(lang), web = lang === 'html' || rx;
    el.classList.add('two');
    el.innerHTML = '<div class="pane-l"><h2 class="q">' + inline(s.q) + '</h2>' + (s.md ? '<details class="op-fold" open><summary><span>What it has to do</span></summary><div class="prose">' + rich(s.md) + '</div></details>' : '') + (web ? (s.sol && !s.hideGoal ? '<div class="goal-box"><span>' + esc(s.goalNote || (rx ? 'It should work like this. Try it.' : 'It should look like this')) + '</span><div class="pv-frame"></div></div>' : '')
      : goal ? goalBox(s.goalNote || (isSql(lang) || xl ? 'It should show' : 'It should print'), goal) : '') + '</div><div class="pane-r"><div class="ed-host"></div><div class="con-host"></div></div>';
    if ((isSh(lang) || lang === 'git' || lang === 'rs' || lang === 'cw' || lang === 'win') && !s.hideGoal && !s.goal && s.sol) { const want = lang === 'git' ? K.git.goal(s) : lang === 'rs' || lang === 'win' ? K[lang].goal(s) : lang === 'cw' ? K.cw.goal(s) : K.sh.goal(s, lang); if (want) $('.pane-l', el).insertAdjacentHTML('beforeend', goalBox(s.goalNote || 'It should show', want)); }
    // the practice Pico: the goal is what the model answer does on the board, as a timeline, and what it prints
    if (lang === 'mpy' && !s.hideGoal && !s.goal && s.expect === undefined && s.sol) runCode(lang, s.sol, { setup: s.setup }).then(r => {
      const pl = $('.pane-l', el); if (!pl || !pl.isConnected || r.err) return;
      const g = K.el.goal(r); if (g) pl.insertAdjacentHTML('beforeend', '<div class="goal-box brd-goal"><span>' + esc(s.goalNote || (r.board && (r.board.log.length || r.board.fs || r.board.visits || r.board.mqtt) ? 'It should do this' : 'It should print')) + '</span>' + g + '</div>');
    });
    if (lang === 'tsql' && !s.hideGoal && s.sol) runCode(lang, s.sol + (s.verify ? '\n;\n' + s.verify : '')).then(r => {
      const eh = $('.ed-host', el); if (!eh || !eh.isConnected || r.err) return;
      const shown = s.verify || s.last ? ((r.parts || []).slice(-1)[0] || {}) : null, text = K.norm(shown ? (shown.table || shown.text || '') : r.out);
      if (text) $('.pane-l', el).insertAdjacentHTML('beforeend', goalBox(s.goalNote || 'It should show', text));
    });
    if (web && $('.goal-box .pv-frame', el)) { if (rx) (lang === 'next' ? mountNext : mountJsx)($('.goal-box .pv-frame', el), s.sol, { css: s.css, net: s.net, env: s.env, cookies: s.cookies, headers: s.headers, path: s.goalPath }); else renderPage($('.goal-box .pv-frame', el), s.sol); }
    if (SAMPLE && s.sol) {
      $('.pane-l', el).insertAdjacentHTML('beforeend', '<button type="button" class="key sm k2 plan" data-tutor>Plan it first</button>');
      $('.plan', el).onclick = () => askTutor(lang, 'Task: ' + s.q + (s.expect && !web ? '\nIt should produce:\n' + s.expect : '') + (s.starter ? '\nThey start with:\n```\n' + s.starter + '\n```' : ''), { plan: true, sol: s.sol });
    }
    const limited = (p, code) => Promise.resolve(p).then(res => res && res.ok ? K.overLimit(lang, s, code) || res : res);       // a tidy-up has to get shorter, as well as still work
    const judge = (code, r) => xl ? Promise.resolve(K.xl.check(s, code)) : rx ? limited((lang === 'next' ? checkNext : checkJsx)(s, code), code) : web ? limited(checkHtml(s, code), code) : K.checkCode(lang, s, code, s.verify ? null : r, (c, o) => runCode(lang, c, s.setup && isSql(lang) ? Object.assign({ setup: s.setup }, o) : o));
    let fails = 0, shown = false, hinted = false;
    // a terminal task has help with its commands at any time: what each one does, then the commands themselves, to read and type in
    const term = isTerm(lang) && !!s.sol, showCmds = () => termHelp(s, lang, true, () => { shown = true; });
    if (term) {
      $('.pane-l', el).insertAdjacentHTML('beforeend', '<button type="button" class="key sm k2 thelp" data-thelp>Help with the commands</button>');
      $('.thelp', el).onclick = () => termHelp(s, lang, false, () => { shown = true; });
    }
    const reset = () => footBtn('Check', check);
    let done = false, quietN = 0, judging = false;
    /* In a terminal the task is judged quietly after each command, with the same checker as the Check button. The moment it passes, the
       task completes as if Check had been pressed. A command that doesn't get there is not a miss: only a pressed Check can be. */
    const quiet = (code, sess) => {
      const mine = ++quietN, box = bench.term && bench.term.box;
      if (box) box.classList.toggle('judging', !sess.more && !!code.trim());      // (the test scripts wait for this to go before they type the next command)
      if (sess.more || !code.trim()) return;
      setTimeout(async () => {                             // once what the command printed is on the screen
        let res = null;
        if (mine === quietN && !done && L && el.isConnected) res = await judge(code, null);
        if (mine === quietN && box) box.classList.remove('judging');
        if (mine === quietN && !done && L && el.isConnected && res && res.ok) won(code);
      }, 0);
    };
    const bench = Bench($('.ed-host', el), $('.con-host', el), {
      script: !live, start: startCode, from: s.carry && L.carry ? 'the stage before' : '', onEnter: quiet,
      value: startCode, lang: lang, typeOnly: isTerm(lang), file: xl ? (s.asName ? 'Name Manager: ' + s.asName : 'fx  ' + (s.fill ? s.fill[0] : s.cell)) : L.lesson.course.main, ins: s.ins || null, css: s.css || '',
      xl: xl ? { sheet: s.sheet, cell: s.cell, fill: s.fill, names: s.names, asName: s.asName, use: s.use } : null, min: xl ? 1 : 0, max: xl ? 3 : 0, setup: s.setup || '', net: s.net || null, stored: s.stored || null, env: s.env || null, cookies: s.cookies || null, headers: s.headers || null, show: s.show || null, cf: lang === 'cf' ? cfOf(s, s.reqs) : null,
      idle: s.ins ? 'Press Run to try it and type your own answers.' : null,
      onChange: () => { if (foot.classList.contains('bad')) reset(); lim(); }
    });
    // tidy-up tasks have a line limit: a counter beside the editor shows how far there is to go
    if (s.maxLines) $('.ed-host', el).insertAdjacentHTML('beforebegin', '<p class="lim" aria-live="polite"></p>');
    function lim() {
      const box = $('.lim', el); if (!box || !bench.ed) return;
      const n = K.stripComments(bench.ed.value, lang).split('\n').filter(l => l.trim()).length, okN = n <= s.maxLines;
      box.className = 'lim' + (okN ? ' ok' : '');
      box.innerHTML = '<b>' + plural(n, 'line') + '</b>' + (okN ? ', inside the limit of ' + s.maxLines : '. The aim is ' + s.maxLines + ' or fewer') + '<small>Blank lines and comments aren’t counted</small>';
    }
    lim();
    const describe = (res, code) => 'Task: ' + s.q + (s.expect ? '\nExpected output:\n' + s.expect : '') + '\nTheir code:\n```\n' + code + '\n```\n' +
      (res.kind === 'err' ? 'It crashed with: ' + res.res.err : res.kind === 'out' ? 'It printed:\n' + res.got : res.kind === 'empty' ? 'It printed nothing.' :
        res.kind === 'must' || res.kind === 'dom' ? 'The app wanted: ' + res.msg :
          (res.kind === 'vary' ? 'With ' + res.name + ' = ' + res.val : 'When the user typed ' + (res.ins || []).join(' then ')) + ' it ' + (res.got === null ? 'crashed' : 'printed "' + res.got + '"') + ' but should print "' + res.want + '".');
    function won(code) {
      done = true; quietN++;
      L.carry = code; bump('code', 1);
      if (bench.term) { bench.term.box.classList.remove('judging'); bench.term.lock(); }
      const same = code.replace(/\s+/g, '') === (s.sol || '').replace(/\s+/g, '');
      good(s, idx, s.sol && !same ? [{ label: 'Another way', cls: 'k2', fn: () => openSheet('<h3>Another way to write it</h3><div class="sh-t"><p>Yours works. Here’s a second version to compare it with.</p><pre class="code sm">' + hl(s.sol, lang) + '</pre></div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>') }] : null);
    }
    async function check() {
      if (bench.busy || judging || done) return;
      if (bench.term) { quietN++; bench.term.box.classList.remove('judging'); bench.term.enter(true); }      // a command typed and not yet entered is entered first, and this press does the judging
      const code = bench.term ? bench.term.code : bench.ed.value;
      if (!code.trim()) { toast(lang === 'pc' ? 'Write a parts list first' : isTerm(lang) ? 'Type a command first' : 'Write some code first'); return; }
      // one check at a time, and its answer only counts if the learner is still on this step when it comes
      judging = true;
      const btn = $('.key.wide', foot), slow = setTimeout(() => { if (btn) { btn.disabled = true; $('span', btn).textContent = 'Checking…'; } }, 400);
      let r = null, res = null;
      try { r = await bench.run(s.ins || []); if (r && L && el.isConnected && !done) res = await judge(code, r); }
      finally { clearTimeout(slow); judging = false; if (btn && btn.isConnected && btn.disabled) { btn.disabled = false; $('span', btn).textContent = 'Check'; } }
      if (!res || !L || !el.isConnected || done) return;
      if (res.ok) { won(code); return; }
      if (res.kind === 'err' && /^ENGINE/.test(String(res.res.err))) {
        // nothing ran, so this isn't a wrong answer: no penalty, and the next press tries the download again
        footFb(false, 'That couldn’t be checked', '<p>' + inline(res.res.err === 'ENGINE' ? 'The part of the app that runs code didn’t download, which usually means a patchy connection. Your answer hasn’t been marked wrong.' : 'Code isn’t being allowed to run where this page is open. Your answer hasn’t been marked wrong.') + '</p>', [{ label: 'Try again', cls: 'bad wide', fn: reset }]);
        return;
      }
      fails++; SND.bad(); score(s, idx, false); L.combo = 0; showCombo();
      if (fails === 1 && $('.op-fold', el)) $('.op-fold', el).open = false;      // a long brief steps aside once it has been read
      const con = bench.con, say = v => v === null ? 'crashes' : v === '' ? 'prints nothing' : 'prints ' + v.replace(/\n/g, ', ');
      let title = 'Not quite', msg = '';
      if (res.kind === 'dom') { title = 'Not there yet'; msg = res.msg; }
      else if (res.kind === 'err') { title = 'It hit an error'; msg = isSql(lang) ? 'The message underneath says what went wrong. Fix it and check again.' : 'The console shows which line and what it means. Fix it and check again.'; }
      else if (res.kind === 'empty') { title = 'Nothing was printed'; msg = 'Your code ran, but it needs to print something.'; }
      else if (res.kind === 'out') {
        if (res.want !== null) { con.diff(res.want, res.got); con.reveal(); }
        msg = res.want === null ? 'That isn’t quite the output this task is after. Read the task again.'
          : res.near ? 'So close. The words are right, but check the capitals, spaces and punctuation. Output has to match exactly.' : isSql(lang) ? (s.verify ? 'The table isn’t right yet. Compare what it should hold with what yours holds, underneath.' : 'Your result doesn’t match the goal yet. Compare the two underneath.') : bench.term ? 'Your output doesn’t match the goal yet. Compare the two, under what you typed.' : 'Your output doesn’t match the goal yet. Compare the two in the console.';
      }
      else if (res.kind === 'must') { title = 'Right output, different route'; msg = res.msg; }
      else if (res.kind === 'vary') { title = 'Nearly'; msg = 'It works for the value in your code. But with `' + res.name + ' = ' + res.val + '` it ' + say(res.got) + ', and it should ' + (res.want === '' ? 'print nothing' : 'print ' + res.want.replace(/\n/g, ', ')) + '.'; }
      else { title = 'Nearly'; msg = 'It works for that answer. But when the user types ' + res.ins.join(' then ') + ', it ' + say(res.got) + ', and it should print ' + res.want.replace(/\n/g, ', ') + '.'; }
      /* Help comes in three steps. The first miss says what is wrong, and no more (a task can add a nudge of its own). The hint, which says
         how to go about it, is one tap away, and is given unasked from the second miss. The answer comes last: as pieces to arrange and then
         in full, or, for the long tasks, in full after four misses. */
      const acts = tutorBtn(() => askTutor(lang, describe(res, code), { sol: s.sol }));
      const hintHtml = s.hint ? '<p class="hint"><b>Hint:</b> ' + inline(s.hint) + '</p>' : '';
      const giveHint = !!s.hint && (hinted || fails >= 2);
      if (giveHint) hinted = true;
      if (s.hint && !giveHint) acts.push({ label: 'Show a hint', cls: 'k2', fn: e => { hinted = true; const t = $('.fb-t', foot); if (t && !$('.hint.h2', t)) t.insertAdjacentHTML('beforeend', hintHtml.replace('class="hint"', 'class="hint h2"')); const b = e && e.currentTarget; if (b) b.remove(); reach(); } });
      // a terminal task never fills in or arranges its answer: the commands are shown to be typed in (pasting is off in its terminal)
      const answer = term ? { label: 'Show the commands', cls: 'k2', fn: showCmds } : { label: 'Show answer', cls: 'k2', fn: () => { shown = true; bench.ed.set(s.sol); reset(); toast('Answer filled in. Read it through, then check it.'); } };
      if (s.long) { if (fails >= 4 && (term || !shown) && s.sol) acts.push(answer); }
      else if (fails === 2 && s.sol && !term && s.sol.split('\n').filter(x => x.trim()).length > 1) acts.push({ label: 'Give me the pieces', cls: 'k2', fn: pieces });
      else if (fails >= 2 && (term || !shown) && s.sol) acts.push(answer);
      acts.push({ label: 'Try again', cls: 'bad wide', fn: reset });
      const card = s.back && !s.long ? s.back.l.steps[s.back.i] : null, first = fails === 1 && !giveHint;
      const backHtml = !card ? '' : '<p class="hint bk">' + (first && !s.nudge ? '<b>A nudge:</b> this uses what you met in ‘' + esc(card.h) + '’. <button type="button" class="bk-btn" data-back>Read it again</button>' : '<button type="button" class="bk-btn" data-back>Read ‘' + esc(card.h) + '’ again</button>') + '</p>';
      // in a terminal, what has been entered can't be taken back, so a session that has gone astray needs to know about Start again
      const againHtml = bench.term && fails >= 2 ? '<p class="hint ta">In a tangle? <b>Start again</b>, at the top of the terminal, puts the machine back as the task found it.</p>' : '';
      footFb(false, title, '<p>' + inline(msg) + '</p>' + (s.nudge && first ? '<p class="hint"><b>A nudge:</b> ' + inline(s.nudge) + '</p>' : '') + backHtml + (giveHint ? hintHtml : '') + againHtml, acts);
      const bb = $('[data-back]', foot); if (bb) bb.onclick = () => lookBack(s.back, lang);
    }
    /* Stuck twice? Swap writing for arranging: every line of a working answer, shuffled. */
    function pieces() {
      const items = shuffle(s.sol.split('\n').filter(x => x.trim()).map((t, i) => ({ t: t, i: i }))), picked = [], host = $('.ed-host', el);
      host.innerHTML = '<p class="tag">Every line you need is here. Tap them into order.</p><div class="build"></div><div class="bank col"></div>';
      const build = $('.build', host), bank = $('.bank', host);
      let btn = null;
      const setCheck = () => { btn = footBtn('Check', run); btn.disabled = picked.length < items.length; };
      const draw = () => {
        build.innerHTML = picked.length ? picked.map((p, k) => '<button type="button" class="cap line" data-b="' + k + '">' + hl(p.t, lang) + '</button>').join('') : '<span class="ph">Tap the lines below, in order</span>';
        bank.innerHTML = items.map(it => { const u = picked.indexOf(it) >= 0; return '<button type="button" class="cap line' + (u ? ' used' : '') + '" data-k="' + it.i + '"' + (u ? ' disabled' : '') + '>' + hl(it.t, lang) + '</button>'; }).join('');
        if (btn) btn.disabled = picked.length < items.length;
      };
      host.onclick = e => {
        const c = e.target.closest('.cap'); if (!c || c.disabled) return;
        if (c.dataset.b !== undefined) picked.splice(+c.dataset.b, 1); else picked.push(items.find(it => it.i === +c.dataset.k));
        if (foot.classList.contains('bad')) setCheck();
        draw();
      };
      async function run() {
        if (judging) return; judging = true;
        const code = picked.map(p => p.t).join('\n');
        let res = null;
        try { const r = await runInto(bench.con, lang, code, s.ins || [], false); if (L && host.isConnected) res = await judge(code, r); } finally { judging = false; }
        if (!res || !L || !host.isConnected) return;
        if (res.ok) { L.carry = code; bump('code', 1); good(s, idx); }
        else { SND.bad(); footFb(false, 'Not in the right order yet', '<p>Look at what it printed, move the lines around and try again.</p>', [{ label: 'Try again', cls: 'bad wide', fn: setCheck }]); }
      }
      setCheck(); draw(); main.scrollTop = 0;
    }
    reset();
  }

  /* Bank some XP and work out everything that follows from it: quests, streak, freezes, levels, unlocks. */
  function award(xp, snap) {
    const beforeXp = todayXp(), lvl0 = levelOf(totalXp()), st0 = streak(), k = dkey();
    if (xp > 0) S.days[k] = (S.days[k] || 0) + xp;
    const quest = questSettle(snap), st = streak();
    let froze = false;
    if (LG.earnsFreeze(st0, st, S.frz, S.frzAt)) { S.frz++; S.frzAt = st; froze = true; }
    note = null;
    save(true); SND.done();
    const lvl = levelOf(totalXp()), unlocked = THEMES.find(t => t.lvl > lvl0 && t.lvl <= lvl);
    return { xp: xp, quest: quest, goalHit: LG.goalHit(beforeXp, todayXp(), S.goal), streak: st, streakUp: st > st0, froze: froze,
      level: lvl > lvl0 ? lvl : 0, theme: unlocked ? unlocked.name : '', sgHit: !!S.sg && st0 < S.sg && st >= S.sg };
  }
  function finish() {
    const missN = Object.keys(L.miss).length, acc = Math.round((L.total - missN) / L.total * 100), lesson = L.lesson, C = lesson.course;
    const wkWas = S.calm || weekly().done, fits0 = fitsOpen();
    let xp = 10, passed = true, levelUp = null;
    if (L.kind === 'lesson') {
      const prev = S.done[lesson.id], lv = lesson.unit.level, was = levelDone(lv);
      xp = prev ? 5 : 15;
      S.done[lesson.id] = { n: ((prev && prev.n) || 0) + 1, best: Math.max(acc, (prev && prev.best) || 0), d: (prev && prev.d) || dayNum() };
      if (lesson.build && typeof L.carry === 'string' && L.carry.trim()) S.proj[lesson.id] = L.carry.slice(0, 20000);   // keep what was built
      bump('lesson', 1); weekly(); S.wk.n++;
      if (!was && levelDone(lv)) levelUp = lv;
    } else if (L.kind === 'checkpoint') {
      passed = acc >= 75;
      const lv = lesson.unit.level === true ? lesson.unit : lesson.unit.level, was = levelDone(lv);
      xp = passed && !S.cp[lesson.unit.id] ? (lesson.unit.level === true ? 50 : 20) : 5;
      if (passed) {
        S.cp[lesson.unit.id] = Math.max(acc, S.cp[lesson.unit.id] || 0);
        lesson.unit.lessons.forEach(l => { if (!S.done[l.id]) S.done[l.id] = { n: 1, best: acc, d: dayNum() }; });
        if (!was && levelDone(lv)) levelUp = lv;
      }
    } else if (L.kind === 'rebuild') {
      xp = 20; S.rb[lesson.src.id] = dayNum();
      if (typeof L.carry === 'string' && L.carry.trim()) S.proj[lesson.src.id] = L.carry.slice(0, 20000);   // the Playground keeps the newer version
    } else if (L.kind === 'practice') bump('review', 1);
    else if (L.kind === 'puzzle') { xp = 15; S.pz[C.id + ':' + lesson.puzzle.id] = dkey(); bump('puzzle', 1); }
    const perfect = !missN, bonus = (perfect && passed ? 5 : 0) + Math.min(3, Math.floor(L.best / 3));
    const formNote = L.kind === 'lesson' || L.kind === 'practice' ? noteForm(acc) : '';
    if (perfect) bump('perfect', 1);
    const r = Object.assign(award(xp + bonus, L.qsnap), { acc: acc, perfect: perfect, combo: L.best, kind: L.kind, passed: passed, title: lesson.title, lang: L.lang,
      courseDone: L.kind === 'lesson' && !nextLesson(C), courseName: C.name, say: formNote || blinkSay(C, perfect ? 'win' : 'miss'),
      levelUp: levelUp ? { id: levelUp.id, n: levelUp.n, name: levelUp.name, next: C.levels[levelUp.n] ? C.levels[levelUp.n].name : '' } : null });
    const fitNew = fitsOpen().filter(id => fits0.indexOf(id) < 0)[0];
    r.weekWon = !wkWas && weekly().done; r.fit = fitNew ? FITS.find(f => f.id === fitNew).name : '';
    L = null; go('result', r);
  }

