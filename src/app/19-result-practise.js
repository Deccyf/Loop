  /* ───────── result ───────── */
  // The tiles' numbers run up from nothing. The true number is in the page from the start and is put back at the end; readers who ask for less motion just see it.
  function countUp(els) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t0 = performance.now() + 260;
    const tick = t => {
      const p = Math.min(1, Math.max(0, (t - t0) / 650)), k = 1 - Math.pow(1 - p, 3);
      els.forEach(e => { if (e.isConnected) e.textContent = p < 1 ? Math.round(+e.dataset.n * k) : e.dataset.n; });
      if (p < 1 && els[0] && els[0].isConnected) requestAnimationFrame(tick);
    };
    if (els.length) requestAnimationFrame(tick);
  }
  function viewResult(r) {
    topEl.innerHTML = '';
    const fail = r.kind === 'checkpoint' && !r.passed, js = r.lang !== 'py', mile = r.streakUp && TIERS.indexOf(r.streak) >= 0;
    const head = fail ? 'Not this time' : r.kind === 'practice' ? esc(r.title) + ' done' : { challenge: 'Challenge solved', puzzle: 'Puzzle solved', rebuild: 'Rebuilt from a blank page', speed: 'Time’s up', checkpoint: /^Level/.test(r.title) ? 'Level test passed' : 'Checkpoint passed' }[r.kind] || 'Lesson complete';
    const lu = r.levelUp;
    const fn = { practice: 'review', challenge: 'solve', puzzle: 'solve', rebuild: 'rebuild', speed: 'race', checkpoint: 'test' }[r.kind] || 'finish';
    // the everyday line: Blink's word on this course, then how the review works
    const plain = r.perfect ? 'No mistakes at all.' + (r.say ? ' ' + esc(r.say) : '') : r.say ? esc(r.say) + ' The ones you missed will come back sooner.' : 'The ones you missed will come back sooner, which is how they stick.';
    const sub = fail ? 'You got ' + r.acc + '% first time and a pass needs 75%. The lessons ' + (/^Level/.test(r.title) ? 'in this level' : 'in this unit') + ' will get you there.'
      : lu ? 'That completes Level ' + lu.n + ' of ' + r.courseName + '. You’re past ' + lu.name + (lu.next ? ', and ' + lu.next + ' is open.' : ', the top level so far.')
      : r.sgHit ? 'That’s your ' + S.sg + '-day streak goal reached.'
      : mile ? plural(r.streak, 'day') + ' in a row. That’s a habit forming.'
      : r.courseDone ? 'That was the last ' + r.courseName + ' lesson so far. Reviews, puzzles and challenges will keep it fresh.'
      : r.weekWon ? 'And that’s this week’s challenge done. Your result card is on the Home screen.'
      : r.goalHit ? 'And that’s today’s goal reached.'
      : r.kind === 'speed' ? 'Answering fast is a good sign the basics are settling in.'
      : r.kind === 'puzzle' ? 'A new puzzle arrives tomorrow.'
      : r.kind === 'rebuild' ? (r.perfect ? 'First time, with no stages to lean on. That’s the real skill.' : 'No stages to lean on, and it works. That’s the real skill.')
      : plain;
    const row = (k, v, cls) => '<div class="rl kv"><span>' + k + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b></div>';
    // the numbers that matter, large; the log below has the rest
    const tile = (cls, icon, n, unit, label) => '<div class="rt ' + cls + '"><span class="rt-i" aria-hidden="true">' + icon + '</span><b><span data-n="' + n + '">' + n + '</span>' + unit + '</b><small>' + label + '</small></div>';
    const tiles = [];
    if (!S.calm) tiles.push(tile('xp', ICON.bolt, r.xp + r.quest.bonus, '', 'XP earned'));
    if (r.kind === 'speed') tiles.push(tile('ok', ICON.check, r.score, '', 'right in a minute')); else if (typeof r.acc === 'number') tiles.push(tile(fail ? 'no' : 'ok', ICON.check, r.acc, '%', 'right first time'));
    if (!S.calm) tiles.push(tile('stk', ICON.flame, r.streak, '', 'day streak'));
    const nx = r.kind === 'lesson' && !r.courseDone ? nextLesson(cur()) : null;
    const party = !fail && (r.perfect || r.sgHit || r.level || mile || r.quest.bonus || r.kind === 'puzzle' || lu || r.weekWon);
    const hues = ['var(--key)', 'var(--kw)', 'var(--str)', 'var(--num)', 'var(--ok)'];
    let bits = '';
    if (party) for (let i = 0; i < 18; i++) bits += '<i style="left:' + (4 + (i * 53) % 92) + '%;background:' + hues[i % 5] + ';animation-delay:' + ((i * 37) % 60) / 100 + 's"></i>';
    main.innerHTML = '<div class="res">' + (party ? '<div class="confetti" aria-hidden="true">' + bits + '</div>' : '') +
      '<div class="res-hero hero"><div class="res-top">' + blink(fail ? 'sad droop' : lu || r.weekWon ? 'happy spin' : r.perfect ? 'happy cheer' : 'happy') + '<h1 class="res-h">' + head + '</h1></div><p class="res-sub">' + sub + '</p></div>' + (tiles.length > 1 ? '<div class="rts">' + tiles.join('') + '</div>' : '') +
      '<div class="con res-con"><div class="con-head"><span>Console</span></div><div class="con-body">' +
      '<div class="rl"><span class="t-c">' + (js ? '&gt;' : '&gt;&gt;&gt;') + '</span> <span class="t-b">' + fn + '</span>(<span class="t-s">"' + esc(r.title) + '"</span>)' + (js ? ';' : '') + '</div>' +
      (r.rows ? r.rows.map(x => row(x[0], esc(String(x[1])))).join('') : '') +
      (S.calm && typeof r.acc === 'number' ? row('accuracy', r.acc + '%') : '') + (r.combo >= 3 ? row('combo', r.combo + ' in a row') : '') + row('today', todayXp() + ' / ' + S.goal + ' XP') +
      r.quest.done.map(t => row('quest', esc(t))).join('') + (r.quest.bonus ? row('bonus', 'all quests done') : '') +
      (r.froze ? row('freeze', '+1 for a 5-day run') : '') + (r.level ? row('level', r.level + ', ' + titleOf(r.level)) : '') + (r.theme ? row('unlocked', esc(r.theme) + ' key colour') : '') + (r.fit ? row('unlocked', 'Blink’s ' + esc(r.fit.toLowerCase())) : '') + (r.weekWon ? row('week', 'challenge done') : '') +
      '</div></div><div class="week">' + weekHtml() + '</div>' +
      (nx ? '<button type="button" class="d-act res-next" data-on><span class="d-ic">' + ICON.arrow + '</span><span class="d-at"><b>Next: ' + esc(nx.title) + '</b><small>' + esc(nx.blurb) + '</small></span>' + ICON.chev + '</button>' : '') + '</div>';
    moveSound(fail ? 'droop' : lu || r.weekWon ? 'spin' : r.perfect ? 'cheer' : 'hop', .5);      // after the chime
    countUp($$('[data-n]', main));
    const on = $('[data-on]', main); if (on) on.onclick = () => startLesson(nx);
    if (S.calm) {
      $$('.res-con .rl.kv', main).forEach(x => { if (/^(today|quest|bonus|freeze|level|unlocked|combo)$/.test($('span', x).textContent)) x.remove(); });
      const wk = $('.week', main); if (wk) wk.remove();
      if (!fail && !lu && !r.courseDone && (r.sgHit || mile || r.goalHit)) $('.res-sub', main).innerHTML = plain;
    }
    footBtn('Continue', () => { go(r.kind === 'lesson' || r.kind === 'checkpoint' ? 'home' : 'practice'); if (r.sgHit && !S.calm) streakSheet(); });
    if (lu && lu.id) { foot.insertAdjacentHTML('afterbegin', '<button type="button" class="key k2" data-cert><span>Certificate</span></button>'); $('[data-cert]', foot).onclick = () => certSheet(levelById(lu.id)); }
  }

  /* ───────── practise ───────── */
  function viewPractice() {
    renderTop();
    const C = cur(), known = C.lessons.filter(l => S.done[l.id]), due = dueCount(C), weak = weakCount(C);
    const review = !known.length ? '<p>Finish your first ' + esc(C.name) + ' lesson and its questions will start coming back here.</p>'
      : due ? '<p><b>' + plural(due, 'question') + '</b> due. Each one comes back just before you’d forget it, and the ones you get wrong come back sooner.</p>'
        : '<p>Nothing is due today. You can still run a mixed set to stay sharp.</p>';
    const pz = todaysPuzzle(C), best = S.sr[C.lang] || 0;
    const puzzle = !PUZZLES.some(x => x.sol[C.lang]) ? '' : '<section class="card"><div class="card-h"><span class="d-ic" aria-hidden="true">' + ICON.puzzle + '</span><h2>Today’s puzzle</h2></div>' + (!pz ? '<p>Finish Unit 1 and a new puzzle will be waiting here every day.</p>'
      : puzzleSolved(C, pz) ? '<p><b>' + esc(pz.title) + '</b> is solved. A new one arrives tomorrow.</p>'
        : '<p><b>' + esc(pz.title) + '.</b> ' + esc(pz.task) + '</p><button type="button" class="key wide" data-puzzle><span>Solve it</span></button>') + '</section>';
    const rb = rebuilds(C), rbl = rb.ready[0] || rb.wait[0];
    const rebuild = !C.lessons.some(canRebuild) ? '' : '<section class="card"><div class="card-h"><span class="d-ic" aria-hidden="true">' + ICON.code + '</span><h2>From a blank page</h2></div>' +
      (rb.ready.length ? '<p><b>' + esc(buildName(rbl.l).replace(/^./, m => m.toUpperCase())) + '</b> is ready to rebuild. No stages this time: one brief and the editor you started with. It’s the best test of whether you can build it, not only follow it.</p>' +
          '<button type="button" class="key wide" data-rebuild="' + rbl.l.id + '"><span>Rebuild it</span></button>' + (rb.ready.length > 1 ? '<p class="muted rb-more">' + plural(rb.ready.length - 1, 'more build') + ' waiting after this one.</p>' : '')
        : rb.wait.length ? '<p>A build you’ve finished comes back here a week later, to be rebuilt in one go. <b>' + esc(buildName(rbl.l).replace(/^./, m => m.toUpperCase())) + '</b> is ready in ' + plural(REBUILD_GAP - rbl.age, 'day') + '.</p>' +
          '<button type="button" class="key k2 wide" data-rebuild="' + rbl.l.id + '"><span>Rebuild it early</span></button>'
        : rb.done ? '<p>Every build you’ve finished has been rebuilt. The next one will come back a week after you finish it.</p>'
        : '<p>Finish a Build lesson, and a week later it comes back here to be rebuilt in one go: one brief, no stages.</p>') + '</section>';
    const speed = '<section class="card"><div class="card-h"><span class="d-ic" aria-hidden="true">' + ICON.bolt + '</span><h2>Speed round</h2></div><p>Sixty seconds of quick-fire questions. ' + (best ? 'Your best is ' + best + '.' : 'See how many you can get.') + '</p>' +
      '<button type="button" class="key k2 wide" data-speed' + (speedPool(C).length >= 8 ? '' : ' disabled') + '><span>Start a speed round</span></button></section>';
    const notesList = term => {
      const t = (term || '').trim().toLowerCase();
      const hit = l => !t || (l.title + ' ' + l.blurb + ' ' + l.steps.filter(x => x.t === 'learn').map(x => x.h + ' ' + x.md + ' ' + (x.code || '')).join(' ')).toLowerCase().indexOf(t) >= 0;
      const got = C.units.map((u, ui) => ({ u: u, n: ui + 1, ls: u.lessons.filter(l => S.done[l.id] && l.steps.some(x => x.t === 'learn') && hit(l)) })).filter(x => x.ls.length);
      // folded by unit with the latest one open; a search opens every unit it finds something in
      return got.map((x, i) => '<details class="nf"' + (t || i === got.length - 1 ? ' open' : '') + '><summary><b>Unit ' + x.n + ': ' + esc(x.u.title) + '</b><small>' + plural(x.ls.length, 'note') + '</small></summary>' + x.ls.map(l =>
          '<button type="button" class="nrow" data-note="' + l.id + '"><b>' + esc(l.title) + '</b><small>' + esc(l.blurb) + '</small></button>').join('') + '</details>').join('') || '<p class="muted">Nothing in your notes matches that.</p>';
    };
    const notes = !known.length ? '<p class="muted">The notes from each lesson you finish are kept here to look back on.</p>'
      : (known.length > 3 ? '<input class="tin find" type="search" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Search your notes" aria-label="Search your notes">' : '') + '<div class="nlist">' + notesList('') + '</div>';
    main.innerHTML = '<div class="page"><h1 class="vh">Practice</h1>' + langSeg(C.id, 'data-c') + puzzle +
      '<section class="card"><div class="card-h"><span class="d-ic" aria-hidden="true">' + ICON.review + '</span><h2>Review</h2></div>' + review + '<button type="button" class="key wide" data-review' + (known.length ? '' : ' disabled') + '><span>' + (due || !known.length ? 'Start review' : 'Practise anyway') + '</span></button>' +
      (weak ? '<button type="button" class="key k2 wide" data-weak><span>Fix ' + plural(weak, 'weak spot') + '</span></button>' : '') + '</section>' + rebuild + speed +
      (SAMPLE && C.lang !== 'html' ? '<section class="card"><div class="card-h"><span class="d-ic" aria-hidden="true">' + ICON.flag + '</span><h2>Fresh challenge</h2></div><p>A new coding task, written on the spot to fit what you’ve covered so far. Claude writes it, so it counts towards your Claude usage.</p>' +
        '<button type="button" class="key k2 wide" data-chal' + (known.length ? '' : ' disabled') + '><span>Challenge me</span></button></section>' : '') +
      '<section class="sec"><h2>Notes</h2>' + notes + '</section></div>';
    const find = $('.find', main);
    if (find) find.oninput = () => { $('.nlist', main).innerHTML = notesList(find.value); };
    main.firstChild.onclick = e => {
      const c = e.target.closest('[data-c]'), n = e.target.closest('[data-note]');
      if (e.target.closest('[data-more]')) { courseSheet({ pick: c => { if (c.id !== S.course) { S.course = c.id; save(true); go('practice'); } } }); return; }
      if (c) { if (c.dataset.c !== S.course) { S.course = c.dataset.c; save(true); go('practice'); } }
      else if (e.target.closest('[data-review]')) startReview();
      else if (e.target.closest('[data-weak]')) startWeak();
      else if (e.target.closest('[data-rebuild]')) startRebuild(ALL.find(x => x.id === e.target.closest('[data-rebuild]').dataset.rebuild));
      else if (e.target.closest('[data-puzzle]')) startPuzzle();
      else if (e.target.closest('[data-speed]')) startSpeed();
      else if (e.target.closest('[data-chal]')) startChallenge();
      else if (n) {
        const l = ALL.find(x => x.id === n.dataset.note), lang = l.course.lang;
        openSheet('<h3>' + esc(l.title) + '</h3><div class="notes">' + l.steps.filter(s => s.t === 'learn').map(s =>
          '<div class="note"><h4>' + esc(s.h) + '</h4><div class="prose">' + rich(s.md) + '</div>' +
          (s.code ? '<pre class="code sm">' + hl(s.code, lang) + '</pre>' + (s.out ? '<pre class="note-out">' + esc(s.out) + '</pre>' : '') : '') + '</div>').join('') +
          '</div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
      }
    };
  }

