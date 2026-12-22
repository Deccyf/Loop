  /* ───────── sheet & tutor ───────── */
  let sheetNow = null;
  function openSheet(html) {
    const sh = $('#sheet'), from = sheetNow ? sheetNow.from : document.activeElement; sh.hidden = false; app.inert = true;
    sh.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">' + html + '</div>';
    const box = sh.firstChild, h = $('h3', box);
    if (h) { box.setAttribute('aria-label', h.textContent); h.setAttribute('aria-level', '2'); }
    scrollers(box);
    try { box.focus({ preventScroll: true }); } catch (e) { }
    const api = { el: box, from: from, onClose: null, close() {
      if (sh.hidden || sheetNow !== api) return;
      sh.hidden = true; sh.innerHTML = ''; sheetNow = null; app.inert = false;
      if (api.onClose) api.onClose();
      // hand focus back to the button that opened it (never to a text box, which would pop the keyboard up)
      if (from && from.tagName === 'BUTTON' && document.contains(from)) { try { from.focus({ preventScroll: true }); } catch (e) { } }
    } };
    sheetNow = api;
    sh.onclick = e => { if (e.target === sh || e.target.closest('[data-close]')) api.close(); };
    return api;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetNow) { e.preventDefault(); sheetNow.close(); } });
  /* A teaching card, shown again over a task that leans on it. The lesson's other cards are one tap away, in case the first isn't the one that's wanted. */
  /* A lesson's teaching cards, read again in a sheet. From the help after a miss it starts at the card the task leans on, with the
     lesson's other cards listed. From the lesson's back button (opt.only) it offers only the cards already reached, with Earlier and Later. */
  function lookBack(back, lang, opt) {
    opt = opt || {};
    const l = back.l, cards = l.steps.map((x, i) => [x, i]).filter(x => x[0].t === 'learn' && (!opt.only || opt.only.indexOf(x[1]) >= 0));
    const draw = i => {
      const c = l.steps[i], rest = cards.filter(x => x[1] !== i), at = cards.findIndex(x => x[1] === i);
      const nav = opt.only && cards.length > 1 ? '<div class="lb-nav">' +
        (at > 0 ? '<button type="button" class="key sm k2" data-card="' + cards[at - 1][1] + '">' + ICON.back + 'Earlier</button>' : '<span></span>') +
        (at < cards.length - 1 ? '<button type="button" class="key sm k2" data-card="' + cards[at + 1][1] + '">Later' + ICON.fwd + '</button>' : '') + '</div>' : '';
      return '<h3>' + esc(c.h) + '</h3><div class="sh-t lb"><div class="prose">' + rich(c.md || '') + '</div>' + (c.fig ? figHtml(c.fig) : '') +
        (c.code ? '<div class="code lines" tabindex="0" role="group" aria-label="Example code">' + codeLines(c.code, lang) + '</div>' : '') + (lang === 'xl' && c.code && c.sheet ? '<div class="xl-host lb-xl"></div>' : '') + '</div>' + nav +
        (rest.length ? '<p class="tag lb-more">' + (opt.only ? 'Cards so far in this lesson' : 'The other cards in this lesson') + '</p><div class="lb-list">' + rest.map(x => '<button type="button" class="key sm k2" data-card="' + x[1] + '">' + esc(x[0].h) + '</button>').join('') + '</div>' : '') +
        '<div class="acts"><button type="button" class="key k2 wide" data-close>' + esc(opt.close || 'Back to the task') + '</button></div>';
    };
    const sh = openSheet(draw(back.i));
    const dress = i => { const c = l.steps[i], x = $('.lb-xl', sh.el); if (x) xlExample(x, c, true); sh.el.setAttribute('aria-label', c.h); const h = $('h3', sh.el); if (h) h.setAttribute('aria-level', '2'); };
    dress(back.i);
    sh.el.addEventListener('click', e => { const b = e.target.closest('[data-card]'); if (!b) return; const i = +b.dataset.card; sh.el.innerHTML = draw(i); dress(i); sh.el.scrollTop = 0; try { sh.el.focus({ preventScroll: true }); } catch (err) { } });
  }
  /* Help with a terminal task's commands. First, what each command it uses does: the practice machine's manual page, or a line for each
     git command. Then, on request, the commands themselves, shown to be typed in: they can't be selected, and the task's terminal
     doesn't accept pasting (Editor's typeOnly). onReveal lets the task know the commands were shown. */
  const GIT_HELP = { init: 'start a repository in this folder', status: 'what has changed, and what is staged', add: 'stage changes, ready to be committed',
    commit: 'save what is staged, with a message after -m', log: 'the history of commits', diff: 'what has changed, line by line', branch: 'list, make or delete branches',
    switch: 'move to another branch (-c makes it first)', checkout: 'move to a branch or an older commit', merge: 'bring another branch’s commits into this one',
    restore: 'put a file back the way it was', remote: 'the copies of this repository kept elsewhere', push: 'send your commits to a remote', pull: 'fetch from a remote, and merge',
    fetch: 'download what’s new on a remote, without merging', clone: 'copy a whole repository', stash: 'put changes aside, and bring them back with pop',
    tag: 'give a commit a name, such as a release', revert: 'make a new commit that undoes an old one', reset: 'move the branch back to an earlier commit',
    show: 'one commit, in full', rebase: 'replay your commits on top of another branch', blame: 'who last changed each line', bisect: 'find the commit that broke something',
    reflog: 'everywhere the branch has pointed lately', config: 'settings, such as your name', rm: 'delete a file, and stage that', mv: 'rename a file, and stage that',
    'cherry-pick': 'copy one commit on to this branch' };
  const SHELL_WORDS = { for: 1, in: 1, do: 1, done: 1, if: 1, then: 1, else: 1, elif: 1, fi: 1, while: 1, until: 1, case: 1, esac: 1, function: 1, return: 1, local: 1, '{': 1, '}': 1 };
  function commandsOf(sol) {
    const out = [], seen = {};
    String(sol).split('\n').forEach(line => {
      line = line.replace(/(^|\s)#.*$/, '').trim(); if (!line) return;
      line.split(/\|\||&&|[|;]/).forEach(part => {
        let w = part.trim().replace(/^[({]\s*/, '').split(/\s+/); if (w[0] === 'sudo') w = w.slice(1);
        const cmd = w[0]; if (!cmd || SHELL_WORDS[cmd] || /[=$]/.test(cmd)) return;
        let key = cmd, text = '';
        if (cmd === 'git') { const sub = w.slice(1).find(x => !/^-/.test(x)); if (!sub || !GIT_HELP[sub]) return; key = 'git ' + sub; text = key + ': ' + GIT_HELP[sub]; }
        else text = K.sh.man ? K.sh.man(cmd) : '';
        if (!text || seen[key]) return; seen[key] = 1; out.push(text);
      });
    });
    return out;
  }
  function termHelp(s, lang, reveal, onReveal) {
    const mans = lang === 'rs' ? K.rs.help(s.sol, s.setup) : lang === 'win' ? K.win.help(s.sol, s.setup) : commandsOf(s.sol);
    const draw = () => '<h3>Help with the commands</h3><div class="sh-t th">' +
      (mans.length ? '<p>These are the commands this task uses, and what each one does. Work out how to put them together, then type them in.</p><div class="th-list">' +
        mans.map(t => {
          // a manual page's example lines are laid out in two columns, which don't fit a phone: each becomes the example, with its meaning under it
          const ls = t.split('\n'), ex = ls.slice(1).map(x => x.trim().split(/\s{2,}/)).filter(x => x[0]);
          return '<div class="th-man"><p><b>' + esc(ls[0]) + '</b></p>' + ex.map(x => '<div class="th-ex">' + (x.length > 1 ? '<code>' + esc(x[0]) + '</code><span>' + esc(x.slice(1).join(' ')) + '</span>' : '<span>' + esc(x[0]) + '</span>') + '</div>').join('') + '</div>';
        }).join('') + '</div>'
        : '<p>This task’s commands are all ones from earlier in the lesson.</p>') +
      (reveal ? '<p class="tag th-tag">The commands, to type in yourself</p><div class="code lines th-cmds" aria-label="The commands">' + codeLines(s.sol, lang) + '</div>' +
        '<p class="th-note">Pasting is switched off in the terminal for these tasks. Typing a command out is how it sticks.</p>'
        : '<div class="acts th-acts"><button type="button" class="key k2" data-reveal>Show me the commands</button></div>') +
      '</div><div class="acts"><button type="button" class="key wide" data-close>Back to the task</button></div>';
    const sh = openSheet(draw());
    if (reveal && onReveal) onReveal();
    sh.el.addEventListener('click', e => {
      if (!e.target.closest('[data-reveal]')) return;
      reveal = true; if (onReveal) onReveal(); sh.el.innerHTML = draw(); sh.el.scrollTop = 0;
    });
  }
  let SAMPLE = null;
  const GONE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
  const tutorRules = lang => 'You are the tutor inside a learn-to-code phone app. The learner is an adult and a complete beginner working through a ' + K.LANG[lang].name + ' course. ' +
    'Reply in British English, in plain friendly sentences, 90 words at most, with no headings and no bullet points. Put any code in backticks. ' +
    'Explain what went wrong in everyday words and point them towards the fix. Do not write out the whole corrected program unless their attempt is one small slip away. ' +
    'Only use ' + K.LANG[lang].name + ' features a beginner at this stage would know.';
  function lessonsSoFar() {
    if (!L || L.kind !== 'lesson') return '';
    const a = L.lesson.course.lessons;
    const upto = a.indexOf(L.lesson) + 1, from = Math.max(0, upto - 14);
    return '\nThey are on Level ' + L.lesson.unit.level.n + ' (' + L.lesson.unit.level.name + ') of the course' + (from ? ', with ' + from + ' earlier lessons behind them' : '') + '. Most recent lessons: ' + a.slice(from, upto).map(l => l.title).join(', ') + '.';
  }
  /* Research on AI tutors is blunt: handing over answers makes people worse once the help is gone, while a tutor that knows the answer
     but only gives hints does not. So the tutor is told the reference answer and forbidden from showing it. */
  const GUARD = '\nYou are given a reference answer so that your hints are accurate. Never show it, quote it or write out a complete answer, even if they ask for it directly. ' +
    'If they ask for the answer, say that working it out is the point and offer a more specific hint instead. Give one hint at a time, the smallest that gets them moving, and finish by saying what to try next.';
  const PLAN = lang => 'You are the tutor inside a learn-to-code phone app. The learner is an adult beginner about to attempt a ' + K.LANG[lang].name + ' task. ' +
    'Break the task into 3 to 5 short steps in plain British English, numbered, one line each. Say what each step achieves, not how to type it. Do not include any code, symbols or keywords at all.';
  async function askTutor(lang, details, o) {
    if (!SAMPLE) return;
    o = o || {};
    const sh = openSheet('<h3>' + (o.plan ? 'A plan for this task' : 'Tutor') + '</h3><div class="sh-t chat" aria-live="polite"></div>' +
      (o.plan ? '' : '<div class="ask" hidden><input class="tin" autocomplete="off" placeholder="Ask a follow-up question" aria-label="Ask a follow-up question"><button type="button" class="key sm" data-send disabled>Ask</button></div>') +
      '<div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
    const box = $('.sh-t', sh.el), ask = $('.ask', sh.el), inp = ask && $('input', ask), send = ask && $('[data-send]', ask), turns = [];
    let ctl = null, busy = false, opening = '';
    sh.onClose = () => { if (ctl) ctl.abort(); };
    const base = (o.plan ? PLAN(lang) : tutorRules(lang) + (o.sol ? GUARD : '')) + lessonsSoFar() + (isSql(lang) ? '\n' + BY.sql.brief + (lang === 'tsql' ? ' The dialect is Microsoft SQL Server (T-SQL): TOP, LEN, ISNULL, GETDATE, variables that start with @, and stored procedures.' : '') : '') + '\n\n' + details +
      (o.sol ? '\n\nReference answer, for your eyes only:\n```\n' + o.sol + '\n```' : '');
    async function go1(question) {
      if (busy) return; busy = true;
      if (question) box.insertAdjacentHTML('beforeend', '<p class="me">' + esc(question) + '</p>');
      const out = document.createElement('div'); out.className = 'ai'; out.innerHTML = '<p class="thinking">Thinking</p>'; box.appendChild(out);
      box.parentNode.scrollTop = box.parentNode.scrollHeight;
      if (ask) { ask.hidden = true; }
      ctl = new AbortController();
      const prompt = base + (opening ? '\n\nYou have already told them: ' + opening : '') + turns.map(t => '\n\nThe learner then asked: ' + t.q + '\nYou replied: ' + t.a).join('') + (question ? '\n\nThe learner now asks: ' + question + '\nReply to that, keeping to the same rules.' : '');
      try {
        const r = await SAMPLE(prompt, { modelTier: 'quick', signal: ctl.signal, onText: u => { out.innerHTML = richAI(u.text, lang); } });
        out.innerHTML = richAI(r.text, lang);
        if (question) turns.push({ q: question, a: r.text }); else opening = r.text;
        if (ask) {
          if (turns.length < 4) { ask.hidden = false; inp.value = ''; send.disabled = true; }
          else box.insertAdjacentHTML('beforeend', '<p class="muted">That’s as far as the tutor goes on one question. Have another go at it.</p>');
        }
      } catch (e) {
        const code = e && e.code;
        if (code === 'cancelled') return;
        if (GONE.indexOf(code) >= 0) {
          SAMPLE = null; out.innerHTML = '<p>The tutor isn’t switched on for this app, so it’s been hidden.</p>';
          $$('[data-tutor]').forEach(b => b.remove());
        } else if (code === 'rate_limited') out.innerHTML = '<p>The tutor is busy at the moment. Try again in a minute.</p>';
        else out.innerHTML = '<p>The tutor couldn’t answer just then. Close this and try again.</p>';
      }
      busy = false;
    }
    if (ask) {
      inp.oninput = () => { send.disabled = !inp.value.trim(); };
      inp.onkeydown = e => { if (e.key === 'Enter' && !send.disabled) { e.preventDefault(); send.click(); } };
      send.onclick = () => { const q = inp.value.trim().slice(0, 300); if (q) go1(q); };
    }
    go1('');
  }
  const tutorBtn = fn => SAMPLE ? [{ label: 'Explain', cls: 'k2', tutor: true, fn: fn }] : [];

