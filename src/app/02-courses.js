  /* ───────── courses ───────── */
  const BY = {}, ALL = [];
  /* Help for a first miss, kept apart from the lessons: LOOP_BACK names the teaching card a task leans on (gen_back.js works it out),
     and LOOP_NUDGE holds a written nudge for the tasks no single card covers, such as the stages of a build. */
  const BACKS = typeof LOOP_BACK === 'object' && LOOP_BACK ? LOOP_BACK : {}, NUDGES = typeof LOOP_NUDGE === 'object' && LOOP_NUDGE ? LOOP_NUDGE : {};
  COURSES.forEach(c => {
    BY[c.id] = c; c.lessons = [];
    c.units.forEach(u => u.lessons.forEach(l => {
      l.unit = u; l.course = c; c.lessons.push(l); ALL.push(l);
      l.steps.forEach((s, i) => {
        s.sid = l.id + '.' + i;
        const b = (BACKS[l.id] || {})[i], n = NUDGES[l.id + '#' + (i + 1)];
        if (typeof b === 'number' && l.steps[b] && l.steps[b].t === 'learn') s.back = { l: l, i: b };
        if (n && !s.nudge) s.nudge = n;
      });
    }));
  });

