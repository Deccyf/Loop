  /* ───────── home ───────── */
  /* The row of open courses shows whole tabs only. Tabs that don't fit wrap onto a second row, which is hidden, and "+ courses" lists every course.
     The course in hand always has a place on the first row. (The row used to scroll sideways, which left tabs half hidden, and on a wide screen
     it scrolled the current course out of sight.) */
  function fitTabs() {
    const box = $('.tabbar .tabs', main); if (!box || !box.firstChild) return;
    const on = $('.tab.on', box);
    $$('.tab', box).forEach(t => { t.removeAttribute('aria-hidden'); t.tabIndex = 0; });
    if (on && on.offsetTop > box.firstChild.offsetTop) box.insertBefore(on, box.firstChild);
    const top = box.firstChild.offsetTop;
    box.style.height = Math.max.apply(null, $$('.tab', box).filter(t => t.offsetTop <= top).map(t => t.offsetHeight)) + 'px';
    $$('.tab', box).forEach(t => { if (t.offsetTop > top) { t.setAttribute('aria-hidden', 'true'); t.tabIndex = -1; } });
  }
  function viewHome() {
    renderTop();
    const C = cur(), nx = nextLesson(C), tx = todayXp(), doneN = doneCount(C), q = quests(), msg = homeMsg(C, nx), warm = daysAway() >= 3 && dueCount(C) > 0;
    const cmt = K.LANG[C.lang].cmt;
    let n = 1, rows = '<li class="row cmt"><span class="ln">1</span><span class="txt">' + esc(cmt(doneN + ' of ' + C.lessons.length + ' lessons done')) + '</span></li>';
    C.levels.forEach(v => {
      const vDone = levelDone(v), vCur = v === curLevel(C), vFold = !vCur && !openUnits[v.id], vcp = S.cp[v.id];
      rows += '<li class="row sp"><span class="ln">' + (++n) + '</span></li>';
      const vh = '<b>Level ' + v.n + '</b> ' + esc(v.name) + '<i>' + v.lessons.filter(l => S.done[l.id]).length + '/' + v.lessons.length + '</i>';
      rows += '<li class="row lvl' + (vDone ? ' done' : '') + (vCur ? ' cur' : '') + '"><span class="ln">' + (++n) + '</span>' + (!vCur ? '<button type="button" class="txt fold" data-fold="' + v.id + '" aria-expanded="' + !vFold + '">' + vh + '<em>' + (!vFold ? 'hide' : vDone ? 'done' : 'show') + '</em></button>' : '<span class="txt">' + vh + '</span>') + '</li>';
      if (vFold) return;
      v.units.forEach(u => {
        const ui = C.units.indexOf(u);
        rows += '<li class="row sp"><span class="ln">' + (++n) + '</span></li>';
        const all = u.lessons.every(l => S.done[l.id]), cp = S.cp[u.id], fold = all && !openUnits[u.id], head = esc(cmt('Unit ' + (ui + 1) + ': ' + u.title));
        rows += '<li class="row cmt"><span class="ln">' + (++n) + '</span>' + (all ? '<button type="button" class="txt fold" data-fold="' + u.id + '" aria-expanded="' + !fold + '">' + head + '<em>' + (fold ? 'done' : 'hide') + '</em></button>' : '<span class="txt">' + head + '</span>') + '</li>';
        if (fold) { rows += yoursRows(u, all, () => ++n, true); return; }       // a finished unit folds away, but not what is still to do with it
        u.lessons.forEach(l => {
          const st = S.done[l.id] ? 'done' : l === nx ? 'next' : unlocked(l) ? 'open' : 'lock';
          const mk = st === 'done' ? ICON.check : st === 'next' ? ICON.arrow : st === 'lock' ? ICON.lock : '';
          const say = st === 'done' ? 'done' : st === 'next' ? 'next up' : st === 'lock' ? 'locked' : '';
          rows += '<li class="row les ' + st + '"><span class="ln">' + (++n) + '</span><button type="button" class="les-btn" data-id="' + l.id + '">' +
            '<span class="mk">' + mk + '</span><span><b>' + esc(l.title) + '</b><small>' + esc(l.blurb) + (say ? '<span class="sr"> (' + say + ')</span>' : '') + '</small></span></button></li>';
        });
        rows += '<li class="row les cp' + (cp ? ' won' : '') + '"><span class="ln">' + (++n) + '</span><button type="button" class="les-btn" data-cp="' + u.id + '">' +
          '<span class="mk">' + ICON.flag + '</span><span><b>Checkpoint</b><small>' + (cp ? 'Passed with ' + cp + '%' : all ? 'Eight questions to prove this unit' : 'Pass it to skip this unit') + '</small></span></button></li>';
        rows += yoursRows(u, all, () => ++n);
      });
      rows += '<li class="row sp"><span class="ln">' + (++n) + '</span></li>';
      rows += '<li class="row les cp lv' + (vcp ? ' won' : '') + '"><span class="ln">' + (++n) + '</span><button type="button" class="les-btn" data-cp="' + v.id + '">' +
        '<span class="mk">' + ICON.flag + '</span><span><b>Level ' + v.n + ' test</b><small>' + (vcp ? 'Passed with ' + vcp + '%' : vDone ? 'Twelve questions across the level' : 'Pass it to skip this level') + '</small></span></button></li>';
      if (vDone) rows += '<li class="row les cp cert won"><span class="ln">' + (++n) + '</span><button type="button" class="les-btn" data-cert="' + v.id + '"><span class="mk">' + ICON.cert + '</span><span><b>Certificate</b><small>Level ' + v.n + ' of ' + esc(C.name) + ', finished</small></span></button></li>';
    });
    if (C.levels.length < 5) {
      rows += '<li class="row sp"><span class="ln">' + (++n) + '</span></li><li class="row cmt"><span class="ln">' + (++n) + '</span><span class="txt">' + esc(cmt('Level ' + (C.levels.length + 1) + ', ' + LEVEL_NAMES[C.levels.length] + ', is being written')) + '</span></li>';
    }
    const extra = q.ids.filter(id => id !== 'xp');
    main.innerHTML = '<h1 class="sr">Learn ' + esc(C.name) + '</h1><section class="today hero"><div class="say"><button type="button" class="blink-btn" data-blink aria-label="Another word from Blink">' + blink(msg[0]) + '</button><p aria-live="polite">' + esc(msg[1]) + '</p></div>' +
      '<div class="goal-top"><span class="goal-h">' + (tx >= S.goal ? 'Today’s goal reached' : 'Today’s goal') + '</span><span class="goal-n">' + tx + ' / ' + S.goal + ' XP</span></div>' +
      '<div class="bar"><i style="width:' + Math.min(100, tx / S.goal * 100) + '%"></i></div>' +
      '<ul class="quests" aria-label="Today’s quests">' + extra.map(id => {
        const need = QUESTS[id].need(), now = Math.min(need, questNow(id)), ok = now >= need;
        return '<li class="' + (ok ? 'ok' : '') + '">' + (ok ? ICON.check : '<i></i>') + '<span>' + esc(QUESTS[id].say()) + (ok ? '<span class="sr"> (done)</span>' : '') + '</span>' + (need > 1 && !ok ? '<em>' + now + '/' + need + '</em>' : '') + '</li>';
      }).join('') + (q.won ? '<li class="bonus won">Bonus earned: +10 XP</li>' : tx >= S.goal || extra.some(id => questNow(id) >= QUESTS[id].need()) ? '<li class="bonus">Finish all three for a 10 XP bonus</li>' : '') + '</ul></section>' +
      '<section class="listing" aria-label="' + esc(C.name) + ' course"><div class="tabbar"><div class="tabs" role="tablist">' +
      COURSES.filter(c => c === C || doneCount(c) > 0).map(c => '<button type="button" role="tab" class="tab' + (c === C ? ' on' : '') + '" aria-selected="' + (c === C) + '" data-course="' + c.id + '" aria-label="' + esc(c.file + ', ' + c.name) + '">' + esc(c.file) + '</button>').join('') +
      '</div><button type="button" class="tab more" data-more aria-label="All courses">+ courses</button>' +
      '</div><ol class="lines">' + rows + '</ol></section>';
    fitTabs();
    let said = 0;                 // tap Blink for another line about this course
    $('[data-blink]', main).onclick = e => { const b = $('.blink', e.currentTarget), k = ++said, form = formSay(), line = k % 3 === 1 ? hourSay(k) : k % 3 === 2 && form ? form[0] : blinkSay(C, 'go', k), moves = ['hop', 'wave', 'nod', 'cheer'];
      if (line) $('.say p', main).textContent = line; moves.forEach(m => b.classList.remove(m)); void b.offsetWidth; b.classList.add(moves[k % moves.length]); moveSound(moves[k % moves.length]); };
    if (S.calm) $$('.goal-top, .today > .bar, .quests', main).forEach(x => x.remove());
    if (isSql(C.lang)) loadSql();
    if (isRx(C.lang)) loadReact();
    $('.tabbar', main).onclick = e => {
      if (e.target.closest('[data-more]')) { courseSheet(); return; }
      const b = e.target.closest('[data-course]'); if (!b || b.dataset.course === S.course) return;
      S.course = b.dataset.course; save(true); go('home');
    };
    $('.lines', main).onclick = e => {
      const f = e.target.closest('[data-fold]');
      if (f) { openUnits[f.dataset.fold] = !openUnits[f.dataset.fold]; const y = main.scrollTop; go('home'); main.scrollTop = y; return; }
      const pj = e.target.closest('[data-pj]'); if (pj) { projectSheet(unitById(pj.dataset.pj)); return; }
      const rl = e.target.closest('[data-real]'); if (rl) { realSheet(unitById(rl.dataset.real)); return; }
      const ce = e.target.closest('[data-cert]'); if (ce) { certSheet(levelById(ce.dataset.cert)); return; }
      const c = e.target.closest('[data-cp]');
      if (c) { checkpointSheet(C.units.find(u => u.id === c.dataset.cp) || C.levels.find(v => v.id === c.dataset.cp)); return; }
      const b = e.target.closest('.les-btn'); if (!b) return;
      const l = ALL.find(x => x.id === b.dataset.id);
      if (unlocked(l)) { startLesson(l); return; }
      const a = l.course.lessons, sh = openSheet('<h3>' + esc(l.title) + ' is locked</h3><div class="sh-t"><p>“' + esc(a[a.indexOf(l) - 1].title) + '” comes first. If you already know that part, you can skip ahead, or pass a unit’s checkpoint to tick off the whole unit.</p></div>' +
        '<div class="acts"><button type="button" class="key k2" data-skip>Skip ahead</button><button type="button" class="key wide" data-close>Stay in order</button></div>');
      $('[data-skip]', sh.el).onclick = () => { sh.close(); startLesson(l); };
    };
    foot.innerHTML = warm ? '<button type="button" class="key k2" data-n><span>' + (nx ? 'New lesson' : 'Review') + '</span></button><button type="button" class="key wide" data-w><span>Review first</span></button>'
      : '<button type="button" class="key wide go2" data-n><span>' + (nx ? (doneN ? 'Continue: ' : 'Start: ') + esc(nx.title) : 'Review what you know') + '</span></button>';
    $('[data-n]', foot).onclick = () => nx ? startLesson(nx) : startReview();
    if (warm) $('[data-w]', foot).onclick = startReview;
  }

