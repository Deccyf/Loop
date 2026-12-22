  /* ───────── start ───────── */
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.ctrlKey || e.metaKey) return;
    const t = e.target.tagName;
    if (t === 'TEXTAREA' || t === 'INPUT' || t === 'BUTTON' || t === 'A' || t === 'SUMMARY' || !$('#sheet').hidden) return;
    const b = $('#foot .key.wide'); if (b && !b.disabled) { e.preventDefault(); b.click(); }
  });
  let lastDay = dkey(), obSheet = null;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && dkey() !== lastDay) { lastDay = dkey(); settle(); if (/^(dash|home|practice|stats)$/.test(view)) go(view); }
    if (!document.hidden && ACCT && Date.now() - pullAt > PULL_AGAIN) pullCloud();      // back after a while: another device may have moved things on
    if (!document.hidden) helloMaybe(true);              // back after a few hours: Blink says hello again
  });
  /* First run: a small commitment up front. Choosing a goal yourself is what makes it stick. */
  function onboard() {
    const pick = { goal: 20, exp: 0, course: COURSES[0].id };
    const seg = (name, list) => '<div class="seg" data-pick="' + name + '">' + list.map(g => '<button type="button" class="key k2" data-v="' + g[0] + '" aria-pressed="' + (g[0] === pick[name]) + '">' + g[1] + '<small>' + g[2] + '</small></button>').join('') + '</div>';
    const rows = (name, list) => '<div class="ob-list" data-pick="' + name + '">' + list.map(g => '<button type="button" class="key k2" data-v="' + g[0] + '" aria-pressed="' + (g[0] === pick[name]) + '"><b>' + g[1] + '</b><small>' + g[2] + '</small></button>').join('') + '</div>';
    const steps = [
      () => '<div class="stk-top">' + blink('happy') + '<div><h3>Welcome to Loop</h3><p>I’m Blink. A few minutes a day is all this takes.</p></div></div>' +
        '<div class="ob-q"><b>What would you like to learn first?</b><small>You can switch course whenever you like.</small></div>' +
        '<div class="ob-list long" data-pick="course">' + grouped().map(g => '<p class="nu grp"># ' + esc(g[0]) + '</p>' + g[1].map(c => '<button type="button" class="key k2 crs" data-v="' + c.id + '" aria-pressed="' + (c.id === pick.course) + '">' + artTile(c) + '<b>' + esc(c.name) + '</b><small>' + esc((c.says || COURSE_SAYS[c.id] || '') + (PRE[c.id] ? '. Best after ' + PRE[c.id] : '')) + '</small></button>').join('')).join('') + '</div>',
      () => '<div class="ob-q"><b>How much each day?</b><small>Little and often beats cramming. You can change this later in settings.</small></div>' +
        seg('goal', [[10, 'Easy', '1 lesson'], [20, 'Regular', '2 lessons'], [40, 'Keen', '4 lessons']]),
      () => '<div class="ob-q"><b>Have you done this before?</b><small>This only decides where you start. You can skip ahead later with the checkpoint at the end of each unit.</small></div>' +
        rows('exp', [[0, 'Never', 'Start from the very beginning'], [1, 'A little', 'Start at the beginning, and skip the units you already know'], [2, 'Yes, quite a bit', 'Take a short test to skip the whole first level']])
    ];
    let at = 0;
    const html = () => '<div class="ob-body">' + steps[at]() + '</div><div class="ob-foot"><div class="ob-dots" role="img" aria-label="Step ' + (at + 1) + ' of 3">' + steps.map((_, i) => '<i' + (i === at ? ' class="on"' : '') + '></i>').join('') + '</div>' +
      '<div class="acts">' + (at ? '<button type="button" class="key k2" data-back>Back</button>' : '') +
      (at < 2 ? '<button type="button" class="key wide" data-next>Next</button>' : '<button type="button" class="key wide" data-begin>Start learning</button>') + '</div>' +
      (at < 2 ? '<button type="button" class="ob-skip" data-begin>Skip and use the usual settings</button>' : '') + '</div>';
    const sh = obSheet = openSheet(html());
    sh.el.classList.add('ob');
    const done = () => {
      obSheet = null; S.goal = pick.goal; S.exp = pick.exp; if (BY[pick.course]) S.course = pick.course; S.ob = 1;
      if (S.exp === 1) note = { t: 'skip' };
      save(true); go('home');
      if (S.exp === 2) { const lv = cur().levels[0]; if (lv && !levelDone(lv)) setTimeout(() => { if (view === 'home' && !sheetNow) checkpointSheet(lv); }, 60); }   // straight to the test that skips Level 1
    };
    sh.onClose = done;
    sh.el.onclick = e => {
      const b = e.target.closest('[data-v]');
      if (b) { const g = b.parentNode; pick[g.dataset.pick] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v; $$('[data-v]', g).forEach(x => x.setAttribute('aria-pressed', x === b)); }
      else if (e.target.closest('[data-next]')) { at++; sh.el.innerHTML = html(); }
      else if (e.target.closest('[data-back]')) { at--; sh.el.innerHTML = html(); }
      else if (e.target.closest('[data-begin]')) sh.close();
    };
  }
  loadLocal();
  applyTheme();
  /* What missed days have done to the streak. Inside Claude another device may have practised on them, so the account's copy is read first
     (for a few seconds at most): a freeze isn't spent, or a streak called lost, on a day that was practised after all. */
  if (!window.claude) settle();
  go(totalXp() > 0 ? 'dash' : 'home');   // returning learners land on the dashboard; a first visit goes straight to lesson one
  document.addEventListener('pointerdown', () => { if (!touched) { touched = true; pushCloud(); } }, true);
  if (PWA) {
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (view === 'stats') { const y = main.scrollTop; go('stats'); main.scrollTop = y; } });
    window.addEventListener('appinstalled', () => { installEvt = null; toast('Loop is on your home screen'); if (view === 'stats' || view === 'dash') go(view); });
    if ('serviceWorker' in navigator) {
      const reg = () => navigator.serviceWorker.register('sw.js').then(r => {
        r.addEventListener('updatefound', () => { const w = r.installing; if (!w) return; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('A new version of Loop is ready. Close it and open it again to update.'); }); });
      }).catch(() => { });
      if (document.readyState === 'complete') reg(); else window.addEventListener('load', reg);
    }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { }
    // Back closes whatever is on top, then steps back towards the first screen. From there, a second press leaves the app.
    try {
      let guarded = false;
      const guard = () => { if (guarded) return; try { history.pushState({ loop: 1 }, ''); guarded = true; } catch (e) { } };
      guard();
      document.addEventListener('pointerdown', guard, true);
      window.addEventListener('popstate', () => {
        guarded = false;
        const landing = totalXp() > 0 ? 'dash' : 'home';
        if (sheetNow) { sheetNow.close(); guard(); }
        else if (view === 'lesson' || view === 'speed') { const x = $('.ltop .x', topEl); if (x) x.click(); guard(); }
        else if (view === 'result') { const k = $$('#foot .key.wide').pop(); if (k) k.click(); guard(); }
        else if (view !== landing) { go(view === 'stats' || view === 'can' ? 'dash' : landing); guard(); }
        else toast('Press Back again to leave Loop');
      });
    } catch (e) { }
  }
  if (!S.ob) { if (Object.keys(S.done).length || Object.keys(S.days).length) { S.ob = 1; saveLocal(); } else onboard(); }
  const readIn = pullCloud();
  if (window.claude) Promise.race([readIn, waitFor(5000)]).then(() => { settle(); if (note && /^(dash|home)$/.test(view)) { go(view); helloAgain(); } });
  helloMaybe();
  splashOut();
  /* The splash (index.src.html): Blink beside the name while Loop starts. It stays a little over a second from the first byte, so it is seen
     rather than flashed, then fades. Browsers driven by the test scripts skip the wait, unless the address asks for it (?splash). */
  function splashOut() {
    const sp = document.getElementById('splash'); if (!sp || sp.dataset.out) return; sp.dataset.out = '1';
    if (navigator.webdriver && !/[?&]splash\b/.test(location.search)) { sp.remove(); return; }
    setTimeout(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 320); }, Math.max(0, 1200 - performance.now()));
  }
  (async () => {
    try {
      if (window.claude && window.claude.use) { const s = await window.claude.use('sample'); if (s) { SAMPLE = s; if (view === 'practice') go('practice'); } }
    } catch (e) { }
  })();
  (async () => {                                         // Claude's way of handing over a file, where there is one: the backup in settings appears with it
    try {
      if (window.claude && window.claude.use) { const d = await window.claude.use('downloads'); if (d && d.save) { DL = d; if (view === 'stats') { const y = main.scrollTop; go('stats'); main.scrollTop = y; } } }
    } catch (e) { }
  })();
  window.__loop = { moved: () => moved, term: () => termNow && termNow.box.isConnected ? termNow : null, hello: () => helloScreen(), merge: R => { mergeState(R); return S; }, saveNow: () => save(true), pull: pullCloud, tidy: tidy, weekly: weekly, look: applyLook, finishNow: () => { if (L) { L.queue = []; finish(); } }, pwa: () => ({ on: PWA, standalone: standalone(), canPrompt: !!installEvt }), state: () => S, go: go, run: runCode, tier: () => engineTier, L: () => L, view: () => view, start: id => startLesson(ALL.find(l => l.id === id)), lessons: () => ALL.map(l => l.id), checkHtml: checkHtml, checkJsx: checkJsx, mountJsx: mountJsx, checkNext: checkNext, mountNext: mountNext, Editor: Editor, rebuild: { can: canRebuild, start: startRebuild, list: rebuilds, step: rebuildStep }, openTest: (id, code) => { const l = ALL.find(x => x.id === id), lang = l.course.lang, st = l.steps.find(x => x.t === 'open'); return (isRx(lang) ? Promise.resolve({}) : runCode(lang, code, lang === 'cf' ? cfOf(st, st.reqs) : st.setup ? { setup: st.setup } : {})).then(r => openTest(lang, st, code, r)); }, all: () => ALL,
    settle: () => { note = null; settle(); return note; }, streak: streak, review: startReview, weak: startWeak, quests: quests,
    puzzle: () => todaysPuzzle(cur()), bonus: () => traceBonus(cur()), speed: () => SP, speedPool: () => speedPool(cur()).length };
