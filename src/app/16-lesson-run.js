  function viewLesson() {
    topEl.innerHTML = '<div class="ltop"><button type="button" class="x" aria-label="Leave">' + ICON.x + '</button><button type="button" class="x lb-open" aria-label="Look back at earlier cards" hidden>' + ICON.back + '</button><div class="prog" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="' + L.total + '" aria-valuenow="0"><i style="width:3%"></i></div><span class="combo" hidden></span></div>';
    $('.x', topEl).onclick = () => {
      const sh = openSheet('<h3>Leave now?</h3><div class="sh-t"><p>You’ll lose your place and start from the beginning next time.</p></div>' +
        '<div class="acts"><button type="button" class="key k2" data-leave>Leave</button><button type="button" class="key wide" data-close>Keep going</button></div>');
      $('[data-leave]', sh.el).onclick = () => { const back = L.kind === 'lesson' ? 'home' : 'practice'; sh.close(); L = null; go(back); };
    };
    $('.lb-open', topEl).onclick = lookBackHere;
    renderStep();
  }
  /* The back button: the lesson's teaching cards that have been reached so far, to read again without losing your place. */
  function seenCards(cur) {
    if (!L || L.kind !== 'lesson' || !L.lesson) return [];
    const own = L.lesson.steps;
    return Object.keys(L.seen || {}).map(Number).filter(i => i !== cur && L.steps[i] && L.steps[i].t === 'learn')
      .map(i => own.indexOf(L.steps[i])).filter(i => i >= 0).sort((a, b) => a - b);
  }
  function lookBackHere() {
    const idx = L.queue[0], list = seenCards(idx); if (!list.length) return;
    const here = L.lesson.steps.indexOf(L.steps[idx]), before = list.filter(i => here < 0 || i < here);
    lookBack({ l: L.lesson, i: before.length ? before[before.length - 1] : list[list.length - 1] }, L.lang, { only: list, close: 'Back to the lesson' });
  }
  function setProg() {
    const p = $('.prog', topEl); if (!p) return;
    p.setAttribute('aria-valuenow', L.done); p.firstChild.style.width = Math.max(3, L.done / L.total * 100) + '%';
  }
  function renderStep() {
    const idx = L.queue[0], s = L.steps[idx];
    foot.className = ''; foot.innerHTML = ''; main.scrollTop = 0; setProg();
    (L.seen || (L.seen = {}))[idx] = 1;
    const lb = $('.lb-open', topEl); if (lb) lb.hidden = !seenCards(idx).length;
    main.innerHTML = '<h1 class="sr">' + esc(L.lesson.title) + ', step ' + (L.done + 1) + ' of ' + L.total + '</h1><article class="step" data-lang="' + L.lang + '"></article>'; fit();
    const stepEl = main.lastChild;
    ({ learn: stepLearn, choice: stepChoice, blank: stepBlank, order: stepOrder, code: stepCode, fix: stepCode, type: stepType, spot: stepSpot, explain: stepExplain, open: stepOpen, do: stepDo })[s.t](s, stepEl, idx);
    app.dataset.two = stepEl.classList.contains('two') ? '1' : '0';
    // a spreadsheet question shows the sheet it's asking about
    if (L.lang === 'xl' && s.sheet && !/^(learn|code|fix)$/.test(s.t)) { const qEl = $('.q', stepEl); if (qEl) qEl.insertAdjacentHTML('afterend', '<div class="xl-host ask">' + xlGrid(K.xl.evaluate(K.xl.build(s.sheet, null, s.names))) + '</div>'); }
    if (s.tag) stepEl.insertAdjacentHTML('afterbegin', '<p class="tag">' + esc(s.tag) + '</p>');
    reach();
  }
  function pass() { L.queue.shift(); L.done++; setProg(); if (L.queue.length) renderStep(); else finish(); }
  function again() { L.queue.push(L.queue.shift()); renderStep(); }
  function footBtn(label, fn, disabled) {
    foot.className = ''; foot.innerHTML = '<button type="button" class="key wide"' + (disabled ? ' disabled' : '') + '><span>' + label + '</span></button>';
    const b = foot.firstChild; b.onclick = fn; return b;
  }
  /* A keyboard user must be able to scroll the page even when nothing on it can take focus, as when every answer has just been marked. */
  function reach() {
    scrollers(main);
    const stuck = main.scrollHeight > main.clientHeight + 1 && !main.querySelector('button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex="0"]');
    main.tabIndex = stuck ? 0 : -1;
  }
  function footFb(ok, title, html, buttons) {
    foot.className = 'fb ' + (ok ? 'ok' : 'bad');
    foot.innerHTML = '<div class="fb-h">' + (ok ? ICON.check : ICON.x) + esc(title) + fbBlink(ok) + '</div>' + (html ? '<div class="fb-t">' + html + '</div>' : '') + '<div class="fb-acts"></div>';
    const acts = $('.fb-acts', foot);
    buttons.forEach(b => {
      const e = document.createElement('button'); e.type = 'button'; e.className = 'key ' + (b.cls || ''); e.innerHTML = '<span>' + b.label + '</span>';
      if (b.tutor) e.setAttribute('data-tutor', ''); e.onclick = b.fn; acts.appendChild(e);
    });
    // The panel has just taken space from the page: keep the marked answer in view rather than hidden behind it.
    const seen = $('.opt.right, .cl.right, .opt.wrong, .cl.wrong', main);
    if (seen && seen.scrollIntoView) seen.scrollIntoView({ block: 'nearest' });
    const right = $('.opt.right, .cl.right', main);
    if (right && right.scrollIntoView) right.scrollIntoView({ block: 'nearest' });
    reach();
  }
  const PRAISE = ['Correct', 'Nice one', 'Spot on', 'That’s it', 'Good work'];
  function score(s, idx, ok) { if (!L.rated[idx]) { L.rated[idx] = 1; rate(s, ok); } if (!ok) L.miss[idx] = 1; }
  function showCombo() {
    const c = $('.combo', topEl); if (!c) return;
    c.hidden = L.combo < 2; c.textContent = '×' + L.combo;
    c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
  }
  function good(s, idx, extra) {
    const first = !L.miss[idx];
    score(s, idx, true);
    if (first) { L.combo++; L.best = Math.max(L.best, L.combo); bump('combo', L.combo, true); }
    SND.ok(); showCombo();
    const title = first && (L.combo === 3 || L.combo === 5 || L.combo === 10) ? L.combo + ' in a row' : (first ? PRAISE : RECOVER)[Math.floor(Math.random() * (first ? PRAISE : RECOVER).length)];
    footFb(true, title, s.why ? '<p>' + inline(s.why) + '</p>' : '', (extra || []).concat([{ label: 'Continue', cls: 'ok wide', fn: pass }]));
  }
  function wrong(s, idx, answerHtml, tutorFn) {
    SND.bad(); score(s, idx, false); L.combo = 0; showCombo();
    footFb(false, 'Not quite', (answerHtml || '') + (s.why ? '<p>' + inline(s.why) + '</p>' : ''),
      tutorBtn(tutorFn).concat([{ label: 'Got it', cls: 'bad wide', fn: again }]));
  }
  /* Find the bug: tap the line that is wrong. */
  function stepSpot(s, el, idx) {
    const lang = L.lang;
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2><div class="code lines pick" role="radiogroup">' + hl(s.code, lang).split('\n').map((l, i) =>
      '<button type="button" class="cl" role="radio" aria-checked="false" data-l="' + (i + 1) + '"><span class="n">' + (i + 1) + '</span>' + (l || ' ') + '</button>').join('') + '</div>';
    const lines = $$('.cl', el);
    let sel = 0;
    const btn = footBtn('Check', () => {
      lines.forEach(x => { const n = +x.dataset.l; x.disabled = true; x.classList.remove('on'); if (n === s.a) x.classList.add('right'); else if (n === sel) x.classList.add('wrong'); });
      if (sel === s.a) good(s, idx);
      else wrong(s, idx, '', () => askTutor(lang, 'Find-the-bug question: ' + s.q + '\nCode:\n```\n' + s.code + '\n```\nThey picked line ' + sel + '. The bug is on line ' + s.a + '.\nExplain why.'));
    }, true);
    lines.forEach(b => { b.onclick = () => { sel = +b.dataset.l; lines.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); btn.disabled = false; }; });
  }
  /* Explain in plain English, marked for meaning by the tutor. If the tutor can't be reached, the question is simply skipped. */
  function stepExplain(s, el, idx) {
    const lang = L.lang;
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2>' + codeBox(s.code, lang) +
      '<textarea class="tin say" rows="3" placeholder="One or two sentences is plenty" aria-label="Your explanation"></textarea>';
    const ta = $('.say', el);
    const btn = footBtn('Check', async () => {
      const answer = ta.value.trim().slice(0, 400);
      ta.disabled = true; footBtn('Reading your answer…', () => { }, true);
      let v = null;
      try {
        v = await SAMPLE.json('You are marking a beginner’s answer in a learn-to-code app. They were shown this ' + K.LANG[lang].name + ' code and asked to say, in plain English, what it does overall.\n' +
          'Code:\n```\n' + s.code + '\n```\nWhat it produces:\n' + s.out + '\nWhat the lesson said about it: ' + s.ref + '\nTheir answer: "' + answer + '"\n' +
          'Mark it generously, on meaning and not on wording or spelling. "yes" if it captures what the code achieves overall. "partly" if it is on the right lines but misses something that matters, or only narrates line by line. "no" if it is wrong or says nothing. ' +
          'Reply with only a JSON object with three string fields: "verdict" (yes, partly or no), "note" (one short, kind sentence to the learner in British English about what was right or missing), "model" (one plain sentence saying what the code does overall).',
          { modelTier: 'quick', cache: false });
      } catch (e) { if (e && GONE.indexOf(e.code) >= 0) SAMPLE = null; }
      if (!L || !el.isConnected) return;
      if (!v || !/^(yes|partly|no)$/.test(String(v.verdict))) { toast('The tutor couldn’t mark that one, so it’s been skipped'); pass(); return; }
      const body = '<p>' + esc(String(v.note || '')) + '</p><p><b>One way to put it:</b> ' + esc(String(v.model || '')) + '</p>';
      if (v.verdict === 'no') { SND.bad(); L.miss[idx] = 1; L.combo = 0; showCombo(); footFb(false, 'Not quite', body, [{ label: 'Continue', cls: 'bad wide', fn: pass }]); }
      else { SND.ok(); footFb(true, v.verdict === 'yes' ? 'Well put' : 'On the right lines', body, [{ label: 'Continue', cls: 'ok wide', fn: pass }]); }
    }, true);
    ta.oninput = () => { btn.disabled = ta.value.trim().length < 8; };
  }
  /* A typed answer: recall rather than recognition. */
  function stepType(s, el, idx) {
    const lang = L.lang;
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2>' + (s.gap || s.code ? '<pre class="code">' + (s.gap ? s.gap.split('___').map(p => hl(p, lang)).join('<span class="gap ask">?</span>') : hl(s.code, lang)) + '</pre>' : '') +
      '<input class="tin" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Type your answer" aria-label="Your answer">';
    const inp = $('.tin', el), clean = v => K.cleanTyped(String(v)).trim().replace(/'/g, '"').replace(/\s+/g, ' ');
    const btn = footBtn('Check', () => {
      inp.disabled = true;
      const ok = s.answers.some(a => clean(a) === clean(inp.value));
      inp.classList.add(ok ? 'right' : 'wrong');
      if (ok) good(s, idx);
      else wrong(s, idx, '<p>The answer is <code class="ic">' + esc(s.answers[0]) + '</code></p>', () => askTutor(lang, 'Question: ' + s.q + '\nCode:\n```\n' + (s.gap || s.code || '') + '\n```\nThey typed: ' + inp.value + '\nCorrect answer: ' + s.answers[0] + '\nExplain why.'));
    }, true);
    inp.oninput = () => { btn.disabled = !inp.value.trim(); };
    inp.onkeydown = e => { if (e.key === 'Enter' && !btn.disabled) { e.preventDefault(); btn.click(); } };
  }
