  /* ───────── chrome ───────── */
  let view = 'home';
  const openUnits = {};
  const LEVEL_NAMES = ['Beginner', 'Improver', 'Intermediate', 'Advanced', 'Expert'];
  COURSES.forEach(c => {
    c.levels = [];
    c.units.forEach((u, i) => {
      const k = Math.floor(i / 4);
      const v = c.levels[k] || (c.levels[k] = { level: true, id: 'lv:' + c.id + ':' + k, n: k + 1, name: LEVEL_NAMES[k] || 'Level ' + (k + 1), units: [], lessons: [], course: c });
      v.units.push(u); u.lessons.forEach(l => v.lessons.push(l)); u.level = v; v.title = 'Level ' + v.n + ', ' + v.name;
    });
  });
  const levelDone = v => v.lessons.every(l => S.done[l.id]);
  const curLevel = c => c.levels.find(v => !levelDone(v)) || c.levels[c.levels.length - 1];
  const VIEWS = { dash: viewDash, home: viewHome, lesson: viewLesson, result: viewResult, practice: viewPractice, play: viewPlay, stats: viewStats, speed: viewSpeed, can: viewCan };
  /* With the keyboard up there is only half a screen left. Typing mode hides the header and the tab bar, slims the footer,
     and docks the editor's symbol keys just above the keyboard, so the code being typed is always in view. */
  const vv = window.visualViewport, dock = document.createElement('div');
  dock.id = 'dock'; foot.parentNode.insertBefore(dock, foot);
  let dockHome = null, wasTyping = false;
  function fit() {
    const full = window.innerHeight, h = vv ? vv.height : full, a = document.activeElement;
    const field = a && main.contains(a) && /^(TEXTAREA|INPUT)$/.test(a.tagName) ? a : null;
    const on = !!field && (full - h > 100 || h < 520);
    document.documentElement.style.setProperty('--vh', Math.round(h) + 'px');
    app.classList.toggle('typing', on);
    app.style.transform = on && vv && vv.offsetTop ? 'translateY(' + Math.round(vv.offsetTop / ZOOM) + 'px)' : '';
    const ed = on && (field.classList.contains('ed-ta') || field.classList.contains('term-ta')) ? field.closest('.ed, .term') : null;      // the editor, or the terminal
    const mine = ed && (ed.querySelector('.keys') || (dockHome === ed ? dock.firstChild : null));
    if (dock.firstChild && dock.firstChild !== mine) {             // put the keys back where they came from
      if (dockHome && document.contains(dockHome)) dockHome.appendChild(dock.firstChild); else dock.innerHTML = '';
      dockHome = null;
    }
    if (mine && mine.parentNode !== dock) { dockHome = ed; dock.appendChild(mine); }
    $$('.term', main).forEach(t => { if (t.room) t.room(on && t.contains(field)); });      // a terminal fits its scrollback to the room that is left
    if (on && !wasTyping) {
      const box = field.closest('.ed-host') || field;
      requestAnimationFrame(() => { main.scrollTop += box.getBoundingClientRect().top - main.getBoundingClientRect().top - 10; });
    }
    wasTyping = on;
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  window.addEventListener('resize', fit);
  window.addEventListener('resize', () => { applyLook(); if (view === 'home') fitTabs(); $$('.keys').forEach(keysEdge); });
  document.addEventListener('focusin', fit);
  document.addEventListener('focusout', () => setTimeout(fit, 80));
  function go(v, arg) {
    if (SP && v !== 'speed') { clearInterval(SP.timer); SP = null; }                 // a speed round that's left by any route stops its clock
    const moved = v !== view;                // a new screen eases in (see #main.enter in the styles); the same one drawn again doesn't
    view = v; app.dataset.view = v; if (v !== 'lesson') app.dataset.two = '0'; app.dataset.calm = S.calm ? '1' : '0'; main.scrollTop = 0; foot.className = ''; foot.innerHTML = '';
    main.classList.toggle('enter', moved); nav.classList.toggle('moved', moved);
    VIEWS[v](arg); fit(); reach();
    const C0 = cur(), pz0 = todaysPuzzle(C0), due = dueCount(C0), dot = due ? due + ' due' : pz0 && !puzzleSolved(C0, pz0) ? 'Today’s puzzle is waiting' : '';
    nav.innerHTML = [['dash', 'Home', ICON.home], ['home', 'Learn', ICON.learn], ['practice', 'Practice', ICON.review], ['play', 'Playground', ICON.code]].map(n =>
      '<button type="button" data-go="' + n[0] + '"' + (n[0] === v || (n[0] === 'dash' && (v === 'stats' || v === 'can')) ? ' aria-current="page"' : '') + '>' + n[2] + n[1] +
      (n[0] === 'practice' && dot ? '<i class="dot" role="img" aria-label="' + dot + '"></i>' : '') + '</button>').join('');
  }
  nav.onclick = e => { const b = e.target.closest('[data-go]'); if (b && b.dataset.go !== view) go(b.dataset.go); };
  function renderTop() {
    const st = streak(), lit = !!S.days[dkey()], find = '<button type="button" class="chip find" data-chip="find" aria-label="Search lessons and teaching cards">' + ICON.find + '</button>';
    if (S.calm) { topEl.innerHTML = '<div class="bar-top"><div class="brand" role="img" aria-label="Loop">loop<i></i></div><div class="chips">' + find + '</div></div>'; $('.chips', topEl).onclick = e => { if (e.target.closest('[data-chip]')) searchSheet(); }; return; }
    topEl.innerHTML = '<div class="bar-top"><div class="brand" role="img" aria-label="Loop">loop<i></i></div><div class="chips">' +
      '<button type="button" class="chip' + (lit ? ' lit' : '') + '" data-chip="streak" aria-label="' + st + '-day streak. Open streak details">' + ICON.flame + st + '</button>' +
      '<button type="button" class="chip' + (totalXp() ? ' lit' : '') + '" data-chip="xp" aria-label="' + totalXp() + ' XP in total. Open the dashboard">' + ICON.bolt + totalXp() + '</button>' + find + '</div></div>';
    $('.chips', topEl).onclick = e => {
      const b = e.target.closest('[data-chip]'); if (!b) return;
      if (b.dataset.chip === 'find') searchSheet(); else if (b.dataset.chip === 'streak') streakSheet(); else if (view !== 'dash') go('dash');
    };
  }
  function streakSheet() {
    const st = streak(), lit = !!S.days[dkey()], goal = S.sg || 0, togo = goal - st;
    const sh = openSheet('<div class="stk-top">' + blink(lit ? 'happy' : st ? '' : 'sad') + '<div><h3>' + st + '-day streak</h3><p>' + (lit ? 'Safe for today.' : st ? 'Practise today to keep it going.' : 'One lesson starts a new streak.') + '</p></div></div>' +
      '<div class="week">' + weekHtml() + '</div>' +
      '<div class="stk-row"><p><b>Streak goal</b><small>' + (goal ? (togo <= 0 ? 'Reached. Pick the next one.' : togo + ' more ' + (togo === 1 ? 'day' : 'days') + ' to reach ' + goal + '.') : 'Picking a target gives you something to aim at.') + '</small></p></div>' +
      '<div class="seg">' + nextTiers(st).map(t => '<button type="button" class="key k2" data-sg="' + t + '" aria-pressed="' + (goal === t) + '">' + t + '<small>days</small></button>').join('') + '</div>' +
      '<div class="stk-row"><p><b>Streak freezes</b><small>Miss a day and one is used for you. Every 5 days of streak earns another, and you can hold 2.</small></p><span class="frz" role="img" aria-label="' + S.frz + ' of 2 held">' + [0, 1].map(i => '<i class="' + (i < S.frz ? 'on' : '') + '"></i>').join('') + '</span></div>' +
      '<p class="stk-best">Best streak so far: ' + plural(bestStreak(), 'day') + '.</p>' +
      '<div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
    sh.el.onclick = e => {
      const b = e.target.closest('[data-sg]'); if (!b) return;
      S.sg = +b.dataset.sg; save(true); sh.close(); streakSheet(); toast('Streak goal set: ' + S.sg + ' days');
    };
  }
  function weekHtml() {
    const now = new Date(), dow = (now.getDay() + 6) % 7, mon = addDays(now, -dow);
    const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    let h = '';
    for (let i = 0; i < 7; i++) {
      const k = dkey(addDays(mon, i)), on = !!S.days[k], fz = !on && !!S.fz[k];
      h += '<div class="day' + (on ? ' on' : fz ? ' fz' : '') + (i === dow ? ' now' : '') + '" role="img" aria-label="' + names[i] + (on ? ', practised' : fz ? ', covered by a streak freeze' : '') + (i === dow ? ', today' : '') + '">' + names[i][0] + '</div>';
    }
    return h;
  }
  /* The row of courses on Practice and of languages in the Playground. It shows the ones in use, wrapped so that none is hidden, and a More
     button that opens the Courses sheet, where every one is listed. (It used to be one long row that scrolled sideways, which looked cut off and couldn't be scrolled with a mouse.) */
  const canon = lang => COURSES.find(c => c.lang === lang);          // two courses can share a language (AI from scratch is written in Python): the Playground has one editor for each language
  const segVal = (c, attr) => (attr === 'data-pl' ? c.lang : c.id);
  const segKey = (c, sel, attr, extra) => '<button type="button" class="key sm k2" ' + attr + '="' + segVal(c, attr) + '" aria-pressed="' + (sel === segVal(c, attr)) + '">' + esc(c.name === 'HTML & CSS' ? 'HTML' : c.name) + (extra || '') + '</button>';
  const langSeg = (sel, attr) => {
    const play = attr === 'data-pl', all = play ? COURSES.filter(c => canon(c.lang) === c) : COURSES, live = c => c.id === S.course || doneCount(c) > 0;
    const used = all.filter(c => segVal(c, attr) === sel || (play ? COURSES.some(x => x.lang === c.lang && live(x)) : live(c))), rest = all.length - used.length;
    return '<div class="seg2 wrap" role="group" aria-label="' + (attr === 'data-pl' ? 'Language' : 'Course') + '">' + used.map(c => segKey(c, sel, attr)).join('') +
      (rest > 0 ? '<button type="button" class="key sm k2 more" data-more aria-haspopup="dialog">More<span class="sr"> ' + (attr === 'data-pl' ? 'languages' : 'courses') + '</span></button>' : '') + '</div>';
  };

