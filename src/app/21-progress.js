  /* ───────── progress ───────── */
  /* Milestones: [title, how to get it, reached, progress so far, target]. The last two are only given where there is something to count. */
  function mileList() {
    const total = ALL.filter(l => S.done[l.id]).length, best = bestStreak();
    return [
      ['First lesson', 'Finish any lesson', total >= 1],
      ['Clean run', 'Finish a lesson with no mistakes', Object.keys(S.done).some(k => S.done[k].best === 100)],
      ['Three in a row', 'Practise three days running', best >= 3, best, 3],
      ['Whole unit', 'Finish every lesson in a unit', COURSES.some(c => c.units.some(u => u.lessons.every(l => S.done[l.id])))],
      ['Full week', 'Practise seven days running', best >= 7, best, 7],
      ['Builder', 'Finish one of the Build lessons', ALL.some(l => l.build && S.done[l.id])],
      ['Bug hunter', 'Finish one of the Bug hunt lessons', ALL.some(l => l.hard === 'hunt' && S.done[l.id])],
      ['From a blank page', 'Rebuild a finished build with no stages', Object.keys(S.rb).length > 0],
      ['Checkpoint', 'Pass a unit checkpoint', Object.keys(S.cp).length > 0],
      ['Level up', 'Finish a whole level in any course', COURSES.some(c => c.levels.some(levelDone))],
      ['Advanced', 'Finish Level 4 in any course', COURSES.some(c => c.levels[3] && levelDone(c.levels[3]))],
      ['Two courses', 'Finish a lesson in two different courses', COURSES.filter(c => doneCount(c) > 0).length >= 2, COURSES.filter(c => doneCount(c) > 0).length, 2],
      ['Thirty days', 'Practise thirty days running', best >= 30, best, 30],
      ['Fifty lessons', 'Finish fifty lessons', total >= 50, total, 50]
    ].concat(COURSES.map(c => [c.name + ' complete', 'Finish every ' + c.name + ' lesson', doneCount(c) === c.lessons.length, doneCount(c), c.lessons.length]))
      .filter(m => !S.calm || !/days running/.test(m[1]));   // calm mode leaves the streak ones out
  }
  /* ── Dashboard: where you stand, and what to do next ── */
  function viewDash() {
    renderTop();
    const C = cur(), now = new Date(), today = dkey(now), dow = (now.getDay() + 6) % 7, xpToday = S.days[today] || 0, goal = S.goal, st = streak(), best = bestStreak();
    const xp = totalXp(), lvl = levelOf(xp), lo = LG.levelStart(lvl), hi = LG.levelStart(lvl + 1), total = ALL.filter(l => S.done[l.id]).length;
    const nxt = nextLesson(C), started = COURSES.filter(c => c === C || doneCount(c) > 0);
    const hour = now.getHours(), hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    // today
    const pct = Math.min(1, xpToday / goal), R = 42, circ = 2 * Math.PI * R;
    const sub = xpToday >= goal ? 'Goal reached. Anything more today is a bonus.' : xpToday > 0 ? (goal - xpToday) + ' XP to go today.' : st > 0 ? 'One lesson today keeps your streak alive.' : total ? 'One lesson today starts a new streak.' : 'Your first lesson takes about five minutes.';
    // what to do next
    const acts = [];
    let dueAll = 0, dueC = null, dueMax = 0, shaky = 0, mem = [0, 0, 0, 0];
    started.forEach(c => {
      const t = dayNum(); let due = 0;
      reviewPool(c).forEach(x => { const m = S.mem[x.s.sid]; if (x.due <= t) due++; if (!m) mem[0]++; else if (m[0] === 0) { mem[1]++; shaky++; } else if (m[0] < 3) mem[2]++; else mem[3]++; });
      dueAll += due; if (due > dueMax) { dueMax = due; dueC = c; }
    });
    if (dueAll) acts.push(['review', ICON.review, dueAll + (dueAll === 1 ? ' question' : ' questions') + ' to review', 'A quick review stops what you’ve learned from fading', dueC.id]);
    const pz = todaysPuzzle(C);
    if (pz && !puzzleSolved(C, pz)) acts.push(['practice', ICON.puzzle, 'Today’s puzzle', 'One short problem, new each day', C.id]);
    const rbd = rebuilds(C).ready[0];
    if (rbd) acts.push(['practice', ICON.code, 'Rebuild ' + esc(buildName(rbd.l)), 'From a blank page, with no stages this time', C.id]);
    if (shaky && !dueAll) acts.push(['review', ICON.brain, shaky + (shaky === 1 ? ' answer' : ' answers') + ' you slipped on', 'Go over them while they’re fresh', C.id]);
    if (total && speedPool(C).length >= 8) acts.push(['practice', ICON.bolt, 'Speed round', 'Sixty seconds of quick questions', C.id]);
    if (PWA && !standalone()) acts.push(['stats', ICON.home, 'Put Loop on your home screen', 'It opens full screen, and works offline', C.id]);
    if (!acts.length) acts.push(['play', ICON.code, total ? 'You’re all caught up' : 'Try the Playground', total ? 'Try an idea of your own in the Playground' : 'Write and run anything you like', C.id]);
    // this week
    const days = []; for (let i = 0; i < 7; i++) days.push(i > dow ? null : (S.days[dkey(addDays(now, i - dow))] || 0));
    const w0 = days.reduce((a, v) => a + (v || 0), 0); let w1 = 0; for (let i = 0; i < 7; i++) w1 += S.days[dkey(addDays(now, i - dow - 7))] || 0;
    const scale = Math.max(goal, Math.max.apply(null, days.map(v => v || 0))) * 1.12, active = days.filter(v => v > 0).length;
    const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const versus = !w1 ? (w0 ? 'Your first week on the board.' : 'Nothing yet this week.') : w0 >= w1 ? 'Up ' + (w0 - w1) + ' XP on last week.' : (w1 - w0) + ' XP behind last week, with ' + (6 - dow) + (6 - dow === 1 ? ' day' : ' days') + ' to go.';
    // pace: a rough forecast for the level in hand
    let last14 = 0; for (let i = 0; i < 14; i++) last14 += S.days[dkey(addDays(now, -i))] || 0;
    const perLesson = Math.min(40, Math.max(12, total ? xp / total : 21)), left = curLevel(C).lessons.filter(l => !S.done[l.id]).length;
    const eta = last14 > 0 && left > 0 ? Math.max(1, Math.round(left * perLesson / (last14 / 14))) : 0;
    const course = c => {
      const n = doneCount(c), lv = curLevel(c), p = Math.round(n / c.lessons.length * 100);
      return '<button type="button" class="d-course crs' + (c === C ? ' on' : '') + '" data-course="' + c.id + '">' + artTile(c) + '<span class="d-cn"><b>' + esc(c.name) + '</b><small>Level ' + (c.levels.indexOf(lv) + 1) + ' · ' + esc(lv.name) + '</small></span><span class="d-pct">' + p + '%</span>' +
        '<span class="bar" role="img" aria-label="' + n + ' of ' + c.lessons.length + ' lessons done"><i style="width:' + Math.max(n ? 3 : 0, p) + '%"></i></span>' +
        '<small class="d-cm">' + n + ' of ' + c.lessons.length + ' lessons' + (c === C && eta ? ' · about ' + eta + (eta === 1 ? ' day' : ' days') + ' to finish this level at your pace' : '') + '</small></button>';
    };
    // memory
    const memAll = mem[0] + mem[1] + mem[2] + mem[3], memNames = ['New', 'Shaky', 'Learning', 'Strong'];
    // milestones
    const miles = mileList(), got = miles.filter(m => m[2]), nextM = miles.find(m => !m[2]);
    const accs = Object.keys(S.done).map(k => S.done[k].best).filter(v => typeof v === 'number'), acc = accs.length ? Math.round(accs.reduce((a, v) => a + v, 0) / accs.length) : null;
    // calendar
    const start = addDays(now, -dow - 77); let cells = '';
    for (let i = 0; i < 84; i++) { const k = dkey(addDays(start, i)), v = S.days[k] || 0; cells += '<i class="cell' + (k > today ? ' off' : v >= S.goal ? ' l2' : v > 0 ? ' l1' : '') + '"></i>'; }
    main.innerHTML = '<div class="page dash">' +
      '<div class="d-hello"><div><h1 class="d-hi">' + hello + '</h1><p class="d-rank">Level ' + lvl + ' · ' + titleOf(lvl) + '</p></div><button type="button" class="d-gear" data-set aria-label="Profile and settings">' + ICON.tune + '</button></div>' +
      '<section class="d-hero hero" aria-label="Today"><div class="d-top"><div class="d-ring' + (pct >= 1 ? ' full' : '') + '" role="img" aria-label="' + xpToday + ' of ' + goal + ' XP earned today"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="t" cx="50" cy="50" r="' + R + '"/>' + (pct > 0 ? '<circle class="v" cx="50" cy="50" r="' + R + '" stroke-dasharray="' + (pct * circ).toFixed(1) + ' ' + circ.toFixed(1) + '"/>' : '') + '</svg><div class="d-in"><b>' + xpToday + '</b><span>of ' + goal + ' XP</span></div></div>' +
      '<div class="d-side"><p class="d-streak' + (S.days[today] ? ' lit' : '') + '">' + ICON.flame + '<b>' + st + '</b> day streak</p><p class="d-sub">' + sub + '</p>' +
      '<div class="d-lvl"><span class="bar" role="img" aria-label="' + (xp - lo) + ' of ' + (hi - lo) + ' XP towards Level ' + (lvl + 1) + '"><i style="width:' + Math.round((xp - lo) / (hi - lo) * 100) + '%"></i></span><small>' + (hi - xp) + ' XP to Level ' + (lvl + 1) + '</small></div></div></div>' +
      (nxt ? '<button type="button" class="key wide d-go" data-cont><span>' + (total ? 'Continue: ' : 'Start: ') + esc(nxt.title) + '</span><small>' + esc(C.name) + ' · ' + esc(nxt.unit.title) + '</small></button>'
        : '<button type="button" class="key wide d-go" data-act="practice" data-c="' + C.id + '"><span>Practise ' + esc(C.name) + '</span><small>Every lesson in this course is done</small></button>') + '</section>' +
      '<section class="sec"><h2>Next up</h2><div class="d-acts">' + acts.map(a => '<button type="button" class="d-act" data-act="' + a[0] + '" data-c="' + a[4] + '"><span class="d-ic">' + a[1] + '</span><span class="d-at"><b>' + a[2] + '</b><small>' + a[3] + '</small></span>' + ICON.chev + '</button>').join('') + '</div></section>' +
      '<section class="sec"><h2>This week</h2><div class="d-week" role="img" aria-label="XP earned each day this week. ' + days.map((v, i) => v === null ? '' : names[i] + ' ' + v).filter(Boolean).join(', ') + '. Your daily goal is ' + goal + '.">' +
      '<div class="d-bars"><i class="d-goal" style="bottom:' + (goal / scale * 100).toFixed(1) + '%"><em>goal</em></i>' +
      days.map((v, i) => '<span class="d-col' + (i === dow ? ' now' : '') + (v !== null && v >= goal ? ' hit' : '') + (v === null ? ' later' : '') + '"><i style="height:' + (v ? Math.max(5, v / scale * 100).toFixed(1) : 0) + '%"></i></span>').join('') + '</div>' +
      '<div class="d-days">' + names.map((n, i) => '<span' + (i === dow ? ' class="now"' : '') + '>' + n.charAt(0) + '</span>').join('') + '</div></div>' +
      '<p class="d-note"><b>' + w0 + ' XP</b> this week, across ' + active + (active === 1 ? ' day' : ' days') + '. ' + versus + '</p>' + weeklyHtml() + '</section>' +
      '<section class="sec"><h2>Your courses</h2><div class="d-courses">' + started.map(course).join('') + '<button type="button" class="d-course add" data-all><span>Browse all ' + COURSES.length + ' courses</span>' + ICON.chev + '</button></div></section>' +
      (memAll ? '<section class="sec"><h2>What you remember</h2><div class="d-mem" role="img" aria-label="Of ' + memAll + ' questions you’ve met: ' + mem.map((n, i) => n + ' ' + memNames[i].toLowerCase()).reverse().join(', ') + '.">' + [3, 2, 1, 0].map(i => mem[i] ? '<i class="s' + i + '" style="flex:' + mem[i] + '"></i>' : '').join('') + '</div>' +
        '<ul class="d-key">' + [3, 2, 1, 0].map(i => '<li><i class="s' + i + '"></i>' + memNames[i] + ' <b>' + mem[i] + '</b></li>').join('') + '</ul><p class="d-note">Each question you’ve met, by how well you answered it last time. Reviewing moves them towards Strong.</p></section>' : '') +
      '<section class="sec"><h2>In numbers</h2><div class="facts d-facts"><div class="fact"><b>' + total + '</b><span>' + (total === 1 ? 'lesson' : 'lessons') + ' finished</span></div><div class="fact"><b>' + xp + '</b><span>XP earned</span></div>' +
      '<div class="fact"><b>' + best + '</b><span>' + (best === 1 ? 'day' : 'days') + ', best streak</span></div><div class="fact"><b>' + (acc === null ? '–' : acc + '%') + '</b><span>average best score</span></div></div></section>' +
      '<section class="sec"><h2>What you can do</h2><button type="button" class="d-act" data-can><span class="d-ic">' + ICON.check + '</span><span class="d-at"><b>' + (total ? plural(total, 'lesson') + ' of proof' : 'Nothing proved yet') + '</b><small>' + (total ? 'Each skill, with the task that proved it' : 'Your first skill is one lesson away') + '</small></span>' + ICON.chev + '</button></section>' +
      '<section class="sec"><h2>Milestones</h2>' + (nextM ? '<div class="d-mile"><p class="d-ml">Next</p><b>' + esc(nextM[0]) + '</b><small>' + esc(nextM[1]) + '</small>' + (nextM[4] ? '<span class="bar" role="img" aria-label="' + Math.min(nextM[3], nextM[4]) + ' of ' + nextM[4] + '"><i style="width:' + Math.round(Math.min(1, nextM[3] / nextM[4]) * 100) + '%"></i></span><small>' + Math.min(nextM[3], nextM[4]) + ' of ' + nextM[4] + '</small>' : '') + '</div>' : '') +
      '<button type="button" class="d-act" data-set><span class="d-ic">' + ICON.flag + '</span><span class="d-at"><b>' + got.length + ' of ' + miles.length + ' reached</b><small>' + (got.length ? 'Latest: ' + esc(got[got.length - 1][0]) : 'Your first is one lesson away') + '</small></span>' + ICON.chev + '</button></section>' +
      '<section class="sec"><h2>Last 12 weeks</h2><div class="cal" role="img" aria-label="Practice calendar for the last 12 weeks">' + cells + '</div><p class="cal-note">Each square is a day, Monday at the top. Bright squares are days you reached your goal.</p></section></div>';
    if (S.calm) {   // the same dashboard, without the streak, XP and goal furniture
      const top = $('.d-top', main), facts = $$('.d-facts .fact', main), wn = $('.d-week + .d-note', main), gl = $('.d-goal', main), rank = $('.d-rank', main);
      if (top) top.outerHTML = '<p class="d-calm"><b>' + total + '</b> ' + (total === 1 ? 'lesson' : 'lessons') + ' finished so far, and <b>' + active + '</b> ' + (active === 1 ? 'day' : 'days') + ' practised this week.</p>';
      if (facts[2]) facts[2].remove(); if (facts[1]) facts[1].outerHTML = '<div class="fact"><b>' + started.reduce((n, c) => n + c.units.filter(u => u.lessons.every(l => S.done[l.id])).length, 0) + '</b><span>units finished</span></div>';
      if (wn) wn.innerHTML = 'You practised on <b>' + active + '</b> ' + (active === 1 ? 'day' : 'days') + ' this week.';
      if (gl) gl.remove(); if (rank) rank.remove();
      const wkEl = $('.d-week', main), calNote = $('.cal-note', main);
      if (wkEl) wkEl.setAttribute('aria-label', 'How much you practised each day this week. ' + (days.map((v, i) => v ? names[i] : '').filter(Boolean).join(', ') || 'Nothing yet') + '.');
      $$('.cal .cell.l1', main).forEach(x => { x.className = 'cell l2'; });
      if (calNote) calNote.textContent = 'Each square is a day, Monday at the top. Filled squares are days you practised.';
    }
    main.firstChild.onclick = e => {
      if (e.target.closest('[data-wcard]')) { weekCard(); return; }
      if (e.target.closest('[data-set]')) { go('stats'); return; }
      if (e.target.closest('[data-can]')) { go('can'); return; }
      if (e.target.closest('[data-cont]')) { startLesson(nxt); return; }
      if (e.target.closest('[data-all]')) { courseSheet(); return; }
      const a = e.target.closest('[data-act]');
      if (a) { if (a.dataset.c && a.dataset.c !== S.course && BY[a.dataset.c]) { S.course = a.dataset.c; save(true); } go(a.dataset.act === 'review' ? 'practice' : a.dataset.act); return; }
      const c = e.target.closest('[data-course]');
      if (c) { if (c.dataset.course !== S.course) { S.course = c.dataset.course; save(true); } go('home'); }
    };
  }
  /* Inside Claude, a page may hand the learner a file only through Claude's downloads capability (the viewer blocks ordinary download
     links). DL is that capability once Claude has answered (25-start.js); until then, and anywhere it isn't offered, it is null. */
  let DL = null;
  const backupHtml = lead => '<section class="sec"><h2>Backup</h2><p class="sync">' + lead + '</p>' +
    '<div class="seg two"><button type="button" class="key k2" data-backup>Save a backup</button><button type="button" class="key k2" data-restore>Restore a backup</button></div><input type="file" accept="application/json,.json" class="vh-file" data-file aria-label="Backup file to restore" tabindex="-1"></section>';
  function pwaHtml() {
    if (!PWA) return DL ? backupHtml('Your progress is kept with your Claude account. A backup file gives you a copy of your own, or moves it to Loop on another device.') : '';
    const how = standalone() ? '<p class="sync">Loop is installed on this device, and works without a connection.</p>'
      : installEvt ? '<p class="sync">Add Loop to your home screen. It opens full screen, like any other app, and works without a connection.</p><button type="button" class="key wide" data-install>Add to home screen</button>'
      : isIOS() ? '<p class="sync">Add Loop to your home screen. It opens full screen, like any other app, and works without a connection.</p><ol class="how"><li>Tap the Share button in Safari’s toolbar.</li><li>Choose <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li></ol>'
      : '<p class="sync">Add Loop to your home screen. It opens full screen, like any other app, and works without a connection.</p><ol class="how"><li>Open your browser’s menu.</li><li>Choose <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>';
    return '<section class="sec"><h2>App</h2>' + how + '</section>' + backupHtml('Your progress is kept on this device. A backup file lets you keep it safe, or move it to another phone.');
  }
  function backupNow() {
    const name = 'loop-progress-' + dkey() + '.json', text = JSON.stringify(S);
    if (DL) {                                              // inside Claude: Claude asks the learner, and saves the file if they agree
      DL.save({ filename: name, data: text }).then(() => toast('Backup saved as ' + name), e => { if (!e || e.code !== 'declined') toast('The backup couldn’t be saved here'); });
      return;
    }
    try {
      const file = typeof File === 'function' ? new File([text], name, { type: 'application/json' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && isIOS()) { navigator.share({ files: [file], title: 'Loop progress' }).catch(() => { }); return; }
    } catch (e) { }
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('Backup saved as ' + name);
  }
  function restoreFrom(file) {
    const rd = new FileReader();
    rd.onerror = () => toast('That file couldn’t be read');
    rd.onload = () => {
      let o = null;
      try { o = JSON.parse(String(rd.result)); } catch (e) { }
      if (!plain(o) || !plain(o.days) || !plain(o.done)) { toast('That isn’t a Loop backup file'); return; }
      const n = Object.keys(o.done).length, sh = openSheet('<h3>Restore this backup?</h3><div class="sh-t"><p>It holds ' + n + (n === 1 ? ' finished lesson' : ' finished lessons') + '. It will replace the progress on this device.</p></div>' +
        '<div class="acts"><button type="button" class="key k2" data-close>Cancel</button><button type="button" class="key wide" data-yes>Restore</button></div>');
      $('[data-yes]', sh.el).onclick = () => { sh.close(); S = tidy(o); S.ob = 1; note = null; applyTheme(); save(true); go('dash'); toast('Progress restored'); };
    };
    rd.readAsText(file);
  }
