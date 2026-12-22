  /* ───────── more of Blink: the hour, how the lessons are going, and an opening screen ─────────
     HOURS has lines for each part of the day. formSay() reads S.rec, the accuracy of the last dozen lessons, and returns a sentence and a mood when the
     run is worth a remark. noteForm() records a lesson and returns a sentence for its result screen. helloScreen() is the opening screen.
     Nothing here mentions streaks or XP except the facts row of the opening screen, which calm mode leaves out. */
  const dayPart = h => (h < 5 ? 'night' : h < 8 ? 'early' : h < 12 ? 'morning' : h < 14 ? 'midday' : h < 18 ? 'afternoon' : h < 22 ? 'evening' : 'night');
  const HOURS = {
    early: ['Up before the day gets going. It’s the quietest time to learn.', 'An early start. This is when a new idea goes in easiest.', 'First thing, before anything else gets in the way.'],
    morning: ['Good morning. A lesson now, and the day starts with a win.', 'Morning is a good time for something new.', 'A fresh head and a new lesson go well together.'],
    midday: ['A lunchtime lesson fits nicely.', 'Ten minutes in the middle of the day is plenty.', 'A break from the day’s work, with a bit of code in it.'],
    afternoon: ['An afternoon lesson beats an afternoon slump.', 'A good time to practise what’s already half learned.', 'One lesson, and the afternoon has something to show for it.'],
    evening: ['Good evening. One lesson before the day is done.', 'The day’s work is over. This part is for you.', 'An evening lesson, at your own pace.'],
    night: ['The quiet hours. Nothing to interrupt you.', 'A late one. Night owls learn too.', 'Still at it? Good. It’s peaceful at this hour.']
  };
  const hourSay = k => { const a = HOURS[dayPart(new Date().getHours())]; return a[(dayNum() + (k || 0)) % a.length]; };
  /* [sentence, mood] about the last few lessons, or null when there is nothing worth saying */
  function formSay() {
    const r = (S.rec || []).slice(-5), n = r.length;
    if (n < 2) return null;
    const last = r[n - 1][0], prev = r[n - 2][0], avg = r.reduce((t, x) => t + x[0], 0) / n;
    let clean = 0; for (let i = n - 1; i >= 0 && r[i][0] === 100; i--) clean++;
    if (clean >= 3) return [(clean >= 5 ? 'Five' : clean === 4 ? 'Four' : 'Three') + ' lessons in a row without a mistake. You’re flying.', 'happy'];
    if (clean === 2) return ['Two clean lessons running. A third would make it a habit.', 'happy'];
    if (last === 100) return ['No mistakes last time. That one has gone in.', 'happy'];
    if (n >= 3 && avg < 60) return ['The last few were hard going. That’s what learning feels like, and the reviews will bring them back.', 'kind'];
    if (last < 60 && prev >= 80) return ['Last time was a struggle. One hard lesson doesn’t undo the good ones before it.', 'kind'];
    if (last - prev >= 20) return ['Better than the time before. It’s starting to stick.', 'happy'];
    if (n >= 3 && avg >= 85) return ['About nine answers in ten right lately. That’s just where it should be.', 'happy'];
    return null;
  }
  /* Records how a lesson went, and returns a sentence for its result screen when the run of results is worth a remark ('' otherwise). */
  function noteForm(acc) {
    const prev = S.rec && S.rec.length ? S.rec[S.rec.length - 1][0] : null;
    S.rec = (S.rec || []).concat([[acc, dayNum()]]).slice(-12);
    let clean = 0; for (let i = S.rec.length - 1; i >= 0 && S.rec[i][0] === 100; i--) clean++;
    if (clean === 3) return 'That’s three clean lessons in a row.';
    if (clean === 5) return 'Five clean lessons in a row. That’s rare.';
    if (clean === 10) return 'Ten in a row without a mistake. Remarkable.';
    if (prev === null) return '';
    if (acc === 100 && prev < 70) return 'After a hard one, a clean one. That’s how it goes.';
    if (acc < 100 && acc - prev >= 25) return 'A good step up from last time.';
    if (acc < 50 && prev < 50) return 'Two hard ones running, and you finished both. That counts.';
    return '';
  }
  /* Blink in the feedback panel: a nod for a right answer, wide eyes on a long run, a shake of the head for a miss, and a kinder face for a second miss running. */
  function fbBlink(ok) {
    if (!L) return '';
    L.bad = ok ? 0 : (L.bad || 0) + 1;
    if (ok && !S.calm && L.combo && L.combo % 5 === 0 && L.hopped !== L.combo) moveSound('hop', .28);      // five in a row, ten in a row: heard after the chime
    L.hopped = L.combo;
    const mood = ok ? (!S.calm && L.combo >= 5 ? 'wow hop' : 'happy nod') : L.bad >= 2 ? 'kind nod' : 'oops no';
    return '<span class="fb-b">' + blink(mood, 'none') + '</span>';
  }
  const RECOVER = ['Got there', 'That’s it now', 'Now it’s right', 'Worked it out'];

  /* ───────── the opening screen ─────────
     Blink says hello when Loop is opened: a greeting for the hour, a word on how things stand, and the next lesson a tap away. It is for someone with
     a history: once in a browser session and once in three hours at most, and never on top of the first-run welcome. After three days away Blink is found
     asleep, and wakes. Settings choose: every time Loop is opened (S.hialways), now and then (the rule above), or off (S.nohello). Test scripts set
     the session mark to "never". */
  const helloMode = () => S.nohello ? 'off' : S.hialways ? 'always' : 'hours';
  const HELLO_GAP = 3 * 3600 * 1000;
  function helloDue(back) {
    if (S.nohello || !S.ob || (view !== 'home' && view !== 'dash') || !$('#sheet').hidden) return false;       // someone with a history lands on the dashboard
    if (!Object.keys(S.done).length && !Object.keys(S.days).length) return false;
    let mark = null;
    try { mark = sessionStorage.getItem('loop.hi'); } catch (e) { /* no session storage here: the three-hour rule still holds */ }
    if (mark === 'never') return false;
    if (S.hialways && !back) return true;                 // every time Loop is opened; back to an open Loop, after three hours as before
    if (mark && !back) return false;
    return Date.now() - (S.hi || 0) > HELLO_GAP;
  }
  function greeting() {
    const part = dayPart(new Date().getHours()), who = S.name ? esc(S.name.trim().split(/\s+/)[0]) : '';
    if (part === 'night') return who ? 'Still up, ' + who + '?' : 'Hello, night owl';
    return (part === 'early' || part === 'morning' ? 'Good morning' : part === 'midday' || part === 'afternoon' ? 'Good afternoon' : 'Good evening') + (who ? ', ' + who : '');
  }
  function helloScreen() {
    const C = cur(), nx = nextLesson(C), st = streak(), tx = todayXp(), due = dueCount(C), form = formSay(), asleep = daysAway() >= 3;
    const head = greeting();
    const say = asleep ? 'I nodded off while you were away. Everything you learned is still here' + (due ? ', and a short review will bring it back.' : '.') : form ? form[0] : hourSay();
    const facts = [];
    if (!S.calm) { if (st) facts.push('<b>' + st + '</b>-day streak' + (tx > 0 ? ', safe for today' : '')); facts.push('<b>' + tx + '</b> of ' + S.goal + ' XP today'); }
    if (due) facts.push('<b>' + due + '</b> to review');
    const mood = asleep ? 'sleepy' : form && form[1] === 'kind' ? 'kind' : 'happy wave';
    const sh = openSheet('<div class="hl"><div class="hl-b' + (asleep ? '' : ' peek') + '">' + blink(mood) + '</div><h3 class="hl-h">' + head + '</h3><p class="hl-say">' + esc(say) + '</p>' +
      (facts.length ? '<ul class="hl-facts">' + facts.map(f => '<li>' + f + '</li>').join('') + '</ul>' : '') +
      '<p class="hl-next">' + (nx ? 'Next in ' + esc(C.name) + ': <b>' + esc(nx.title) + '</b>' : 'Every lesson in ' + esc(C.name) + ' is done. Reviews keep it fresh.') + '</p>' +
      '<div class="hl-acts"><button type="button" class="key wide" data-next><span>' + (nx ? 'Start the lesson' : 'Open Loop') + '</span></button>' + (nx ? '<button type="button" class="linkish plain" data-close>Look around first</button>' : '') + '</div></div>');
    sh.el.classList.add('hello');
    $('[data-next]', sh.el).onclick = () => { sh.close(); if (nx) startLesson(nx); };
    if (asleep) setTimeout(() => { const b = $('.blink', sh.el); if (b) { b.className = b.className.replace('sleepy', 'happy wake'); moveSound('wake'); } }, 1300);
    else moveSound('wave');
    S.hi = Date.now();
    try { sessionStorage.setItem('loop.hi', '1'); } catch (e) { /* see helloDue */ }
    save(true, true);
    try { $('[data-next]', sh.el).focus({ preventScroll: true }); } catch (e) { }
  }
  const helloAgain = () => { if (sheetNow && sheetNow.el.classList.contains('hello')) { sheetNow.close(); helloScreen(); } };      // what it says has changed since it opened
  const helloMaybe = back => { if (helloDue(back)) helloScreen(); };
