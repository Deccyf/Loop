  /* ───────── lesson engine ───────── */
  let L = null;
  function begin(kind, lesson, steps, lang) {
    L = { kind: kind, lesson: lesson, lang: lang, steps: steps, queue: steps.map((_, i) => i), done: 0, total: steps.length, miss: {}, rated: {}, carry: null, combo: 0, best: 0, qsnap: questSnap() };
    go('lesson');
  }
  /* A lesson opens with up to two due questions from earlier lessons, so old material keeps being retrieved. */
  function startLesson(l) {
    const t = dayNum(), warm = reviewPool(l.course)
      .filter(x => x.due <= t && S.mem[x.s.sid] && x.s.sid.indexOf(l.id + '.') !== 0 && x.s.t !== 'code' && x.s.t !== 'fix')
      .sort((a, b) => (a.due - b.due) || (a.r - b.r)).slice(0, 2).map(x => Object.assign({}, x.s, { tag: 'Warm-up from an earlier lesson' }));
    begin('lesson', l, warm.concat(l.steps), l.course.lang);
  }
  /* Once a question has been answered right a couple of times, the review asks for more: recall instead of recognition, writing instead of arranging. */
  async function upgrade(x, lang) {
    const s = x.s;
    if (x.str < 2) return s;
    if (s.t === 'choice' && s.code && s.opts[s.a].indexOf('\n') < 0 && (lang === 'py' || lang === 'mpy' || lang === 'js' || lang === 'ts' || lang === 'lua' || lang === 'sql')) {
      const r = await runCode(lang, s.code, { limit: 800 });
      if (!r.err && K.norm(r.out) === s.opts[s.a]) return { t: 'type', sid: s.sid, tag: 'Harder version: no options this time', q: 'Type exactly what this prints', code: s.code, answers: [s.opts[s.a]], why: s.why };
    }
    if (s.t === 'blank' && s.gaps.length === 1) return { t: 'type', sid: s.sid, tag: 'Harder version: type the missing piece', q: s.q, gap: s.code, answers: [s.gaps[0]], why: s.why };
    if (s.t === 'order' && !s.inline && s.out) {
      const kws = lang === 'py' || lang === 'mpy' ? ['if', 'elif', 'else', 'for', 'while', 'def', 'return'] : lang === 'lua' ? ['if', 'elseif', 'else', 'for', 'while', 'repeat', 'function', 'return'] : ['if', 'else', 'for', 'while', 'function', 'return'];
      const sol = s.lines.join('\n'), given = (lang === 'py' || lang === 'mpy' ? /^\w+\s*=[^=]/ : lang === 'lua' ? /^(local\s|\w+\s*=[^=])/ : /^(let|const)\s/).test(s.lines[0]) ? s.lines[0] + '\n' : '';
      return { t: 'code', sid: s.sid, tag: 'Harder version: write it from scratch', q: s.q, starter: given, expect: s.out,
        must: kws.filter(k => new RegExp('\\b' + k + '\\b').test(sol)).map(k => [new RegExp('\\b' + k + '\\b'), 'Use `' + k + '` here, the way the original did.']),
        hint: 'It ' + (given ? 'carries on' : 'starts') + ' with `' + s.lines[given ? 1 : 0].trim() + '`.', sol: sol, why: s.why };
    }
    return s;
  }
  /* A bonus for reviews: take an example the learner has seen, and ask what a variable ends up holding. */
  async function traceBonus(C) {
    const lang = C.lang, cands = [];
    if (lang !== 'py' && lang !== 'js' && lang !== 'ts' && lang !== 'lua') return null;
    C.lessons.forEach(l => { if (S.done[l.id]) l.steps.forEach(s => { if (s.t === 'learn' && s.code && !s.ins && s.code.indexOf('\n') > 0 && !/setTimeout|setInterval|Promise|\basync\b/.test(s.code)) cands.push(s); }); });
    shuffle(cands);
    for (let i = 0; i < Math.min(6, cands.length); i++) {
      const s = cands[i], tr = await runCode(lang, s.code, { trace: true, limit: 800 });
      if (tr.err || tr.steps.length < 3) continue;
      const first = {}, last = tr.steps[tr.steps.length - 1].vars;
      tr.steps.forEach(st => st.vars.forEach(v => { if (!(v[0] in first)) first[v[0]] = v[1]; }));
      const pick = shuffle(last.filter(v => !v[2] && first[v[0]] !== v[1] && /^(-?\d+(\.\d{1,2})?|True|False|true|false|'[^']{1,12}')$/.test(v[1])))[0];
      if (pick) return { t: 'type', tag: 'Bonus: run it in your head', q: 'When this has finished, what is the value of `' + pick[0] + '`?', code: s.code,
        answers: [pick[1], pick[1].replace(/^'|'$/g, '')], why: 'If that one was hard to follow, use Step on an example to watch each value change.' };
    }
    return null;
  }
  /* Being able to say what code does, in plain words, sits between tracing it and writing it. So reviews sometimes ask for exactly that. */
  async function explainBonus(C) {
    if (!SAMPLE || C.lang === 'html' || isRx(C.lang)) return null;
    const cands = [];
    C.lessons.forEach(l => { if (S.done[l.id]) l.steps.forEach(s => { if (s.t === 'learn' && s.code && s.out && !s.ins && (C.lang === 'sql' || s.code.split('\n').length > 2)) cands.push(s); }); });
    if (!cands.length) return null;
    const s = cands[Math.floor(Math.random() * cands.length)];
    return { t: 'explain', tag: 'Bonus: say it in your own words', q: C.lang === 'sql' ? 'In plain English, what does this query find out?' : 'In plain English, what does this code do overall?', code: s.code, out: s.out, ref: s.h + '. ' + s.md };
  }
  let starting = false;
  async function startSet(title, picks) {
    if (starting) return; starting = true;
    const C = cur(), steps = [], from = view;
    for (const x of picks) { let s = x.s; try { s = await upgrade(x, C.lang); } catch (e) { } steps.push(s); }
    try {
      if (title === 'Review') { const first = SAMPLE && Math.random() < 0.5 ? explainBonus : traceBonus, extra = (await first(C)) || (await (first === traceBonus ? explainBonus : traceBonus)(C)); if (extra) steps.push(extra); }
    } catch (e) { }
    starting = false;
    if (view !== from) return;                           // left while it was being put together (the first set has to wait for Python to load)
    begin('practice', { id: 'practice', title: title, course: C }, shuffle(steps), C.lang);
  }
  function startReview() {
    const C = cur(), t = dayNum(), pool = reviewPool(C);
    if (!pool.length) { toast('Finish a lesson first'); return; }
    pool.sort((a, b) => (a.due - b.due) || (a.str - b.str) || (a.r - b.r));
    const picked = [];
    let codeN = 0;
    pool.forEach(x => {
      if (picked.length >= 6) return;
      const isCode = x.s.t === 'code' || x.s.t === 'fix';
      if (isCode && codeN >= 2) return;
      if (x.due > t && picked.length >= 5) return;
      if (isCode) codeN++;
      picked.push(x);
    });
    startSet('Review', picked);
  }
  /* ── Rebuild: a finished Build comes back a week later as one task, from the editor it started with. No stages, one brief. ──
     The final stage's own checks judge it, so nothing new has to be written for any of the builds. */
  const REBUILD_GAP = 7;
  const stagesOf = l => l.steps.filter(s => s.t === 'code' || s.t === 'fix');
  const canRebuild = l => { if (!l.build || l.open || l.course.lang === 'xl') return false; const st = stagesOf(l); return st.length >= 2 && st.slice(1).every(s => s.carry); };
  const buildName = l => l.title.replace(/^(Build|Project):\s*/, '');
  function rebuilds(C) {
    const t = dayNum(), ready = [], wait = [];
    let done = 0;
    C.lessons.forEach(l => {
      const d = S.done[l.id]; if (!d || !canRebuild(l)) return;
      if (S.rb[l.id]) { done++; return; }
      const age = d.d ? t - d.d : 999;                    // finished before dates were kept: long enough ago
      (age >= REBUILD_GAP ? ready : wait).push({ l: l, age: age });
    });
    ready.sort((a, b) => b.age - a.age); wait.sort((a, b) => b.age - a.age);
    return { ready: ready, wait: wait, done: done };
  }
  function rebuildStep(l) {
    const st = stagesOf(l), first = st[0], last = st[st.length - 1];
    // a build that was written as a script, in the editor, is rebuilt as one; a build of commands is rebuilt in the terminal (see the note on terminal tasks in 18-step-code.js)
    return Object.assign({}, last, { carry: false, sid: null, tag: 'From a blank page', q: 'Rebuild ' + buildName(l) + ', in one go', asScript: st.some(x => x.asScript),
      md: 'You built this in ' + st.length + ' stages. This time there are none. Here’s everything it has to do.\n\n' + st.map((x, i) => (i + 1) + '. ' + x.q.replace(/^Stage \d+\.\s*/, '')).join('\n\n'),
      starter: first.starter || '', hint: 'Build it in the same order as before, and ' + (isTerm(l.course.lang) ? 'look at what each part does as you go.' : 'press Run after each part.') + (first.hint ? ' The first part: ' + first.hint : '') });
  }
  function startRebuild(l) { begin('rebuild', { id: 'rebuild', title: buildName(l), course: l.course, src: l }, [rebuildStep(l)], l.course.lang); }
  function startWeak() {
    const pool = reviewPool(cur()).filter(x => S.mem[x.s.sid] && x.str === 0).sort((a, b) => a.r - b.r).slice(0, 6);
    if (!pool.length) { toast('No weak spots right now'); return; }
    startSet('Weak spots', pool);
  }
  const PRE = { react: 'JavaScript', next: 'React', tsql: 'SQL', cf: 'JavaScript', sec: 'Linux', ai: 'Python', ts: 'JavaScript', el: 'Python' };   // courses that build on another
  const COURSE_SAYS = { tsql: 'T-SQL, variables and stored procedures', cf: 'Run your code close to every visitor', next: 'Turn React into a full website', git: 'Save, share and undo your work', excel: 'Formulas that do the sums for you', python: 'Programs, automation and data', js: 'Web pages that do things', sql: 'Ask questions of a database', web: 'How web pages are built and styled', react: 'Build interfaces from components' };
  /* There are too many courses for one flat list, so they are shown in groups wherever a course is chosen. */
  const GROUPS = [['Programming', ['python', 'js', 'ts', 'lua']], ['Web', ['web', 'react', 'next', 'cf']], ['Data', ['sql', 'tsql', 'excel']], ['AI', ['ai']], ['Systems and security', ['git', 'linux', 'ps', 'net', 'sec']], ['Hardware', ['pc', 'rs', 'it', 'cw', 'el']]];
  const grouped = () => { const seen = {}, out = GROUPS.map(g => [g[0], g[1].filter(id => BY[id]).map(id => (seen[id] = 1, BY[id]))]).filter(g => g[1].length), rest = COURSES.filter(c => !seen[c.id]); if (rest.length) out.push(['More', rest]); return out; };
  function firstThing() { const l = cur().lang; return l === 'pc' ? 'we’ll look inside a PC' : l === 'cw' ? 'we’ll switch on your first bits' : isTerm(l) ? 'we’ll type your first command' : l === 'xl' ? 'we’ll write your first formula' : 'we’ll write your first line of code'; }
  /* Every course, grouped. From the home screen it switches course. Practice and the Playground pass `pick`, to choose what they are showing
     without leaving, and the Playground passes its own heading and the course whose language is in the editor. */
  function courseSheet(o) {
    o = o || {};
    const now = o.sel || S.course;
    const sh = openSheet('<h3>' + (o.title || 'Courses') + '</h3><div class="sh-t"><p>' + (o.lead || 'Switch whenever you like. Your progress in each one is kept.') + '</p></div><div class="ideas">' +
      grouped().map(g => [g[0], g[1].filter(c => !o.langs || canon(c.lang) === c)]).filter(g => g[1].length).map(g => '<p class="nu grp"># ' + esc(g[0]) + '</p>' + g[1].map(c => { const n = doneCount(c); return '<button type="button" class="nrow crs' + (c.id === now ? ' on' : '') + '" data-pick="' + c.id + '"' + (c.id === now ? ' aria-current="true"' : '') + '>' + artTile(c) + '<b>' + esc(c.name) + '</b><small>' + esc(c.says || COURSE_SAYS[c.id] || '') + (n ? ' · ' + n + ' of ' + c.lessons.length + ' done' : ' · ' + c.lessons.length + ' lessons' + (PRE[c.id] ? ' · best after ' + PRE[c.id] : '')) + '</small>' + (n ? '<i class="nbar"><i style="width:' + Math.round(n / c.lessons.length * 100) + '%"></i></i>' : '') + '</button>'; }).join('')).join('') +
      '</div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
    sh.el.onclick = e => { const b = e.target.closest('[data-pick]'); if (!b) return; sh.close(); if (o.pick) { o.pick(BY[b.dataset.pick]); return; } if (b.dataset.pick !== S.course) { S.course = b.dataset.pick; save(true); } go('home'); };
  }
  function checkpointSheet(u) {
    const C = cur(), all = u.lessons.every(l => S.done[l.id]), lv = u.level === true;
    const name = lv ? 'Level ' + u.n + ' test' : 'Unit ' + (C.units.indexOf(u) + 1) + ' checkpoint', nq = lv ? 9 : 6, nc = lv ? 3 : 2;
    const sh = openSheet('<h3>' + name + '</h3><div class="sh-t"><p>' + (lv ? 'Twelve questions from across the whole ' + esc(u.name) + ' level, three of them coding tasks. Get at least nine right first time to pass.'
      : 'Eight questions from across “' + esc(u.title) + '”, two of them coding tasks. Get at least six right first time to pass.') + '</p>' +
      (all ? '' : '<p>Passing ticks off every lesson in this ' + (lv ? 'level' : 'unit') + ', so it’s the quick route if you know this already.</p>') + '</div>' +
      '<div class="acts"><button type="button" class="key k2" data-close>Not now</button><button type="button" class="key wide" data-start>Start ' + (lv ? 'the test' : 'checkpoint') + '</button></div>');
    $('[data-start]', sh.el).onclick = () => {
      sh.close();
      const quick = [], code = [];
      u.lessons.forEach(l => l.steps.forEach(s => { if (s.t === 'learn' || s.t === 'open' || s.t === 'do' || s.carry || s.long || (l.build && s.t === 'code')) return; (s.t === 'code' || s.t === 'fix' ? code : quick).push(s); }));
      begin('checkpoint', { id: 'cp', title: name, course: C, unit: u }, shuffle(quick).slice(0, nq).concat(shuffle(code).slice(0, nc)), C.lang);
    };
  }
  async function startChallenge() {
    if (!SAMPLE) return;
    const C = cur(), lang = C.lang, LN = K.LANG[lang].name, known = C.lessons.filter(l => S.done[l.id]);
    if (!known.length) { toast('Finish a lesson first'); return; }
    const sh = openSheet('<h3>Fresh challenge</h3><div class="sh-t"><p class="thinking">Writing you a new task</p></div><div class="acts"><button type="button" class="key k2 wide" data-close>Cancel</button></div>');
    const box = $('.sh-t', sh.el), ctl = new AbortController();
    sh.onClose = () => ctl.abort();
    const prompt = lang === 'sql' ? 'Write one small SQL exercise for an adult beginner learning SQL on their phone. ' + C.brief + '\n' +
      'They have covered only these lessons: ' + known.map(l => l.title).join(', ') + '.\nUse only features those lessons would have taught. ' +
      'The answer must be a single SELECT query that returns between 1 and 6 rows and at most 3 columns. Keep each line of the query under 34 characters.\n' +
      'Reply with only a JSON object with these string fields: "title" (2 to 4 words), "task" (one or two plain sentences in British English saying what to show, naming any column headings the result must use), ' +
      '"starter" (an empty string), "solution" (the query), "hint" (one sentence).'
      : 'Write one small coding exercise for an adult beginner who is learning ' + LN + ' on their phone.\n' +
      'They have covered only these lessons: ' + known.map(l => l.title).join(', ') + '.\nUse only features those lessons would have taught. ' +
      'The finished program must print between 1 and 6 short lines, must not ask for any input, and must not use randomness, dates or times, so its output is always the same. Keep every line of code under 34 characters. ' +
      'Choose an everyday or game-flavoured scenario, and make it more interesting than printing a fixed message.\n' +
      'Reply with only a JSON object with these string fields: "title" (2 to 4 words), "task" (one or two plain sentences in British English telling the learner what the program should do), ' +
      '"starter" (code the learner begins with, such as variables to use, or an empty string), "solution" (a complete working program that begins with the starter), "hint" (one sentence).';
    const fail = msg => { box.innerHTML = '<p>' + msg + '</p>'; $('[data-close]', sh.el).firstChild.textContent = 'Close'; };
    const dud = 'That one didn’t come out right. Close this and try another.';
    try {
      const ch = await SAMPLE.json(prompt, { modelTier: 'quick', cache: false, signal: ctl.signal });
      const ok = ch && ['title', 'task', 'solution'].every(k => typeof ch[k] === 'string' && ch[k].trim());
      if (!ok) { fail(dud); return; }
      const starter = typeof ch.starter === 'string' && ch.starter.trim() ? ch.starter.replace(/\s+$/, '') + '\n' : '';
      const r = await runCode(lang, ch.solution, { limit: 2500 });
      const want = K.norm(r.out);
      const r0 = starter ? await runCode(lang, starter, { limit: 2500 }) : { out: '' };
      if (ctl.signal.aborted) return;
      if (r.err || !want || want.split('\n').length > 10 || K.norm(r0.out) === want) { fail(dud); return; }
      sh.onClose = null; sh.close();
      begin('challenge', { id: 'challenge', title: ch.title.trim().slice(0, 40), course: C },
        [{ t: 'code', q: ch.task.trim(), starter: starter, expect: want, hint: typeof ch.hint === 'string' ? ch.hint : '', sol: ch.solution }], lang);
    } catch (e) {
      const code = e && e.code;
      if (code === 'cancelled') return;
      if (GONE.indexOf(code) >= 0) { SAMPLE = null; fail('Challenges need permission to ask Claude, and that isn’t switched on for this app.'); }
      else if (code === 'rate_limited') fail('Claude is busy at the moment. Try again in a minute.');
      else fail(dud);
    }
  }
