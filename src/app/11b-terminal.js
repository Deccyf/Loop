  /* ───────── terminal ─────────
     The terminal courses' tasks and Playground: scrollback above, and one line to type on below, after the machine's own prompt.
     Enter runs that one command and shows what it did, straight away, then a fresh prompt.

     The engines run a whole script from the start each time, and are deterministic. So the session is kept as the list of lines entered
     so far, which is exactly the script the editor used to hold, and each Enter runs the engine on all of it (K.session) and adds what
     is new to the screen. That leaves one source of truth: the checker, the carried stage and the kept project all read the same text as
     before, and switching to the script view and back loses nothing. The text after the last line break is the line begun and not entered.

     o: lang, setup, title
        start      text already entered when the task opens (a carried stage, or a starter): shown apart, and what Start again goes back to
        value      the session to open with, when it isn't just the start (coming back from the script view; the Playground's saved session)
        from       where the start came from, for its heading ("the stage before")
        typeOnly   pasting and dropping are refused, as in a task's editor
        swap()     the learner asks for the script view (the switch is only shown when this is given)
        long       the session may run to 500 lines (the Playground); a task's stops at 200, which is as far as the checker reads
        onEnter(code, sess)   a line has been entered and run        onType()   the line being typed changed        onReset()   Start again */
  let termN = 0, termNow = null;      // termNow: the terminal on show, for the test scripts (window.__loop.term)
  const TERM_FOLD = 6, TERM_REPLAY = 40;
  const termName = lang => lang === 'rs' ? 'Console' : 'Terminal';
  /* The switch between the terminal and the script view. It sits at the head of both, in the same place. */
  const viewSwitch = (now, lang) => '<span class="tsw" role="group" aria-label="Terminal or script">' +
    [['term', termName(lang), 'One command at a time'], ['script', 'Script', 'Every command in one script, to run together']].map(v =>
      '<button type="button" data-view="' + v[0] + '" aria-pressed="' + (v[0] === now) + '" title="' + v[2] + '">' + v[1] + '</button>').join('') + '</span>';
  const termSplit = t => { t = String(t === undefined || t === null ? '' : t).replace(/\r/g, ''); const at = t.lastIndexOf('\n'); return { lines: at < 0 ? [] : t.slice(0, at).split('\n'), draft: at < 0 ? t : t.slice(at + 1) }; };
  function Term(host, o) {
    const lang = o.lang, id = 'term' + (++termN), title = o.title || termName(lang), W = WORDS[lang] || { words: [], stems: {} }, MAX = o.long ? 500 : 200;
    const st = termSplit(o.start), first = termSplit(o.value === undefined ? o.start : o.value);
    let lines = first.lines.slice(), sess = null, shown = '', oldShown = null, locked = false, hi = 0, kept = '', names = [], sugN = 0;
    const hist = [];
    const remember = l => { if (l.trim() && hist[hist.length - 1] !== l) hist.push(l); hi = hist.length; };
    lines.forEach(remember);
    host.innerHTML = '<div class="term">' +
      '<div class="term-head">' + (o.swap ? viewSwitch('term', lang) : '<span class="term-name">' + esc(title) + '</span>') +
        '<span class="term-btns"><span class="term-act"></span><button type="button" class="key sm k2" data-again>Start again</button></span></div>' +
      '<div class="term-screen"><div class="term-back" role="log" aria-live="polite" aria-label="' + esc(title) + ' output" tabindex="0">' +
        '<div class="term-old"></div><pre class="term-out"></pre><div class="term-x"></div></div>' +
        '<div class="term-line idle"><label class="term-pr" id="' + id + 'p" for="' + id + '"><span class="sr"></span><span class="term-pt"></span><i class="term-at"></i></label><i class="term-cur" aria-hidden="true"></i>' +
        '<textarea class="term-ta" id="' + id + '" rows="1" wrap="soft" enterkeyhint="go" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-labelledby="' + id + 'p"></textarea></div></div>' +
      // Enter as a key of its own: a phone's keyboard may hide its Enter, label it oddly, or be closed altogether
      '<div class="keys" role="toolbar" aria-label="Enter, earlier commands, and symbols"><button type="button" tabindex="-1" class="hk ent" data-ent aria-label="Enter: run this line">Enter ⏎</button><span class="sugg"></span>' +
        '<button type="button" tabindex="-1" class="hk" data-h="-1" aria-label="The command before">↑</button><button type="button" tabindex="-1" class="hk" data-h="1" aria-label="The command after">↓</button>' +
        '<button type="button" tabindex="-1" class="hk" data-cc hidden aria-label="Give up this command, as Control and C would">^C</button>' +
        (KEYS[lang] || []).filter(k => k !== '⇥').map(k => '<button type="button" tabindex="-1" data-k="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div></div>';
    const box = host.firstChild, back = $('.term-back', box), oldBox = $('.term-old', box), out = $('.term-out', box), extra = $('.term-x', box), line = $('.term-line', box), ta = $('.term-ta', box),
      pt = $('.term-pt', box), said = $('.term-pr .sr', box), at = $('.term-at', box), keys = $('.keys', box), sugBox = $('.sugg', box), act = $('.term-act', box), cc = $('[data-cc]', box);
    const run0 = (l, n) => K.session(lang, l.slice(0, n).join('\n'), { setup: o.setup }), run = n => run0(lines, n);
    /* What the task started with: its screen, once, so that it can be shown apart from what the learner goes on to type. */
    const base = st.lines.length ? K.session(lang, st.lines.join('\n'), { setup: o.setup }).screen : '';
    /* Add to a block of the screen what a session's text has that the block doesn't show yet (`had` is what it shows). What is already there
       stays, so only what is new is added, which is also what a screen reader then hears. echo says which prompt and typed line the
       addition should begin with, so that they can be picked out (and fold at the edge, as they did while being typed). If the text no
       longer begins with what is shown (clear, cls), the block is drawn again. */
    /* The Linux courses' prompt is the folder and $, as the practice machine prints it; on screen it is drawn as Ubuntu's terminal draws
       it, sam@loop:~/projects$, the user and machine in green and the folder in blue. Other prompts (a router's, Windows', Git's $) are
       already the real thing, and are drawn as they are. */
    const SHP = /^([~\/]\S*)\$ $/, shp = isSh(lang);
    const pnode = p => {
      const n = document.createElement('span'), m = shp && SHP.exec(p);
      if (!m) { n.textContent = p; return n; }
      n.innerHTML = '<i class="pu">sam@loop</i>:<i class="pw">' + esc(m[1]) + '</i>$ ';
      return n;
    };
    function draw(pre, had, text, echo) {
      const put = (t, tag) => { if (!t) return; if (tag === 'span') pre.appendChild(pnode(t)); else if (tag) { const n = document.createElement(tag); n.textContent = t; pre.appendChild(n); } else if (shp && !echo) { t.split(/(\n)/).forEach(l => { const m = /^([~\/]\S*\$ )(.*)$/.exec(l); if (m) { pre.appendChild(pnode(m[1])); if (m[2]) { const b = document.createElement('b'); b.textContent = m[2]; pre.appendChild(b); } } else if (l) pre.appendChild(document.createTextNode(l)); }); } else pre.insertAdjacentHTML('beforeend', outHtml(t, lang)); };
      const more = !!had && text.slice(0, had.length) === had, d = more ? text.slice(had.length) : text, nl = more && d.charAt(0) === '\n' ? '\n' : '', rest = d.slice(nl.length);
      if (!more) pre.textContent = '';
      if (echo && echo.p && rest.slice(0, echo.p.length) === echo.p) {
        const after = rest.slice(echo.p.length), typed = [echo.typed, echo.typed.trim()].filter(x => x && after.slice(0, x.length) === x)[0] || '';
        put(nl); put(echo.p, 'span'); put(typed, 'b'); put(after.slice(typed.length));
      } else put(d);
    }
    /* Put a session's screen on show. What the task started with is kept apart, above: dimmed, and folded away if it is long. */
    function show(s, echo) {
      const full = s.screen, old = base && full.slice(0, base.length) === base && (full.length === base.length || full.charAt(base.length) === '\n') ? base : '';
      const now = old ? full.slice(old.length + 1) : full;
      if (old !== oldShown) {
        oldShown = old; oldBox.innerHTML = '';
        if (old) {
          const pre = document.createElement('pre'), n = st.lines.filter(l => l.trim()).length;
          pre.className = 'term-out old' + (/\n$/.test(old) ? ' tgap' : '');
          if (st.lines.length > TERM_REPLAY) pre.textContent = old;
          else { let had = '', prev = run0(st.lines, 0); for (let k = 1; k <= st.lines.length; k++) { const cur = run0(st.lines, k); draw(pre, had, cur.screen, { p: prev.prompt, typed: prev.hide ? '' : st.lines[k - 1] }); had = cur.screen; prev = cur; } }
          if (old.split('\n').length > TERM_FOLD) {
            const d = document.createElement('details'); d.className = 'term-fold';
            d.innerHTML = '<summary><span>Already run' + (o.from ? ', from ' + esc(o.from) : '') + '</span><b>' + plural(n, 'line') + '</b></summary>';
            d.appendChild(pre); oldBox.appendChild(d);
          } else oldBox.appendChild(pre);
        }
      }
      draw(out, shown, now, echo);
      shown = now; out.classList.toggle('tgap', /\n$/.test(now)); out.hidden = !now;
    }
    /* The line to type on: the prompt, then the typing, which folds on to the next row as a terminal's does. The prompt is drawn under
       the typing layer, and the first row of typing starts where the prompt ends (measured, since a long prompt folds too). */
    function place() {
      const a = at.getBoundingClientRect(), b = line.getBoundingClientRect(), z = ZOOM || 1, row = parseFloat(getComputedStyle(line).lineHeight) || 21;
      if (!b.width) return;
      line.style.setProperty('--tx', Math.max(0, (a.left - b.left) / z) + 'px'); line.style.setProperty('--ty', Math.max(0, Math.round((a.top - b.top) / z / row) * row) + 'px');      // whole rows down, for a prompt that has folded
      grow();
    }
    function grow() { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, line.querySelector('.term-pr').offsetHeight) + 'px'; }
    const idle = () => line.classList.toggle('idle', !ta.value && document.activeElement !== ta && !locked);
    function prompt() {
      const closed = sess.closed;
      pt.textContent = ''; pt.appendChild(pnode(sess.prompt));
      if (isWin(lang) && !box.dataset.shell) box.dataset.shell = /^PS /.test(sess.prompt) ? 'ps' : 'cmd';      // a window opened as PowerShell is PowerShell's blue; typing powershell in Command Prompt keeps its black, as on Windows
      said.textContent = closed ? '' : sess.ask ? 'Your answer. ' : sess.more ? 'The next line. ' : 'Command line. ';
      line.hidden = closed; line.classList.toggle('hide', !!sess.hide); cc.hidden = !sess.more;
      ta.readOnly = locked || closed;
      place(); idle();
    }
    /* Under the screen: a tip for a command that has just failed, and anything else that isn't the machine talking. */
    function notes(tip) {
      extra.innerHTML = '';
      if (!lines.length && !base && !locked) extra.innerHTML = '<p class="term-idle">' + (o.idle || 'Type a command, then press Enter.') + '</p>';
      if (tip && sess.err && !sess.more) { const f = K.friendly(lang, sess.err, lines.join('\n')); if (f && f.tip) api.con.add('<div class="con-tip">' + inline(f.tip) + '</div>'); }
      if (sess.pend) api.con.add('<p class="term-note">' + (sess.pend === 'r' ? 'The PC will restart when the time is up.' : 'The PC will shut down when the time is up.') + '</p>');
      if (sess.closed) api.con.add('<p class="term-note">That closed the window. <b>Start again</b> opens a new one.</p>');
    }
    /* Output wider than the screen scrolls sideways. To be scrolled from a keyboard it has to be somewhere the Tab key can land (as code blocks are). */
    const wide = () => $$('pre', back).forEach(p => {
      const is = p.scrollWidth > p.clientWidth + 1;
      if (is && !p.hasAttribute('tabindex')) { p.tabIndex = 0; p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'Output. It’s wider than the screen, and scrolls sideways.'); }
      else if (!is && p.hasAttribute('tabindex')) { p.removeAttribute('tabindex'); p.removeAttribute('role'); p.removeAttribute('aria-label'); }
    });
    const bottom = see => { wide(); back.scrollTop = back.scrollHeight; back.scrollLeft = 0; if (see) { try { (line.hidden ? back : line).scrollIntoView({ block: 'nearest' }); } catch (e) { } } };
    function gather() {       // names on the screen and in what was typed, newest first, for finishing a word (as Tab does in a real terminal)
      const seen = {}, all = [];
      (lines.join('\n') + '\n' + (sess ? sess.screen : '')).replace(/[A-Za-z_][A-Za-z0-9_.-]{2,}/g, w => { w = w.replace(/[.-]+$/, ''); if (w.length > 2) all.push(w); return w; });
      names = []; for (let i = all.length - 1; i >= 0 && names.length < 400; i--) if (!seen[all[i]]) { seen[all[i]] = 1; names.push(all[i]); }
    }
    /* Everything from the start: when the terminal opens, and after Start again. A short session is played a line at a time, so that
       each prompt and command is picked out as it would have been when typed. */
    function redraw() {
      back.setAttribute('aria-live', 'off'); setTimeout(() => back.setAttribute('aria-live', 'polite'), 120);      // what is there when it opens isn't news: only what comes after is read out
      shown = ''; out.textContent = '';
      const k0 = base && lines.length >= st.lines.length && st.lines.every((l, i) => lines[i] === l) ? st.lines.length : 0;
      sess = run(lines.length);
      if (lines.length - k0 > TERM_REPLAY || lines.length === k0) show(sess);
      else { let prev = run(k0); if (k0) show(prev); for (let n = k0 + 1; n <= lines.length; n++) { const cur = n === lines.length ? sess : run(n); show(cur, { p: prev.prompt, typed: prev.hide ? '' : lines[n - 1] }); prev = cur; } }
      prompt(); notes(false); gather(); bottom(false);
    }
    const setInput = v => { ta.value = v; grow(); idle(); suggest(); };
    /* Enter: the line joins the session, and the engine says what the screen shows now. */
    function enter(quiet) {
      if (locked || !sess || sess.closed) return false;
      const typed = ta.value.replace(/\s+$/, ''), was = sess;
      if (!typed.trim() && !(was.more || was.blank)) { setInput(''); return false; }       // nothing typed: nothing to run (in a here-document, an empty line is a line)
      if (lines.length >= MAX) { toast('That’s a long session. Start again for a fresh machine.'); return false; }
      lines.push(typed); if (!was.hide) remember(typed);
      hi = hist.length; kept = '';
      sess = run(lines.length);
      show(sess, { p: was.prompt, typed: was.hide ? '' : typed });
      setInput(''); prompt(); notes(true); gather(); bottom(true);
      if (o.onEnter && !quiet) o.onEnter(api.code, sess);
      return true;
    }
    function reset() {
      if (locked) return;
      lines = st.lines.slice(); redraw(); setInput(st.draft); hi = hist.length; kept = '';
      if (o.onReset) o.onReset();
    }
    function recall(d) {
      if (locked || !hist.length) return;
      const to = Math.max(0, Math.min(hist.length, hi + d)); if (to === hi) return;
      if (hi === hist.length) kept = ta.value;
      hi = to; setInput(hi === hist.length ? kept : hist[hi]);
      try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { }
    }
    function giveUp() {       // Control and C, in a loop or a here-document that isn't finished: its lines are let go
      if (locked || !sess || !sess.more) return;
      lines.splice(lines.length - sess.more, sess.more); redraw(); setInput(''); bottom(true);
      if (o.onType) o.onType();
    }
    /* Up to three ways to finish the word being typed: for the first word, commands; after that, names that are on the screen. */
    function suggest() {
      const pos = ta.selectionStart, v = ta.value, before = v.slice(0, pos), m = /[A-Za-z_][A-Za-z0-9_.-]*$/.exec(before), list = [];
      if (m && document.activeElement === ta && pos === ta.selectionEnd && !/[A-Za-z0-9_]/.test(v.charAt(pos)) && sess && !sess.hide && !locked) {
        const pre = m[0], low = pre.toLowerCase(), firstWord = !before.slice(0, before.length - pre.length).trim() && !sess.more && !sess.ask;
        const pool = firstWord ? W.words.concat(names) : names.concat(W.words), seen = {};
        for (let i = 0; i < pool.length && list.length < 3; i++) {
          const w = pool[i], k = w.toLowerCase();
          if (k.indexOf(low) === 0 && w.replace(/[^A-Za-z0-9_]+$/, '') !== pre && !seen[k]) { seen[k] = 1; list.push(w); }
        }
        sugN = pre.length;
      }
      const html = list.map(w => '<button type="button" tabindex="-1" class="sg" data-c="' + esc(w) + '" aria-label="Finish the word as ' + esc(w.trim()) + '">' + esc(w.trim()) + '</button>').join('');
      if (sugBox.innerHTML !== html) { sugBox.innerHTML = html; if (html) keys.scrollLeft = 0; keysEdge(keys); }
    }
    const finish = c => { const pos = ta.selectionStart; ta.setRangeText(c, pos - sugN, pos, 'end'); grow(); idle(); suggest(); if (o.onType) o.onType(); };
    const insert = t => { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); grow(); idle(); suggest(); if (o.onType) o.onType(); };
    // terminal tasks are typed, not pasted: typing a command out is how it's learned (their help shows commands to read, not to copy)
    if (o.typeOnly) ['paste', 'drop'].forEach(ev => ta.addEventListener(ev, e => { e.preventDefault(); toast('Type it in yourself. Typing a command out is how it sticks.'); }));
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); enter(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); recall(-1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); recall(1); }
      else if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { const b = $('.sg', sugBox); if (b) { e.preventDefault(); finish(b.dataset.c); } }
      else if ((e.key === 'c' || e.key === 'C') && e.ctrlKey && !e.metaKey && ta.selectionStart === ta.selectionEnd && sess && sess.more) { e.preventDefault(); giveUp(); }
    });
    // a phone's keyboard may not send Enter as a key: a line break on its way in is Enter too
    ta.addEventListener('beforeinput', e => { if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); enter(); } });
    ta.addEventListener('input', e => {
      let v = ta.value;
      if (!e.isComposing) { const c = K.cleanTyped(v); if (c !== v) { const p = ta.selectionStart + (c.length - v.length); ta.value = c; try { ta.setSelectionRange(p, p); } catch (err) { } v = c; } }
      if (/[\n\r]/.test(v)) {                             // several lines at once (pasted into the Playground, or a line break that slipped past): each is entered in turn
        const parts = v.replace(/\r/g, '').split('\n'), last = parts.pop();
        for (let i = 0; i < parts.length && !locked; i++) { ta.value = parts[i]; if (!enter() && lines.length >= MAX) break; }
        if (!locked) setInput(last);
      }
      grow(); idle(); suggest(); if (o.onType) o.onType();
    });
    ['keyup', 'click', 'focus'].forEach(ev => ta.addEventListener(ev, () => { idle(); suggest(); }));
    ta.addEventListener('blur', () => { idle(); setTimeout(() => { if (document.activeElement !== ta) sugBox.innerHTML = ''; }, 120); });
    // a tap anywhere on the screen goes to the line being typed, as in a terminal window (unless text is being selected)
    $('.term-screen', box).addEventListener('click', e => {
      if (locked || e.target === ta || e.target.closest('summary, button, a')) return;
      const sel = window.getSelection && window.getSelection(); if (sel && !sel.isCollapsed) return;
      ta.focus();
    });
    keys.addEventListener('scroll', () => keysEdge(keys), { passive: true }); requestAnimationFrame(() => keysEdge(keys));
    keys.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    keys.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || locked) return;
      if (b.hasAttribute('data-ent')) enter(); else if (b.dataset.h) recall(+b.dataset.h); else if (b.hasAttribute('data-cc')) giveUp(); else if (b.dataset.c !== undefined) finish(b.dataset.c); else insert(b.dataset.k);
      ta.focus();
    });
    const head = $('.term-head', box);
    head.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });      // the keyboard stays as it was: up if it was up
    head.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-again')) { reset(); toast(o.fresh || 'The machine is back as the task found it'); }
      else if (b.dataset.view === 'script' && o.swap) o.swap();
    });
    /* With the keyboard up there is only part of a screen left (fit, in 13-chrome.js, calls this). The scrollback takes what remains once
       the line being typed has its room, so that line stays in view however much has been printed; on the smallest screens the head goes too. */
    box.room = on => {
      box.classList.toggle('tight', on && main.clientHeight < 250);
      back.style.maxHeight = on ? Math.max(42, main.clientHeight - (box.offsetHeight - back.offsetHeight) - 22) + 'px' : '';
      back.scrollTop = back.scrollHeight;
    };
    if (typeof ResizeObserver === 'function') { let w = 0; new ResizeObserver(() => { if (line.offsetWidth !== w) { w = line.offsetWidth; place(); wide(); } }).observe(line); }
    oldBox.addEventListener('toggle', wide, true);      // what was folded away may be wide too
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (box.isConnected) place(); });
    const api = {
      box: box,
      get value() { return lines.join('\n') + (lines.length ? '\n' : '') + ta.value; },      // the session as a script: what the script view shows
      get code() { return lines.join('\n') + (lines.length ? '\n' : ''); },                  // the lines entered, without the one being typed
      get lines() { return lines.slice(); }, get sess() { return sess; }, get locked() { return locked; },
      set(v) { const p = termSplit(v); lines = p.lines.slice(); lines.forEach(remember); redraw(); setInput(p.draft); bottom(false); if (o.onType) o.onType(); },
      enter: enter, reset: reset, recall: recall, focus() { ta.focus(); },
      lock() { locked = true; box.classList.add('done'); ta.readOnly = true; sugBox.innerHTML = ''; $$('button', head).forEach(b => { b.disabled = true; }); idle(); if (document.activeElement === ta) ta.blur(); setTimeout(() => peek(box), 160); },
      /* The console's part, for the code that used to write to one: a comparison of outputs after a failed Check, a note, the tutor's button. */
      con: {
        clear() { extra.innerHTML = ''; act.innerHTML = ''; }, out() { }, flush() { },
        add(html) { const d = document.createElement('div'); d.innerHTML = html; extra.appendChild(d); bottom(false); return d; },
        error(f) { api.con.add('<div class="con-tip">' + inline(f.tip) + '</div>'); },
        diff(want, got) { $$('.con-diff', extra).forEach(x => x.parentNode.remove()); api.con.add('<div class="con-diff"><div><span>Goal</span><pre>' + (want === '' ? '(nothing)' : outHtml(want, lang)) + '</pre></div><div><span>Yours</span><pre>' + (got === '' ? '(nothing)' : outHtml(got, lang)) + '</pre></div></div>'); },
        input() { return Promise.resolve(''); },
        action(label, fn) { act.innerHTML = '<button type="button" class="key sm k2" data-tutor>' + label + '</button>'; act.firstChild.onclick = fn; },
        reveal() { peek(box); }
      }
    };
    redraw(); setInput(first.draft);
    termNow = api;
    return api;
  }

