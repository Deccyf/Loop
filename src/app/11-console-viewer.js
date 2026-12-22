  /* ───────── console ───────── */
  function Console(host, idle, title) {
    host.innerHTML = '<div class="con"><div class="con-head"><span>' + (title || 'Console') + '</span><div class="con-act"></div></div>' +
      '<div class="con-body" aria-live="polite" tabindex="0" role="group" aria-label="' + esc(title || 'Console') + ' output"><p class="con-idle">' + (idle || 'Press Run to see what your code does.') + '</p></div></div>';
    const body = $('.con-body', host), act = $('.con-act', host);
    let buf = '', raf = 0, pre = null; const langOf = () => { const at = host.closest('[data-lang]'); return at ? at.dataset.lang : ''; };
    const flush = () => {
      raf = 0; if (!buf) return;
      if (!pre) { pre = document.createElement('pre'); pre.className = 'con-out'; body.appendChild(pre); }
      pre.insertAdjacentHTML('beforeend', outHtml(buf, langOf())); buf = ''; body.scrollTop = body.scrollHeight;
    };
    const api = {
      clear() { if (raf) cancelAnimationFrame(raf); raf = 0; body.innerHTML = ''; pre = null; buf = ''; act.innerHTML = ''; },
      out(t) { buf += t; if (!raf) raf = requestAnimationFrame(flush); },
      flush() { if (raf) cancelAnimationFrame(raf); flush(); },
      add(html) { api.flush(); pre = null; const d = document.createElement('div'); d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; return d; },
      error(f) {
        api.add('<div class="con-err">' + esc(f.name) + (f.line ? ' on line ' + f.line : '') + (f.detail ? ': ' + esc(f.detail) : '') + '</div>' +
          '<div class="con-tip">' + inline(f.tip) + '</div>');
      },
      diff(want, got) {
        api.add('<div class="con-diff"><div><span>Goal</span><pre>' + (want === '' ? '(nothing)' : outHtml(want, langOf())) + '</pre></div><div><span>Yours</span><pre>' + (got === '' ? '(nothing)' : outHtml(got, langOf())) + '</pre></div></div>');
      },
      input(prompt) {
        return new Promise(res => {
          const d = api.add('<pre class="con-out">' + esc(prompt) + '</pre><div class="con-in"><input autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Type your answer"><button type="button" class="key sm">Enter</button></div>');
          const i = $('input', d), b = $('button', d);
          const send = () => { const v = i.value; d.innerHTML = '<pre class="con-out">' + esc(prompt) + esc(v) + '</pre>'; res(v); };
          b.onclick = send; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
          i.focus();
        });
      },
      board(b) { api.flush(); const d = document.createElement('div'); body.insertBefore(d, body.firstChild); boardView(d, b); },
      action(label, fn) { act.innerHTML = '<button type="button" class="key sm k2" data-tutor>' + label + '</button>'; act.firstChild.onclick = fn; },
      reveal() { peek(host); }
    };
    return api;
  }
  /* A circuit drawn by the How computers work engine (sim-cw.js), with words for screen readers.
     A drawing too wide to read when shrunk to the screen (the bigger circuits of Level 2 and on) is kept larger, and slides sideways. */
  const drawHtml = d => { const wide = d.w > 430; return '<figure class="fig cw-fig' + (wide ? ' cw-wide' : '') + '"><div role="img"' + (wide ? ' tabindex="0"' : '') + ' aria-label="' + esc(d.alt).replace(/"/g, '&quot;') + '">' + d.svg + '</div><figcaption>' + esc(d.cap) + (wide ? ' Slide it sideways to see it all.' : '') + '</figcaption></figure>'; };
  /* mode: 'live' (the learner types any input), or an array of preset inputs */
  async function runInto(con, lang, code, mode, trace) {
    if (lang === 'html') { con.clear(); con.render(code); con.reveal(); return K.run(lang, code); }
    if (lang === 'xl') { con.clear(); const x = con.render(code); con.reveal(); return { out: '', screen: x.text || '', err: x.err, line: null, steps: [] }; }
    if (isRx(lang)) {
      con.clear();
      if (coarse() && document.activeElement && document.activeElement.blur) document.activeElement.blur();
      const m = await con.render(code); con.reveal();
      return { out: '', screen: (m.logs || []).join('\n'), err: m.err || null, line: m.line || null, steps: [] };
    }
    con.clear();
    if (coarse() && document.activeElement && document.activeElement.blur) document.activeElement.blur();
    let wait = null;
    const timer = setTimeout(() => { wait = con.add('<p class="con-note">Running…</p>'); }, 350);
    const unwait = () => { clearTimeout(timer); if (wait) { wait.remove(); wait = null; } };
    const opts = { onOut: t => { unwait(); con.out(t); }, trace: !!trace };
    if (con.setup) opts.setup = con.setup;
    if (con.cf) Object.assign(opts, con.cf);
    if (Array.isArray(mode)) opts.inputs = mode; else if (mode === 'live') opts.input = p => { unwait(); return con.input(p); };
    const r = await runCode(lang, code, opts);
    unwait(); con.flush();
    if (r.draw && !r.err) con.add(drawHtml(r.draw));
    const board = lang === 'mpy' && boardOf(r);
    if (board) con.board(board);
    if (r.err) con.error(K.friendly(lang, r.err, code));
    else if (!r.screen && !board) con.add('<p class="con-note">' + (isSql(lang) ? 'It ran, but there was nothing to show.' : 'Your code ran, but nothing was printed.') + '</p>');
    con.reveal();
    return r;
  }

  /* ───────── the practice Pico (Electronics) ─────────
     The board as it was at each moment of the run, played back at the speed it ran (faster for a long run), with the whole run as a
     timeline underneath. The pictures are drawn by K.el; this only moves through time. With reduced motion it shows the end at once. */
  const boardOf = r => { const b = r && r.board; return b && (b.log.length || Object.keys(b.used).length) ? b : null; };
  function boardView(host, b) {
    const E = K.el, T = E.span(b), speed = T > 12 ? T / 12 : 1, moves = b.log.length > 0, strip = E.strip(b, { head: true });
    host.className = 'brd';
    host.innerHTML = '<div class="brd-pic" role="img"></div>' + (strip ? '<div class="brd-strip" role="img" aria-label="' + esc(E.tell(b)) + '">' + strip + '</div>' : '') +
      (moves ? '<div class="brd-bar"><span class="brd-t" aria-hidden="true"></span><button type="button" class="key sm k2" data-replay>Play it again</button></div>' : '');
    const pic = $('.brd-pic', host), clock = $('.brd-t', host), head = $('[data-ph]', host);
    let shown = '', t0 = 0, raf = 0;
    const draw = t => {
      const svg = E.pic(b, t); if (svg !== shown) { pic.innerHTML = svg; shown = svg; }
      if (head) { const x = E.headX(b, t); head.setAttribute('x1', x); head.setAttribute('x2', x); }
      if (clock) clock.textContent = (Math.floor(t * 10) / 10).toFixed(1) + ' s';
    };
    const frame = now => { if (!host.isConnected) return; const t = (now - t0) / 1000 * speed; if (t >= T) { draw(T); raf = 0; return; } draw(t); raf = requestAnimationFrame(frame); };
    const play = () => { cancelAnimationFrame(raf); if (!moves || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { draw(T); return; } t0 = performance.now(); raf = requestAnimationFrame(frame); };
    pic.setAttribute('aria-label', E.now(b, T));
    if (moves) $('[data-replay]', host).onclick = play;
    draw(0); play();
  }

  /* ───────── step-through viewer ───────── */
  function Stepper(host, tr, o) {
    const N = tr.steps.length;
    let i = 0;
    host.innerHTML = '<div class="con stp"><div class="con-head"><span>Step through</span><div class="con-act"><button type="button" class="key sm k2" data-x>Done</button></div></div>' +
      '<div class="stp-body"><p class="stp-now" aria-live="polite"></p><div class="stp-vars"></div><div class="stp-out"><span>Printed so far</span><pre></pre></div></div>' +
      '<div class="stp-nav"><button type="button" class="key sm k2" data-b aria-label="Back one step">' + ICON.back + '</button><span class="stp-n"></span>' +
      '<button type="button" class="key sm wide" data-f><span>Next step</span>' + ICON.fwd + '</button></div></div>';
    const now = $('.stp-now', host), vars = $('.stp-vars', host), out = $('.stp-out pre', host), num = $('.stp-n', host), bb = $('[data-b]', host), bf = $('[data-f]', host);
    const draw = () => {
      const st = tr.steps[i], prev = {};
      if (i) tr.steps[i - 1].vars.forEach(v => { prev[v[0]] = v[1]; });
      if (!st.end) now.innerHTML = 'About to run <b>line ' + st.line + '</b>';
      else if (st.err) now.innerHTML = '<b class="bad">It stopped with an error' + (st.line ? ' on line ' + st.line : '') + '.</b> ' + inline(K.friendly(o.lang, st.err, o.code).tip);
      else now.innerHTML = tr.more ? 'That’s the first ' + (N - 1) + ' steps. The program carried on from here.' : '<b>Finished.</b> That’s the whole program.';
      vars.innerHTML = st.vars.length ? st.vars.map(v => '<div class="var' + (i && prev[v[0]] !== v[1] ? ' chg' : '') + '"><code>' + esc(v[0]) + '</code><code>' + esc(v[1]) + '</code></div>').join('')
        : '<p class="stp-none">No variables yet.</p>';
      const txt = tr.screen.slice(0, st.out);
      out.textContent = txt;
      out.parentNode.classList.toggle('empty', !txt);
      num.textContent = (i + 1) + ' / ' + N;
      bb.disabled = i === 0; bf.disabled = i === N - 1;
      o.onLine(st.end && !st.err ? 0 : st.line);
    };
    bb.onclick = () => { if (i > 0) { i--; draw(); } };
    bf.onclick = () => { if (i < N - 1) { i++; draw(); } };
    $('[data-x]', host).onclick = () => { o.onLine(0); o.onDone(); };
    draw();
    if (L) bump('step', 1, true); else questEvent('step', 1, true);
  }

