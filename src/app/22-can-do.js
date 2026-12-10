  /* ───────── what you can do ─────────
     A record made from finished lessons, with nothing new stored. Each ordinary lesson is a skill, and the last task written in it is the
     proof. Builds and projects, the harder tasks, and the lessons done on a real computer are listed under headings of their own. */
  const lessonKind = l => l.hard ? 'hard' : l.build ? 'made' : l.steps.some(s => s.t === 'do') ? 'real' : 'skill';
  const proofOf = l => {
    const t = l.steps.filter(s => s.t === 'code' || s.t === 'fix' || s.t === 'open').pop();
    if (!t) return '';
    let q = String(t.q || '').replace(/^Stage \d+\. /, '');
    if (q.length > 120) { q = q.slice(0, 118).replace(/\s+\S*$/, ''); if ((q.match(/`/g) || []).length % 2) q += '`'; q += '…'; }
    return q;
  };
  function canDo() {
    return COURSES.map(C => {
      const done = C.lessons.filter(l => S.done[l.id]); if (!done.length) return null;
      const of = k => done.filter(l => lessonKind(l) === k);
      return { C: C, done: done.length, total: C.lessons.length, skills: of('skill'), made: of('made'), hard: of('hard'), real: of('real') };
    }).filter(Boolean);
  }
  const madeName = l => l.title.replace(/^(Build|Final project|Project): /, '').replace(/^./, ch => ch.toUpperCase());
  function canText() {
    const rows = canDo(), d = new Date(), months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const plain = s => String(s).replace(/`/g, '');
    return ['What I can do, from Loop (' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear() + ')'].concat(rows.map(r =>
      '\n' + r.C.name + ': ' + r.done + ' of ' + plural(r.total, 'lesson') +
      (r.skills.length ? '\nSkills\n' + r.skills.map(l => '- ' + l.title + (proofOf(l) ? '. Proved by: ' + plain(proofOf(l)) : '')).join('\n') : '') +
      (r.made.length ? '\nBuilt\n' + r.made.map(l => '- ' + madeName(l) + (S.rb && S.rb[l.id] ? ' (and rebuilt from a blank page)' : '')).join('\n') : '') +
      (r.hard.length ? '\nHarder tasks\n' + r.hard.map(l => '- ' + l.title).join('\n') : '') +
      (r.real.length ? '\nOn a real computer\n' + r.real.map(l => '- ' + l.title).join('\n') : ''))).join('\n');
  }
  function viewCan() {
    renderTop();
    const rows = canDo(), C0 = cur(), n = k => rows.reduce((t, r) => t + r[k].length, 0);
    const li = (l, small) => '<li class="got"><span class="mk">' + ICON.check + '</span><span><b>' + esc(l.title) + '</b>' + (small ? '<small>' + small + '</small>' : '') + '</span></li>';
    const part = (h, list, small) => list.length ? '<h3 class="can-h">' + h + '</h3><ul class="miles can-l">' + list.map(l => li(l, small(l))).join('') + '</ul>' : '';
    main.innerHTML = '<div class="page can"><div class="d-back"><button type="button" class="linkish" data-dash>' + ICON.back + ' Dashboard</button></div><h1 class="d-title">What you can do</h1>' +
      (rows.length ? '<p class="lead can-lead">' + plural(n('skills'), 'skill') + (n('made') ? ', ' + plural(n('made'), 'thing') + ' built' : '') + (n('hard') ? ', ' + plural(n('hard'), 'harder task') : '') + ', across ' + plural(rows.length, 'course') + '. Each one is here because you did it, and the task that proved it is beside it.</p>' +
        rows.map(r => '<details class="can-c"' + (r.C === C0 || rows.length === 1 ? ' open' : '') + '><summary><h2 class="can-n"><b>' + esc(r.C.name) + '</b><small>' + r.done + ' of ' + plural(r.total, 'lesson') + '</small></h2></summary>' +
          (r.C.levels.some(levelDone) ? '<div class="can-certs">' + r.C.levels.filter(levelDone).map(v => '<button type="button" class="key sm k2" data-cert="' + v.id + '">' + ICON.cert + 'Level ' + v.n + ' certificate</button>').join('') + '</div>' : '') +
          part('Skills', r.skills, l => { const q = proofOf(l); return q ? 'Proved by: ' + inline(q) : 'Every question in the lesson answered'; }) +
          part('Built', r.made, l => (l.open ? 'A project of your own, kept in the Playground' : plural(l.steps.filter(s => s.t === 'code' || s.t === 'fix').length, 'stage') + ', each one checked') + (S.rb && S.rb[l.id] ? '. Rebuilt from a blank page' : '')) +
          part('Harder tasks', r.hard, l => l.hard === 'tidy' ? 'Working code made shorter, and still right' : 'Every bug found, with no pointer to where') +
          part('On a real computer', r.real, () => 'Done outside the app, and ticked off by you') + '</details>').join('') +
        '<div class="can-acts"><button type="button" class="key k2 wide" data-copy>Copy as text</button><p class="muted can-note">A plain list you can paste into notes, or beside a CV.</p></div>'
        : '<p class="lead">Nothing here yet. Finish a lesson, and what it taught you is listed here, with the task that proved it.</p>') + '</div>';
    main.firstChild.onclick = e => {
      if (e.target.closest('[data-dash]')) { go('dash'); return; }
      const ce = e.target.closest('[data-cert]'); if (ce) { certSheet(levelById(ce.dataset.cert)); return; }
      if (e.target.closest('[data-copy]')) {
        const text = canText(), show = () => { const sh = openSheet('<h3>Your list</h3><div class="sh-t"><p>Copying wasn’t allowed here, so select the text and copy it yourself.</p><textarea class="can-ta" readonly rows="10" aria-label="What you can do, as text"></textarea></div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>'); const ta = $('.can-ta', sh.el); ta.value = text; try { ta.focus(); ta.select(); } catch (err) { } };
        try { navigator.clipboard.writeText(text).then(() => toast('Copied'), show); } catch (err) { show(); }
      }
    };
  }
  function viewStats() {
    renderTop();
    const total = ALL.filter(l => S.done[l.id]).length, now = new Date(), dow = (now.getDay() + 6) % 7, start = addDays(now, -dow - 77), today = dkey(now), best = bestStreak();
    let cells = '';
    for (let i = 0; i < 84; i++) {
      const k = dkey(addDays(start, i)), xp = S.days[k] || 0;
      cells += '<i class="cell' + (k > today ? ' off' : xp >= S.goal ? ' l2' : xp > 0 ? ' l1' : '') + '"></i>';
    }
    const wk = off => { let t = 0; for (let i = 0; i < 7; i++) t += S.days[dkey(addDays(now, i - dow - off * 7))] || 0; return t; };
    const w0 = wk(0), w1 = wk(1), wmax = Math.max(w0, w1, 1), lvl = levelOf(totalXp());
    const miles = mileList();
    const goals = [[10, 'Easy'], [20, 'Regular'], [40, 'Keen']];
    main.innerHTML = '<div class="page"><div class="d-back"><button type="button" class="linkish" data-dash>' + ICON.back + ' Dashboard</button></div><h1 class="d-title">Profile and settings</h1>' +
      (S.calm ? '' : '<section class="sec"><h2>Daily goal</h2><div class="seg">' + goals.map(g => '<button type="button" class="key k2" data-goal="' + g[0] + '" aria-pressed="' + (S.goal === g[0]) + '">' + g[1] + '<small>' + g[0] + ' XP</small></button>').join('') + '</div></section>') +
      '<section class="sec"><h2>Key colour</h2><div class="sws">' + THEMES.map(t => '<button type="button" class="sw" data-theme="' + t.id + '" style="--sw:' + t.key + '"' + (lvl >= t.lvl ? '' : ' disabled') +
        ' aria-pressed="' + ((S.theme || 'classic') === t.id) + '"><i></i>' + t.name + '<small>' + (lvl >= t.lvl ? 'Unlocked' : 'Level ' + t.lvl) + '</small></button>').join('') + '</div></section>' +
      '<section class="sec"><h2>Blink’s outfit</h2>' + fitsHtml() + '</section>' +
      '<section class="sec"><h2>Text size</h2><div class="seg">' + ['Normal', 'Large', 'Larger'].map((n, i) => '<button type="button" class="key k2" data-size="' + i + '" aria-pressed="' + ((S.size || 0) === i) + '">' + n + '</button>').join('') + '</div>' +
        (sizeHeld() ? '<p class="d-note">On a screen this narrow the size is held back a little, so that nothing is cut off.</p>' : '') + '</section>' +
      '<section class="sec"><div class="rowset"><p>High contrast<small>Stronger text, borders and colours, in light and dark</small></p><button type="button" class="key sm k2" data-hcset aria-pressed="' + S.hc + '">' + (S.hc ? 'On' : 'Off') + '</button></div></section>' +
      '<section class="sec"><div class="rowset"><p>Sounds<small>Chimes for right and wrong answers</small></p><button type="button" class="key sm k2" data-sound aria-pressed="' + S.sound + '">' + (S.sound ? 'On' : 'Off') + '</button></div></section>' +
      '<section class="sec"><div class="rowset"><p>Wrap long lines<small>In the editor, a line too long for the screen folds on to the next row</small></p><button type="button" class="key sm k2" data-wrapset aria-pressed="' + (S.wrap !== false) + '">' + (S.wrap !== false ? 'On' : 'Off') + '</button></div></section>' +
      '<section class="sec"><div class="rowset"><p>Terminal, a command at a time<small>In the terminal courses, type one command and press Enter to see what it does. Off shows a script to write and run instead.</small></p><button type="button" class="key sm k2" data-termset aria-pressed="' + !S.script + '">' + (S.script ? 'Off' : 'On') + '</button></div></section>' +
      '<section class="sec"><h2>Opening screen</h2><p class="d-note">Blink says hello when you open Loop: every time, or now and then (at most once in three hours).</p><div class="seg">' +
        [['always', 'Every time'], ['hours', 'Now and then'], ['off', 'Off']].map(o => '<button type="button" class="key k2" data-hello="' + o[0] + '" aria-pressed="' + (helloMode() === o[0]) + '">' + o[1] + '</button>').join('') + '</div></section>' +
      '<section class="sec"><div class="rowset"><p>Calm mode<small>Hides streaks, XP, quests and combos. Everything you learn is still saved.</small></p><button type="button" class="key sm k2" data-calmset aria-pressed="' + S.calm + '">' + (S.calm ? 'On' : 'Off') + '</button></div></section>' +
      pwaHtml() +
      '<section class="sec"><h2>Milestones</h2><ul class="miles">' + miles.map(m => '<li class="' + (m[2] ? 'got' : '') + '"><span class="mk">' + (m[2] ? ICON.check : '') + '</span><span><b>' + esc(m[0]) + '</b><small>' + esc(m[1]) + (m[2] ? '<span class="sr"> (reached)</span>' : '') + '</small></span></li>').join('') + '</ul></section>' +
      (typeof LOOP_PHOTOS === 'object' ? '<p class="sync">The photographs in the PC hardware and Networking lessons are free to use. <button type="button" class="linkish plain" data-credits>Picture credits</button></p>' : '') +
      '<p class="sync">' + (cloud ? (cloudOk ? 'Progress is saved to your account as well as on this device.' : 'Progress is saved on this device. The last save to your account didn’t go through, and it will be tried again.') : saveOk ? 'Progress is saved on this device.' : 'This browser isn’t letting Loop save your progress. Private windows and strict privacy settings often block it.') + '</p>' +
      '<button type="button" class="linkish" data-reset>Reset all progress</button></div>';
    const pick = $('[data-file]', main);
    if (pick) pick.onchange = () => { if (pick.files && pick.files[0]) restoreFrom(pick.files[0]); };
    main.firstChild.onclick = e => {
      if (e.target.closest('[data-dash]')) { go('dash'); return; }
      const th = e.target.closest('[data-theme]');
      if (th) { if (!th.disabled) { S.theme = th.dataset.theme; applyTheme(); save(true); const y = main.scrollTop; go('stats'); main.scrollTop = y; } return; }
      const again = () => { const y = main.scrollTop; go('stats'); main.scrollTop = y; };
      const ft = e.target.closest('[data-fit]');
      if (ft) { if (!ft.disabled) { S.fit = ft.dataset.fit; save(true); again(); } return; }
      const sz = e.target.closest('[data-size]');
      if (sz) { S.size = +sz.dataset.size; applyLook(); save(true); again(); fit(); return; }
      if (e.target.closest('[data-hcset]')) { S.hc = !S.hc; applyLook(); save(true); again(); toast(S.hc ? 'High contrast is on' : 'High contrast is off'); return; }
      const g = e.target.closest('[data-goal]');
      if (g) { S.goal = +g.dataset.goal; save(true); const y = main.scrollTop; go('stats'); main.scrollTop = y; return; }
      if (e.target.closest('[data-install]') && installEvt) { const ev = installEvt; installEvt = null; ev.prompt(); Promise.resolve(ev.userChoice).then(() => { if (view === 'stats') go('stats'); }, () => { }); return; }
      if (e.target.closest('[data-backup]')) { backupNow(); return; }
      if (e.target.closest('[data-restore]')) { const f = $('[data-file]', main); if (f) { f.value = ''; f.click(); } return; }
      if (e.target.closest('[data-calmset]')) { S.calm = !S.calm; save(true); const y = main.scrollTop; go('stats'); main.scrollTop = y; toast(S.calm ? 'Calm mode is on' : 'Calm mode is off'); return; }
      if (e.target.closest('[data-wrapset]')) { S.wrap = S.wrap === false; save(true); const y = main.scrollTop; go('stats'); main.scrollTop = y; toast(S.wrap ? 'Long lines will wrap' : 'Long lines will scroll sideways'); return; }
      if (e.target.closest('[data-termset]')) { S.script = !S.script; save(true); again(); toast(S.script ? 'Terminal tasks will show a script to write and run' : 'Terminal tasks will take one command at a time'); return; }
      if (e.target.closest('[data-sound]')) { S.sound = !S.sound; save(true); const y = main.scrollTop; go('stats'); main.scrollTop = y; if (S.sound) SND.ok(); return; }
      if (e.target.closest('[data-credits]')) { creditsSheet(); return; }
      const hm = e.target.closest('[data-hello]');
      if (hm) { const m = hm.dataset.hello; S.nohello = m === 'off'; S.hialways = m === 'always'; save(true); again(); toast(m === 'off' ? 'The opening screen is off' : m === 'always' ? 'Blink will say hello every time you open Loop' : 'Blink will say hello now and then'); return; }
      if (e.target.closest('[data-reset]')) {
        const sh = openSheet('<h3>Reset all progress?</h3><div class="sh-t"><p>This wipes your streak, XP and finished lessons in every language. It can’t be undone.</p></div>' +
          '<div class="acts"><button type="button" class="key bad" data-yes>Reset</button><button type="button" class="key k2 wide" data-close>Cancel</button></div>');
        $('[data-yes]', sh.el).onclick = () => { sh.close(); const snd = S.sound, wr = S.wrap, sz = S.size, hc = S.hc, sc = S.script; S = fresh(); S.sound = snd; S.wrap = wr; S.size = sz; S.hc = hc; S.script = sc; S.ob = 1; note = null; applyTheme(); save(true); go('home'); toast('Progress reset'); };
      }
    };
  }

