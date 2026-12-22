  const totalXp = () => Object.keys(S.days).reduce((a, k) => a + S.days[k], 0);
  const todayXp = () => S.days[dkey()] || 0;
  /* A streak counts practised days. A day covered by a streak freeze adds nothing, but doesn't break it. */
  const streak = () => LG.streak(S.days, S.fz, new Date()), bestStreak = () => LG.bestStreak(S.days, S.fz);
  /* Days since the last practice: 0 means today, -1 means never. */
  const daysAway = () => LG.daysAway(S.days, new Date());
  /* When the app opens, spend streak freezes on missed days if that saves the streak. Leaves a note for Blink to report. */
  let note = null;
  function settle() {
    const r = LG.settle(S, new Date());
    if (!r) return;
    if (r.t === 'froze') { r.keys.forEach(k => { S.fz[k] = 1; }); S.frz -= r.n; note = { t: 'froze', n: r.n, streak: r.streak }; save(true, true); }
    else { note = { t: 'lost', streak: r.streak }; S.lost = r.key; saveLocal(); }
  }
  const canStep = lang => /^(py|js|ts|lua|cw)$/.test(lang);
  const TIERS = LG.TIERS, nextTiers = LG.nextTiers;
  const cur = () => BY[S.course] || COURSES[0];
  const nextLesson = c => c.lessons.find(l => !S.done[l.id]);
  const doneCount = c => c.lessons.filter(l => S.done[l.id]).length;
  const unlocked = l => { const a = l.course.lessons, i = a.indexOf(l); return i === 0 || !!S.done[l.id] || !!S.done[a[i - 1].id]; };

  /* Spaced review: each question has a strength 0–5 and a day it is next due. */
  function rate(s, ok) {
    if (!s.sid || s.long || s.t === 'learn' || s.t === 'open' || s.t === 'do') return;
    S.mem[s.sid] = LG.remember(S.mem[s.sid], ok, dayNum());
  }
  function reviewPool(c) {
    const t = dayNum(), a = [];
    c.lessons.forEach(l => {
      if (!S.done[l.id]) return;
      l.steps.forEach(s => {
        if (s.t === 'learn' || s.t === 'open' || s.t === 'do' || s.carry || s.long) return;
        const m = S.mem[s.sid];
        a.push({ s: s, due: m ? m[1] : t, str: m ? m[0] : 0, r: Math.random() });
      });
    });
    return a;
  }
  const dueCount = c => { const t = dayNum(); return reviewPool(c).filter(x => x.due <= t).length; };
  const weakCount = c => reviewPool(c).filter(x => S.mem[x.s.sid] && x.str === 0).length;

  /* Levels follow a gentle curve, so the early ones come quickly. */
  const TITLES = ['Newcomer', 'Tinkerer', 'Debugger', 'Loop Wrangler', 'Function Smith', 'Bug Hunter', 'Code Crafter', 'Engineer', 'Architect', 'Wizard'];
  const levelOf = LG.levelOf;
  const titleOf = n => TITLES[Math.min(n, TITLES.length) - 1];

  /* Daily quests: the daily goal plus two that change each day. Doing all three pays a bonus. */
  const QUESTS = {
    xp: { say: () => 'Earn ' + S.goal + ' XP', need: () => S.goal },
    lesson: { say: () => 'Finish a lesson', need: () => 1 },
    perfect: { say: () => 'Finish a set with no mistakes', need: () => 1 },
    review: { say: () => 'Complete a review', need: () => 1 },
    combo: { say: () => 'Get 5 right in a row', need: () => 5 },
    code: { say: () => 'Pass 3 coding tasks', need: () => 3 },
    step: { say: () => 'Step through a program', need: () => 1 },
    play: { say: () => 'Run something in the Playground', need: () => 1 },
    puzzle: { say: () => 'Solve today’s puzzle', need: () => 1 },
    speed: { say: () => 'Play a speed round', need: () => 1 }
  };
  function quests() {
    const k = dkey();
    if (!S.q || S.q.d !== k || !S.q.ids || S.q.ids.some(id => !QUESTS[id])) {
      const C = cur(), any = ALL.some(l => S.done[l.id]);
      const pool = any ? ['perfect', 'combo', 'code', 'play'] : ['lesson', 'combo'];
      if (any && canStep(C.lang)) pool.push('step');       // only where there is something to step through
      if (any && nextLesson(C)) pool.push('lesson');
      if (any && reviewPool(C).length) pool.push('review');
      if (any && speedPool(C).length >= 8) pool.push('speed');
      const pz = todaysPuzzle(C);
      if (pz && !puzzleSolved(C, pz)) pool.push('puzzle');
      let seed = dayNum() * 7 + 3;
      const pick = () => { seed = (seed * 9301 + 49297) % 233280; return pool.splice(seed % pool.length, 1)[0]; };
      S.q = { d: k, ids: ['xp', pick(), pick()], p: {}, won: 0 };
    }
    return S.q;
  }
  const questNow = id => id === 'xp' ? todayXp() : (quests().p[id] || 0);
  const questDone = id => questNow(id) >= QUESTS[id].need();
  const bump = (id, n, isMax) => { const q = quests(); if (q.ids.indexOf(id) >= 0) q.p[id] = isMax ? Math.max(q.p[id] || 0, n) : (q.p[id] || 0) + n; };
  const questSnap = () => quests().ids.filter(questDone);
  function questSettle(before) {
    const q = quests(), after = q.ids.filter(questDone);
    const done = after.filter(x => x !== 'xp' && before.indexOf(x) < 0).map(x => QUESTS[x].say());
    let bonus = 0;
    if (after.length === q.ids.length && !q.won) { q.won = 1; bonus = 10; S.days[q.d] = (S.days[q.d] || 0) + bonus; }
    return { done: done, bonus: bonus };
  }
  /* For one-off events outside a lesson, such as a Playground run: record it, save, and say so. */
  function questEvent(id, n, isMax) {
    const before = questSnap(); bump(id, n, isMax);
    const r = questSettle(before);
    if (r.done.length || r.bonus) { save(true); if (!S.calm) toast(r.bonus ? 'All of today’s quests done: +10 XP' : 'Quest done: ' + r.done[0]); renderTop(); }
  }

  /* Blink, the cursor with opinions. */
  const blink = (mood, fit) => { const f = fit === undefined ? S.fit : fit; return '<span class="blink ' + (mood || '') + (f && f !== 'none' ? ' fit-' + f : '') + '" aria-hidden="true"><i></i><i></i><b></b><u></u></span>'; };
  /* What Blink says about the course in hand (the lines are in ext-zzblink.js). The line changes with the day and with each lesson finished, and
     stays the same while a screen is drawn again. 'home' leans on the early lines for the first few lessons, and on the far ones past halfway. */
  function blinkSay(C, kind, k) {
    const B = (typeof LOOP_BLINK !== 'undefined' ? LOOP_BLINK : {})[C.id];
    if (!B) return '';
    const n = doneCount(C), turn = dayNum() + n + (k || 0), from = a => (a && a.length ? a[turn % a.length] : '');
    if (kind === 'first') return B.first || '';
    if (kind !== 'home') return from(B[kind]);
    const extra = n < 4 ? B.early : n * 2 >= C.lessons.length ? B.far : null, half = a => a[(turn >> 1) % a.length];
    return extra && extra.length && turn % 2 === 0 ? half(extra) : B.go && B.go.length ? half(B.go) : '';
  }
  function homeMsg(C, nx) {
    const st = streak(), tx = todayXp(), hour = new Date().getHours(), away = daysAway(), due = dueCount(C), left = quests().ids.filter(x => !questDone(x)).length;
    const form = formSay(), useForm = !!form && (dayNum() + doneCount(C)) % 2 === 0, part = dayPart(hour);
    const say = useForm ? form[0] : blinkSay(C, 'home'), first = blinkSay(C, 'first'), and = t => (say ? t + ' ' + say : t), fresh = nx && !doneCount(C);
    const quiet = () => (say ? [useForm && form[1] === 'kind' ? '' : 'happy', hourSay() + ' ' + say] : ['', 'Ready when you are.']);       // nothing pressing: a word for the hour, then the line
    const dayLine = n => (part === 'midday' ? 'Day ' + n + ' of your streak is waiting. A lunchtime lesson would do it.' : part === 'afternoon' ? 'Day ' + n + ' of your streak is still open. One lesson this afternoon settles it.'
      : part === 'night' ? 'A new day has begun. Day ' + n + ' of your streak starts with one lesson.' : 'Day ' + n + ' of your streak starts with one lesson.');
    const hello = (first ? first + ' ' : '') + 'Tap Start and ' + firstThing() + '.';
    if (note && note.t === 'skip') return ['happy', 'You’ve coded before, so skip what you know. Each unit ends with a checkpoint, and passing it ticks off the whole unit.'];
    if (S.calm) return away < 0 && fresh ? ['', 'I’m Blink. ' + hello] : away >= 3 ? ['happy', 'Welcome back. ' + (due ? 'A quick review will warm you up.' : 'Pick up where you left off.')] : fresh ? ['happy', hello] : due >= 5 ? ['', and(plural(due, 'question') + ' are due for review.')] : nx ? quiet() : ['', 'You’ve finished every lesson here. Reviews keep it fresh.'];
    if (note && note.t === 'froze') return ['happy', 'You missed ' + (note.n === 1 ? 'a day' : note.n + ' days') + ', so I used ' + (note.n === 1 ? 'a streak freeze' : note.n + ' streak freezes') + '. Your ' + note.streak + '-day streak is safe.'];
    if (note && note.t === 'lost') return ['happy', 'Welcome back. Your ' + note.streak + '-day streak has ended, but everything you’ve learned is still here. ' + (due ? 'A quick review will warm you up.' : 'One lesson starts a new one.')];
    if (away < 0 && fresh) return ['', 'I’m Blink. ' + hello];       // the welcome is for a course nobody has started
    if (away >= 3) return ['happy', 'Welcome back. ' + (due ? 'A quick review will warm you up.' : 'Pick up where you left off.')];
    if (fresh && !(tx === 0 && st > 0 && hour >= 18)) return ['happy', hello];      // a course nobody has started gets its welcome, unless the streak is about to go
    if (tx >= S.goal) return ['happy', left ? 'Goal reached. ' + (left === 1 ? 'One quest' : left + ' quests') + ' left if you fancy the bonus.' : 'Goal and quests done. Carry on if you’re enjoying it, or come back tomorrow. Little and often is what makes it stick.'];
    if (tx > 0) return ['', and((S.goal - tx) + ' XP to go for today’s goal.')];
    if (st > 0 && hour >= 18) return ['sad', 'Your ' + st + '-day streak ends at midnight. One lesson keeps it going.'];
    if (st > 0) return ['', and(dayLine(st + 1))];
    if (due >= 5) return ['', and(plural(due, 'question') + ' are due for review.')];
    return nx ? quiet() : ['', 'You’ve finished every lesson here. Reviews keep it fresh.'];
  }

