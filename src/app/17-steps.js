  const cfOf = (s, reqs) => ({ reqs: reqs, vars: s.vars, kv: s.kv, d1: s.d1, net: s.net, r2: s.r2, dos: s.dos, queues: s.queues, assets: s.assets, workerFirst: s.workerFirst, cache: s.cache, limits: s.limits });   // what a Worker step runs against
  const goalBox = (label, text) => '<div class="goal-box"><span>' + esc(label) + '</span><pre>' + outHtml(text, L && L.lang) + '</pre></div>';

  const figHtml = id => { const f = typeof LOOP_FIGS !== 'undefined' && LOOP_FIGS[id]; return f ? '<figure class="fig' + (f.img ? ' photo' : '') + '">' + (f.img ? '<img src="' + f.img + '" width="' + f.w + '" height="' + f.h + '" alt="' + esc(f.alt).replace(/"/g, '&quot;') + '" decoding="async">' : '<div role="img" aria-label="' + esc(f.alt).replace(/"/g, '&quot;') + '">' + f.svg + '</div>') + '<figcaption>' + esc(f.cap) + (f.by ? '<a class="fig-by" href="' + esc(f.by.page) + '" target="_blank" rel="noopener">' + (f.by.who ? 'Photo: ' + esc(f.by.who) + ', Wikimedia Commons, ' : 'Photo from Wikimedia Commons, ') + esc(f.by.lic) + '</a>' : '') + '</figcaption></figure>' : ''; };
  function stepLearn(s, el) {
    const lang = L.lang;
    el.innerHTML = '<h2 class="q">' + esc(s.h) + '</h2><div class="prose">' + rich(s.md) + '</div>' + (s.fig ? figHtml(s.fig) : '') +
      (s.code ? '<div class="snip"><div class="code lines" tabindex="0" role="group" aria-label="Example code">' + codeLines(s.code, lang) + '</div><div class="snip-host"><div class="snip-out"><span>Console</span><pre class="wait">Run the example to see what it prints.</pre></div></div></div>' : '');
    if (!s.code || s.norun) { if (s.norun) { const sh = $('.snip-host', el); if (sh) sh.remove(); } footBtn('Continue', pass); return; }
    if (lang === 'html' || isRx(lang)) { $('.snip-out span', el).textContent = 'Preview'; $('.snip-out pre', el).textContent = isRx(lang) ? 'Run the example to see it work.' : 'Run the example to see the page.'; }
    else if (isSql(lang)) { $('.snip-out span', el).textContent = 'Result'; $('.snip-out pre', el).textContent = 'Run the example to see the answer.'; }
    else if (lang === 'git') { $('.snip-out span', el).textContent = 'Terminal'; $('.snip-out pre', el).textContent = 'Run the example to see what Git says.'; }
    else if (lang === 'rs') { $('.snip-out span', el).textContent = 'Console'; $('.snip-out pre', el).textContent = 'Run the example to see what the device says.'; }
    else if (isWin(lang)) { $('.snip-out span', el).textContent = 'Terminal'; $('.snip-out pre', el).textContent = 'Run the example to see what Windows says.'; }
    else if (lang === 'cf') { $('.snip-out span', el).textContent = 'Response'; $('.snip-out pre', el).textContent = 'Run the example to send the request.'; }
    else if (isSh(lang)) { $('.snip-out span', el).textContent = 'Terminal'; $('.snip-out pre', el).textContent = 'Run the example to see what the terminal says.'; }
    else if (lang === 'pc') { $('.snip-out span', el).textContent = 'Build check'; $('.snip-out pre', el).textContent = 'Run the example to check the build.'; }
    else if (lang === 'cw') { $('.snip-out span', el).textContent = 'Output'; $('.snip-out pre', el).textContent = 'Run the example to see what it does.'; }
    else if (lang === 'xl') { $('.snip-host', el).innerHTML = '<div class="snip-out pvw"><span>Sheet</span><div class="xl-host"></div><div class="xl-note"></div></div>'; xlExample($('.xl-host', el), s, false); }
    const host = $('.snip-host', el), markLine = n => $$('.cl', el).forEach(c => c.classList.toggle('on', +c.dataset.l === n));
    let shown = '', typeErr = false, drawn = null, cwStop = false, cwAsm = false, board = null;   // a TypeScript example stopped by a type error never ran, so there is nothing to step through; drawn, cwStop and cwAsm: a How computers work circuit's drawing, whether it stopped, and whether the program never got past the assembler (so, like a TypeScript type error, there is nothing to step through) with a message
    const withBoard = (b, text) => { const o = $('.snip-out', host), old = $('.brd', host); if (old) old.remove(); if (!o) return; $('pre', o).hidden = !!b && !text; if (!b) return; const d = document.createElement('div'); o.insertBefore(d, $('pre', o)); boardView(d, b); };
    const showOut = () => {
      host.innerHTML = '<div class="snip-out"><span>' + (isSql(lang) ? 'Result' : lang === 'rs' ? 'Console' : isTerm(lang) ? 'Terminal' : lang === 'pc' ? 'Build check' : lang === 'cw' ? 'Output' : lang === 'cf' ? 'Response' : 'Console') + '</span><pre></pre>' + '<div class="snip-acts">' + (s.code.indexOf('\n') > 0 && (lang === 'py' || lang === 'js' || lang === 'lua' || (lang === 'ts' && !typeErr) || (lang === 'cw' && !cwAsm && K.cw.isProgram(s.code, s.setup))) ? '<button type="button" class="key sm k2 snip-step">' + ICON.steps + 'Step through it</button>' : '') + '<button type="button" class="key sm k2 snip-edit">Change it</button></div></div>';
      $('pre', host).innerHTML = outHtml(shown, lang); withBoard(board, shown);
      if (drawn) $('pre', host).insertAdjacentHTML('afterend', drawHtml(drawn));
      if (lang === 'cw') $('pre', host).classList.toggle('bad', cwStop);
      $('.snip-edit', host).onclick = () => {
        const box = $('.snip > .code', el), eh = document.createElement('div');
        eh.className = 'ed-host tink'; box.replaceWith(eh);
        host.innerHTML = '<div class="snip-out"><span>' + (isSql(lang) ? 'Result' : lang === 'rs' ? 'Console' : isTerm(lang) ? 'Terminal' : lang === 'pc' ? 'Build check' : lang === 'cw' ? 'Output' : lang === 'cf' ? 'Response' : 'Console') + '</span><pre></pre><div class="snip-acts"><button type="button" class="key sm k2 snip-back">Put it back</button></div></div>';
        $('pre', host).innerHTML = outHtml(shown, lang); withBoard(board, shown);
        if (drawn) $('pre', host).insertAdjacentHTML('afterend', drawHtml(drawn));
        const ed = Editor(eh, { value: s.code, lang: lang, file: lang === 'rs' ? 'console' : isTerm(lang) ? 'terminal' : lang === 'pc' ? 'parts list' : 'example.' + K.LANG[lang].ext, min: Math.min(10, s.code.split('\n').length + 1), max: 10, onRun: async () => {
          ed.busy(true);
          const code = ed.value, r = await runCode(lang, code, Object.assign({ inputs: s.ins || [] }, s.setup ? { setup: s.setup } : {}, lang === 'cf' ? cfOf(s, s.req) : {}));
          ed.busy(false);
          const pre = $('pre', host); if (!pre) return;
          const got = K.norm(r.screen);
          if (lang === 'mpy') withBoard(boardOf(r), got || r.err);
          if (r.err) { const f = K.friendly(lang, r.err, code); pre.innerHTML = outHtml(got ? got + '\n' : '', lang); pre.append(f.name + (f.line ? ' on line ' + f.line : '') + (f.detail ? ': ' + f.detail : '') + '\n' + String(f.tip).replace(/`/g, '')); }
          else pre.innerHTML = outHtml(got || 'Nothing was printed.', lang);
          if (lang === 'cw') { const old = $('.cw-fig', host); if (old) old.remove(); if (r.draw && !r.err) pre.insertAdjacentHTML('afterend', drawHtml(r.draw)); }
          pre.classList.toggle('bad', !!r.err && !isWin(lang)); peek(host);
        } });
        $('.snip-back', host).onclick = () => { eh.outerHTML = '<div class="code lines" tabindex="0" role="group" aria-label="Example code">' + codeLines(s.code, lang) + '</div>'; showOut(); };
        toast('Change anything, then press Run');
      };
      const sb = $('.snip-step', host);
      if (sb) sb.onclick = async () => {
        sb.disabled = true;
        const tr = await runCode(lang, s.code, Object.assign({ trace: true, inputs: s.ins || [] }, lang === 'cw' && s.setup ? { setup: s.setup } : {}));
        if (!L || !host.isConnected) return;
        if (tr.steps.length < 2) { sb.disabled = false; toast('This one can’t be stepped through'); return; }
        Stepper(host, tr, { lang: lang, code: s.code, onLine: markLine, onDone: showOut });
        peek(host);
      };
    };
    const b = footBtn(ICON.play + ' Run the example', async () => {
      b.disabled = true;
      if (lang === 'html') {
        host.innerHTML = '<div class="snip-out pvw"><span>Preview</span><div class="pv-frame"></div></div>';
        renderPage($('.pv-frame', host), s.code); peek(host); footBtn('Continue', pass);
        return;
      }
      if (lang === 'xl') {
        const x = xlExample($('.xl-host', host), s, true), bad = x.order.find(k => x.ev.kinds[k] === 'e');
        if (bad) $('.xl-note', host).innerHTML = '<div class="con-tip">' + esc(bad + ' shows ' + x.ev.vals[bad] + '. ' + (K.xl.TIPS[x.ev.vals[bad]] || '')) + '</div>';
        peek(host); footBtn('Continue', pass);
        return;
      }
      if (isRx(lang)) {
        host.innerHTML = '<div class="snip-out pvw"><span>Preview</span><div class="pv-frame"></div><pre class="pv-log" hidden></pre></div>';
        const logEl = $('.pv-log', host);
        const m = await (lang === 'next' ? mountNext : mountJsx)($('.pv-frame', host), s.code, { css: s.css, net: s.net, env: s.env, cookies: s.cookies, headers: s.headers, path: s.path, show: s.show, onLog: t => { logEl.hidden = false; logEl.textContent += t + '\n'; } });
        if (!L || !host.isConnected) return;
        if (m.err) { $('.pv-frame', host).hidden = lang !== 'next' || !m.page; logEl.hidden = false; logEl.textContent = friendlyNext(m.err, s.code, m.line).tip.replace(/`/g, ''); }
        peek(host); footBtn('Continue', pass);
        return;
      }
      $('.snip-out pre', el).textContent = 'Running…';
      const r = await runCode(lang, s.code, Object.assign({ inputs: s.ins || [] }, s.setup ? { setup: s.setup } : {}, lang === 'cf' ? cfOf(s, s.req) : {}));
      if (!L || !host.isConnected) return;
      shown = isTerm(lang) || lang === 'pc' || lang === 'cf' || lang === 'tsql' || lang === 'cw' ? K.norm(r.screen) : (r.err || !r.screen) ? s.out : K.norm(r.screen);
      if (lang === 'tsql' && r.err && r.err !== 'ENGINE') shown = (shown ? shown.replace(/\s+$/, '') + '\n\n' : '') + 'Error: ' + K.friendly(lang, r.err).detail;      // an example that is stopped on purpose shows what SQL Server said
      if (lang === 'cf' && r.err && r.err !== 'ENGINE' && /^[A-Za-z]*Error:/.test(String(r.err))) { const fe = K.friendly(lang, r.err, s.code); shown = (shown ? shown.replace(/\s+$/, '') + '\n' : '') + 'The Worker threw an error:\n' + fe.name + ': ' + fe.detail; }      // and a Worker that falls over shows what it threw
      // a TypeScript example that stops on purpose shows what the compiler said, as tsc would print it, or what stopped it running
      if (lang === 'ts' && r.err && r.err !== 'ENGINE') { const fe = K.friendly(lang, r.err, s.code), sc = K.norm(r.screen); typeErr = /^error TS/.test(r.err); shown = /^error TS/.test(r.err) ? sc : (sc ? sc + '\n' : '') + fe.name + ': ' + fe.detail + (fe.line ? ' on line ' + fe.line : ''); }
      // a Lua example that stops on purpose shows what the lua command would print
      if (lang === 'lua' && r.err && r.err !== 'ENGINE') { const sc = K.norm(r.screen); shown = (sc ? sc + '\n' : '') + 'lua: ' + r.err; }
      // a circuit or program that stops on purpose shows why, and a circuit that runs is drawn
      if (lang === 'cw') { drawn = r.err ? null : r.draw || null; cwStop = !!r.err && r.err !== 'ENGINE'; cwAsm = cwStop && /^Program\b/.test(r.err); if (r.err) { const fe = K.friendly(lang, r.err, s.code), sc = K.norm(r.screen); shown = (sc ? sc + '\n\n' : '') + fe.name + (fe.line ? ' on line ' + fe.line : '') + ': ' + fe.detail; } }
      // the practice Pico: the board plays back what happened, and an error reads as Thonny's Shell would show it
      if (lang === 'mpy') { const sc = K.norm(r.screen); board = boardOf(r); shown = r.err && r.err !== 'ENGINE' ? (sc ? sc + '\n' : '') + 'Traceback (most recent call last):\n  File "<stdin>", line ' + (r.line || 1) + ', in <module>\n' + String(r.err).replace(/ on line \d+$/, '') : r.err ? s.out || '' : sc; }
      showOut(); peek(host);
      footBtn('Continue', pass);
    });
  }

  /* ── Open-ended projects: a brief and a checklist, with no single right answer ──
     Each item of step.checks has `text` (shown) and one or more tests, all of which must hold:
       re / not   the code matches (or doesn't match) a pattern, comments aside
       out        what the program shows matches a pattern          lines   it shows at least this many lines
       probe+want code added at the end, whose own output must equal a string or match a pattern
                  (in a terminal course the probe is a command; in SQL it is a query)
       dom        page rules, as in web lessons                     rules   a PC parts brief (see sim-pc.js)
       flow       React and Next.js: a script of presses, typing and page rules, as in their lessons
       reqs+expect  Cloudflare: requests to send, and for each one { status, body, header: [name, pattern] } (or null to skip it)
     Nothing is marked wrong along the way: the list just fills in. */
  const PROBE = '@@PROBE@@';
  async function openProbe(lang, s, code, probe) {
    if (lang === 'cw') { const got = K.cw.probe(code, s.setup, probe); return got === null ? null : K.norm(got).trim(); }
    if (lang === 'rs' || isWin(lang)) { const sim = K[lang].run(code, { setup: s.setup }).sim; return K.norm(probe.split('\n').map(l => sim.probe(l)).join('\n')).trim(); }
    if (isSh(lang) || lang === 'git') {
      const sim = (lang === 'git' ? K.git.run(code, { setup: s.setup }) : K.sh.run(code, { world: lang, setup: s.setup })).sim;
      return K.norm(probe.split('\n').map(l => sim.exec(l)).join('\n')).trim();
    }
    const mark = lang === 'py' || lang === 'lua' ? 'print("' + PROBE + '")' : lang === 'js' || lang === 'ts' ? 'console.log("' + PROBE + '");' : "SELECT '" + PROBE + "' AS probe;";
    const gap = lang === 'tsql' ? '\nGO\n' : isSql(lang) ? '\n;\n' : '\n';      // in T-SQL a procedure's body runs to the end of its batch, so the probe gets a batch of its own
    const r = await runCode(lang, code.replace(/\s*$/, '') + gap + mark + (lang === 'tsql' ? gap : '\n') + probe, s.setup ? { setup: s.setup } : {});
    const out = String(r.screen || r.out || ''), at = out.lastIndexOf(PROBE);
    return r.err || at < 0 ? null : K.norm(out.slice(at + PROBE.length)).trim();
  }
  async function openTest(lang, s, code, r) {
    const src = K.stripComments(code, lang), screen = K.norm(String(r.screen || r.out || '')), res = [];
    let host = null, page = null;
    for (const c of s.checks) {
      let ok = true;
      try {
        if (c.re) ok = [].concat(c.re).every(x => x.test(src));
        if (ok && c.not) ok = ![].concat(c.not).some(x => x.test(src));
        if (ok && c.out) ok = c.out.test(screen);
        if (ok && c.lines) ok = !r.err && screen.split('\n').filter(x => x.trim()).length >= c.lines;
        if (ok && c.probe !== undefined) { const got = await openProbe(lang, s, code, c.probe); ok = got !== null && (typeof c.want === 'string' ? got === c.want : c.want.test(got)); }
        if (ok && c.dom) {
          if (!host) { host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:320px;visibility:hidden'; document.body.appendChild(host); page = renderPage(host, code).page; }
          ok = !domFail(page, c.dom.map(d => Object.assign({ msg: 'no' }, d)));
        }
        if (ok && c.rules) ok = K.pc.check({ rules: c.rules }, code).ok;
        if (ok && c.board) ok = !r.err && !!c.board(K.el.view(r.board));         // the practice Pico: a test of what happened on the board
        if (ok && c.flow) ok = (await (lang === 'next' ? checkNext : checkJsx)({ flow: c.flow, net: s.net, stored: s.stored, env: s.env, cookies: s.cookies, headers: s.headers, css: s.css }, code)).ok;
        if (ok && c.reqs) {
          const w = await runCode('cf', code, cfOf(s, c.reqs)), ex = w.exchanges || [];
          ok = (c.expect || []).every((e, i) => !e || (ex[i] && !ex[i].err && (e.status === undefined || ex[i].status === e.status) &&
            (e.body === undefined || (typeof e.body === 'string' ? ex[i].body === e.body : e.body.test(ex[i].body))) && (!e.header || e.header[1].test(ex[i].headers[e.header[0].toLowerCase()] || ''))));
        }
      } catch (e) { ok = false; }
      res.push(!!ok);
    }
    if (host) host.remove();
    return res;
  }
  function stepOpen(s, el, idx) {
    const lang = L.lang, n = s.checks.length;
    // The brief and the checklist fold away after the first check, so that the editor is on the first screen. One tap opens them again.
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2><details class="op-fold" open><summary><span>The brief and the checklist</span><b class="op-count">0 of ' + n + ' done</b></summary>' +
      '<div class="prose">' + rich(s.md || '') + '</div>' +
      '<ul class="oplist" aria-label="What it needs">' + s.checks.map(c => '<li><i></i><span>' + inline(c.text) + '<b class="sr"></b></span></li>').join('') + '</ul></details>' +
      '<p class="op-next" aria-live="polite"></p><div class="op-acts"></div><div class="ed-host"></div><div class="con-host"></div>';
    const items = $$('.oplist li', el), next = $('.op-next', el), acts = $('.op-acts', el), fold = $('.op-fold', el), count = $('.op-count', el);
    let folded = false, done = false, testN = 0;
    // in a terminal course the project is a terminal session (unless the script view is on), and the list fills in as the commands are entered
    const begin0 = isTerm(lang) ? termStart(s, '') : s.starter || '';
    const bench = Bench($('.ed-host', el), $('.con-host', el), { value: begin0, start: begin0, lang: lang, file: L.lesson.course.main, css: s.css || '', setup: s.setup || '', min: 6, max: 14,
      net: s.net || null, stored: s.stored || null, env: s.env || null, cookies: s.cookies || null, headers: s.headers || null, cf: lang === 'cf' ? cfOf(s, s.reqs) : null,
      onEnter: (code, sess) => { if (!sess.more) setTimeout(() => check(false), 0); } });
    let tries = 0;
    const way = () => openSheet('<h3>One way to do it</h3><div class="sh-t"><p>There’s no single right answer to a project. This is one version that meets the brief, to compare with yours.</p><pre class="code sm">' + hl(s.sol, lang) + '</pre></div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
    if (SAMPLE) {
      acts.insertAdjacentHTML('beforeend', '<button type="button" class="key sm k2" data-tutor data-review>Ask for a review</button>');
      $('[data-review]', acts).onclick = () => askTutor(lang, 'They are building an open-ended project, so there is no single right answer.\nBrief: ' + s.q + '\n' + (s.md || '') + '\nWhat it needs:\n' + s.checks.map(c => '- ' + c.text).join('\n') +
        '\nTheir work so far:\n```\n' + bench.ed.value + '\n```\nReview it as a friendly senior colleague would: say what works, then the one or two changes that would improve it most. Do not rewrite it for them.');
    }
    /* pressed: the Check button. Without it, this is the quiet look after each command in a terminal, which ticks the list and says no more. */
    async function check(pressed) {
      if (bench.busy || done) return;
      if (pressed && bench.term) bench.term.enter(true);
      const code = bench.term ? bench.term.code : bench.ed.value, mine = ++testN;
      if (!code.trim()) { if (pressed) toast(bench.term ? 'Type a command first' : 'Write something first'); return; }
      const r = await bench.run([]); if (!r || !L || !el.isConnected || done || mine !== testN) return;
      if (r.err && /^ENGINE/.test(String(r.err))) { if (pressed) toast('That couldn’t be checked just now. Try again in a moment.'); return; }
      const res = await openTest(lang, s, code, r);
      if (!L || !el.isConnected || done || mine !== testN) return;
      res.forEach((ok, i) => { items[i].classList.toggle('ok', ok); $('.sr', items[i]).textContent = ok ? ', done' : ', still to do'; });
      const got = res.filter(Boolean).length;
      count.textContent = got + ' of ' + n + ' done';
      if (pressed && !folded && got < n) { folded = true; fold.open = false; }
      if (got === n) {
        done = true; next.textContent = ''; L.carry = code; bump('code', 1);
        if (bench.term) bench.term.lock();
        good(s, idx, s.sol ? [{ label: 'One way', cls: 'k2', fn: way }] : null);
        return;
      }
      if (!pressed) return;
      tries++;
      const miss = s.checks[res.indexOf(false)];
      next.innerHTML = '<b>' + got + ' of ' + n + ' done.</b> Next: ' + inline(miss.tip || miss.text);
      if (tries >= 3 && s.sol && !$('[data-way]', acts)) { acts.insertAdjacentHTML('beforeend', '<button type="button" class="key sm k2" data-way>Stuck? See one way</button>'); $('[data-way]', acts).onclick = way; }
      if (next.scrollIntoView) next.scrollIntoView({ block: 'center' });
    }
    footBtn('Check my project', () => check(true));
  }
  /* Things to do on a real computer. The app can't see them, so the learner ticks each one off, and nothing is marked. */
  function stepDo(s, el) {
    el.innerHTML = '<h2 class="q">' + esc(s.h) + '</h2><div class="prose">' + rich(s.md || '') + '</div>' +
      (s.code ? '<pre class="code docode">' + hl(s.code, s.as || 'sh') + '</pre>' : '') +
      '<ul class="dolist">' + s.items.map((t, i) => '<li><button type="button" class="doit" role="checkbox" aria-checked="false" data-i="' + i + '"><i></i><span>' + inline(t) + '</span></button></li>').join('') + '</ul>' +
      '<p class="muted donote">Tick each one as you do it. If you’re away from your computer, carry on and come back to this lesson later.</p>';
    const boxes = $$('.doit', el);
    const sync = () => { const all = boxes.every(b => b.getAttribute('aria-checked') === 'true'), btn = footBtn(all ? 'Done' : 'I’ll do this later', pass); btn.classList.toggle('k2', !all); };
    boxes.forEach(b => { b.onclick = () => { b.setAttribute('aria-checked', b.getAttribute('aria-checked') === 'true' ? 'false' : 'true'); sync(); }; });
    sync();
  }
  function stepChoice(s, el, idx) {
    const lang = L.lang, order = shuffle(s.opts.map((_, i) => i));
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2>' + (s.fig ? figHtml(s.fig) : '') + (s.code ? codeBox(s.code, lang) : '') +
      '<div class="opts" role="radiogroup">' + order.map(i => '<button type="button" class="opt' + (s.mono ? ' mono' : '') + '" role="radio" aria-checked="false" data-i="' + i + '">' + (s.mono ? hl(s.opts[i], lang) : inline(s.opts[i])) + '</button>').join('') + '</div>';
    let sel = null;
    const opts = $$('.opt', el);
    const btn = footBtn('Check', () => {
      opts.forEach(x => { const i = +x.dataset.i; x.classList.remove('sel'); x.disabled = true; if (i === s.a) x.classList.add('right'); else if (i === sel) x.classList.add('wrong'); });
      if (sel === s.a) good(s, idx);
      else wrong(s, idx, '', () => askTutor(lang, 'Question: ' + s.q + (s.code ? '\nCode shown:\n```\n' + s.code + '\n```' : '') + '\nOptions: ' + s.opts.join(' | ') + '\nThey chose: ' + s.opts[sel] + '\nCorrect answer: ' + s.opts[s.a] + '\nExplain why the correct answer is right and what the mix-up probably was.'));
    }, true);
    opts.forEach(b => { b.onclick = () => { sel = +b.dataset.i; opts.forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-checked', x === b); }); btn.disabled = false; }; });
  }

  function stepBlank(s, el, idx) {
    const lang = L.lang, parts = s.code.split('___'), fill = s.gaps.map(() => null), opts = shuffle(s.opts.slice());
    let locked = false;
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2><pre class="code"></pre><div class="bank">' +
      opts.map((o, i) => '<button type="button" class="cap" data-o="' + i + '">' + esc(o) + '</button>').join('') + '</div>';
    const code = $('.code', el), caps = $$('.cap', el);
    const filled = () => parts.map((p, i) => p + (i < s.gaps.length ? s.gaps[i] : '')).join('');
    const btn = footBtn('Check', () => {
      locked = true;
      const ok = fill.every((o, i) => opts[o] === s.gaps[i]);
      draw(ok);
      caps.forEach(c => { c.disabled = true; });
      if (ok) good(s, idx);
      else wrong(s, idx, '<pre class="code sm">' + hl(filled(), lang) + '</pre>', () => askTutor(lang, 'Fill-the-gap question: ' + s.q + '\nCode with a gap:\n```\n' + s.code + '\n```\nThey put: ' + fill.map(o => opts[o]).join(', ') + '\nCorrect: ' + s.gaps.join(', ') + '\nExplain why.'));
    }, true);
    function draw(result) {
      code.innerHTML = parts.map((p, i) => hl(p, lang) + (i < s.gaps.length ? '<button type="button" class="gap' + (fill[i] !== null ? ' filled' : '') +
        (result === undefined ? '' : opts[fill[i]] === s.gaps[i] ? ' right' : ' wrong') + '" data-g="' + i + '" aria-label="Gap' + (fill[i] !== null ? ', filled with ' + esc(opts[fill[i]]) : ', empty') + '">' + (fill[i] !== null ? esc(opts[fill[i]]) : '&nbsp;') + '</button>' : '')).join('');
      caps.forEach(c => { const u = fill.indexOf(+c.dataset.o) >= 0; c.classList.toggle('used', u); c.disabled = u; });
      btn.disabled = fill.indexOf(null) >= 0;
    }
    el.onclick = e => {
      if (locked) return;
      const g = e.target.closest('.gap'), c = e.target.closest('.cap');
      if (g) { fill[+g.dataset.g] = null; draw(); }
      else if (c && !c.disabled) { const i = fill.indexOf(null); if (i >= 0) { fill[i] = +c.dataset.o; draw(); } }
    };
    draw();
  }

  function stepOrder(s, el, idx) {
    const lang = L.lang, want = s.lines.join('\n');
    let items = s.lines.concat(s.extra || []).map((t, i) => ({ t: t, i: i }));
    for (let k = 0; k < 6; k++) { shuffle(items); if (items.length < 2 || items.slice(0, s.lines.length).map(x => x.t).join('\n') !== want) break; }
    const picked = [];
    let locked = false;
    const cls = 'cap' + (s.inline ? '' : ' line');
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2>' + (s.out ? goalBox('It should print', s.out) : '') +
      '<div class="build' + (s.inline ? ' inline' : '') + '" aria-label="Your code"></div><div class="bank' + (s.inline ? '' : ' col') + '"></div>';
    const build = $('.build', el), bank = $('.bank', el);
    const btn = footBtn('Check', () => {
      locked = true;
      const ok = picked.map(p => p.t).join('\n') === want;
      build.classList.add(ok ? 'right' : 'wrong'); $$('.cap', el).forEach(c => { c.disabled = true; });
      if (ok) good(s, idx);
      else wrong(s, idx, '<pre class="code sm">' + hl(s.inline ? s.lines.join('') : want, lang) + '</pre>', () => askTutor(lang, 'Put-the-code-in-order question: ' + s.q + (s.out ? '\nIt should print:\n' + s.out : '') + '\nThey built:\n```\n' + picked.map(p => p.t).join(s.inline ? '' : '\n') + '\n```\nCorrect:\n```\n' + (s.inline ? s.lines.join('') : want) + '\n```\nExplain why the order matters here.'));
    }, true);
    function draw() {
      build.innerHTML = picked.length ? picked.map((p, k) => '<button type="button" class="' + cls + '" data-b="' + k + '">' + hl(p.t, lang) + '</button>').join('')
        : '<span class="ph">' + (s.inline ? 'Tap the pieces below, in order' : 'Tap the lines below, in order') + '</span>';
      bank.innerHTML = items.map(it => { const u = picked.indexOf(it) >= 0; return '<button type="button" class="' + cls + (u ? ' used' : '') + '" data-k="' + it.i + '"' + (u ? ' disabled' : '') + '>' + hl(it.t, lang) + '</button>'; }).join('');
      btn.disabled = picked.length < s.lines.length;
    }
    el.onclick = e => {
      if (locked) return;
      const c = e.target.closest('.cap'); if (!c || c.disabled) return;
      if (c.dataset.b !== undefined) picked.splice(+c.dataset.b, 1);
      else picked.push(items.find(it => it.i === +c.dataset.k));
      draw();
    };
    draw();
  }

