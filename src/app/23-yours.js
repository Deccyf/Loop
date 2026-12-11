  /* ───────── things of the learner's own ─────────
     A running project (one stage for each unit) and a "Try it for real" card (one for each unit from Level 2 upwards), both ticked off by the learner;
     a search across every lesson and teaching card; a challenge for the week; outfits for Blink; text size and contrast; and a certificate for each level.
     The words for the projects and cards are in ext-zzyours.js and ext-zzyours2.js. */
  ICON.find = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="8.7" cy="8.7" r="5.2" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="m12.8 12.8 4.2 4.2" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>';
  ICON.proj = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3 5.8 10 2.3l7 3.5v8.4l-7 3.5-7-3.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3 5.8 10 9.3l7-3.5M10 9.3v8.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  ICON.real = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="10" rx="1.8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 17h6M10 13.5V17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  ICON.cert = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="7.5" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7.2 11.8 6 18l4-2.2 4 2.2-1.2-6.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';

  const PJ = typeof LOOP_PROJECT === 'object' && LOOP_PROJECT ? LOOP_PROJECT : {}, REAL = typeof LOOP_REAL === 'object' && LOOP_REAL ? LOOP_REAL : {};
  const REAL_FIG = { excel: 'xl-window', tsql: 'ssms-window', g8: 'gh-pr' };          // the drawn map of the real tool, where there is one
  const unitDone = u => u.lessons.every(l => S.done[l.id]);
  const unitById = id => { for (const c of COURSES) { const u = c.units.find(x => x.id === id); if (u) return u; } return null; };
  const levelById = id => { for (const c of COURSES) { const v = c.levels.find(x => x.id === id); if (v) return v; } return null; };
  const pjOf = u => { const p = PJ[u.level.course.id], i = p ? p.stages.findIndex(s => s.unit === u.id) : -1; return i < 0 ? null : { p: p, i: i, s: p.stages[i], full: (1 << p.stages[i].ticks.length) - 1 }; };
  const pjDone = u => { const x = pjOf(u); return !!x && ((S.pj[u.id] || 0) & x.full) === x.full; };
  /* Copying can be refused (an older app view, a locked-down frame), so there is always the text itself to select. */
  function copyText(text, title) {
    const show = () => { const sh = openSheet('<h3>' + esc(title) + '</h3><div class="sh-t"><p>Copying wasn’t allowed here, so select the text and copy it yourself.</p><textarea class="can-ta" readonly rows="6" aria-label="' + esc(title) + '"></textarea></div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>'); const ta = $('.can-ta', sh.el); ta.value = text; try { ta.focus(); ta.select(); } catch (err) { } };
    try { navigator.clipboard.writeText(text).then(() => toast('Copied'), show); } catch (err) { show(); }
  }

  /* ── the two rows that follow a unit's checkpoint on the Learn list ── */
  function yoursRows(u, all, ln, pending) {
    const x = pjOf(u), r = REAL[u.id], wait = 'Opens when this unit is finished';
    const row = (won, attr, icon, b, small) => '<li class="row les cp yours' + (won ? ' won' : '') + (all ? '' : ' wait') + '"><span class="ln">' + ln() + '</span><button type="button" class="les-btn" ' + attr + '="' + u.id + '"><span class="mk">' + icon + '</span><span><b>' + b + '</b><small>' + small + '</small></span></button></li>';
    let h = '';
    if (x && !(pending && pjDone(u))) { const d = pjDone(u), of = 'stage ' + (x.i + 1) + ' of ' + x.p.stages.length; h += row(d, 'data-pj', ICON.proj, 'Your project: ' + esc(x.s.title), d ? 'Ticked off, ' + of : all ? esc(x.p.name) + ', ' + of : wait); }
    if (r && !(pending && S.real[u.id])) { const d = !!S.real[u.id]; h += row(d, 'data-real', ICON.real, 'Try it for real: ' + esc(r[0]), d ? 'Done, on your own computer' : all ? 'On your own computer. Not marked.' : wait); }
    return h;
  }
  const ticksHtml = (u, x) => '<ul class="ticks">' + x.s.ticks.map((t, i) => { const on = !!((S.pj[u.id] || 0) & (1 << i)); return '<li><button type="button" class="tick" data-tick="' + i + '" data-u="' + u.id + '" aria-pressed="' + on + '"><span class="mk">' + (on ? ICON.check : '') + '</span><span>' + inline(t) + '</span></button></li>'; }).join('') + '</ul>';
  function tickTap(e) {                 // shared by the stage's sheet and the card in the Playground
    const b = e.target.closest('[data-tick]'); if (!b) return false;
    const u = unitById(b.dataset.u), x = u && pjOf(u); if (!x) return true;
    const was = pjDone(u), bit = 1 << +b.dataset.tick;
    S.pj[u.id] = ((S.pj[u.id] || 0) ^ bit) & x.full; save(true);
    const on = !!(S.pj[u.id] & bit); b.setAttribute('aria-pressed', on); $('.mk', b).innerHTML = on ? ICON.check : '';
    if (!was && pjDone(u)) { SND.ok(); toast(x.i + 1 === x.p.stages.length ? 'That’s the whole project done' : 'Stage ' + (x.i + 1) + ' ticked off'); }
    return true;
  }
  const homeAgain = () => { if (view === 'home') { const y = main.scrollTop; go('home'); main.scrollTop = y; } };
  function projectSheet(u) {
    const x = pjOf(u); if (!x) return;
    const C = u.level.course, tag = '<p class="tag">Your project, stage ' + (x.i + 1) + ' of ' + x.p.stages.length + '</p><h3>' + esc(x.s.title) + '</h3>', paper = /^On paper/.test(x.s.brief);
    if (!unitDone(u)) {
      openSheet(tag + '<div class="sh-t"><p>' + esc(x.p.name) + ' is a project of your own, which grows as the course goes on. This stage uses what Unit ' + (C.units.indexOf(u) + 1) + ' teaches, so it opens when the unit is finished.</p></div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
      return;
    }
    const sh = openSheet(tag + '<div class="sh-t"><p class="pj-what"><b>' + esc(x.p.name) + '.</b> ' + esc(x.p.what) + '</p><p>' + inline(x.s.brief) + '</p></div>' + ticksHtml(u, x) +
      '<p class="muted pj-note">Nothing here is marked. Tick each one off when your own ' + (paper ? 'notes cover it' : 'work does it') + '.</p>' +
      '<div class="acts"><button type="button" class="key k2' + (paper ? ' wide' : '') + '" data-close>Close</button>' + (paper ? '' : '<button type="button" class="key wide" data-play><span>Open the Playground</span></button>') + '</div>');
    sh.onClose = homeAgain;
    sh.el.onclick = e => {
      if (tickTap(e) || !e.target.closest('[data-play]')) return;
      sh.onClose = null; sh.close();
      if (PG[C.lang]) { S.pgLang = C.lang; save(false); }
      go('play');
    };
  }
  /* The stage in hand, shown above the Playground's editor: the first one that is open and not yet ticked off. */
  function pjCard(lang) {
    const C = cur().lang === lang ? cur() : canon(lang), p = C && PJ[C.id]; if (!p) return '';
    const u = C.units.find(v => { const x = pjOf(v); return x && unitDone(v) && !pjDone(v); }), x = u && pjOf(u);
    if (!x || /^On paper/.test(x.s.brief)) return '';
    return '<details class="op-fold pj-card"><summary><span>Your project: ' + esc(x.s.title) + '</span><em class="op-count">stage ' + (x.i + 1) + ' of ' + p.stages.length + '</em></summary><div class="prose"><p>' + inline(x.s.brief) + '</p></div>' + ticksHtml(u, x) + '</details>';
  }
  function realSheet(u) {
    const r = REAL[u.id]; if (!r) return;
    const C = u.level.course, fig = REAL_FIG[u.id] || REAL_FIG[C.id], tag = '<p class="tag">Try it for real</p><h3>' + esc(r[0]) + '</h3>';
    if (!unitDone(u)) {
      openSheet(tag + '<div class="sh-t"><p>A short job to do with the real tool, on your own computer. It uses what Unit ' + (C.units.indexOf(u) + 1) + ' teaches, so it opens when the unit is finished.</p></div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
      return;
    }
    const draw = () => tag + '<div class="sh-t"><p>' + inline(r[1]) + '</p>' + (fig ? figHtml(fig) : '') + '<p class="muted">This happens outside the app, so Loop can’t check it. Tick it off yourself when it’s done.</p></div>' +
      '<div class="acts"><button type="button" class="key k2" data-close>Close</button><button type="button" class="key wide" data-did aria-pressed="' + !!S.real[u.id] + '"><span>' + (S.real[u.id] ? 'Done. Untick it' : 'I’ve done it') + '</span></button></div>';
    const sh = openSheet(draw());
    sh.onClose = homeAgain;
    sh.el.onclick = e => {
      if (!e.target.closest('[data-did]')) return;
      if (S.real[u.id]) delete S.real[u.id]; else { S.real[u.id] = 1; SND.ok(); }
      save(true);
      if (S.real[u.id]) { sh.close(); toast('Ticked off'); } else { sh.el.innerHTML = draw(); const h = $('h3', sh.el); if (h) h.setAttribute('aria-level', '2'); }
    };
  }

  /* ── search: every lesson and every teaching card, in every course ── */
  let FIND = null, findQ = '';
  function findAll() {
    if (FIND) return FIND;
    FIND = [];
    COURSES.forEach(c => c.lessons.forEach(l => {
      FIND.push({ l: l, i: -1, t: (l.title + ' ' + (l.blurb || '')).toLowerCase() });
      l.steps.forEach((s, i) => { if (s.t === 'learn' && s.h) FIND.push({ l: l, i: i, t: (s.h + ' ' + (s.md || '') + ' ' + (s.code || '')).toLowerCase() }); });
    }));
    return FIND;
  }
  const findWords = q => q.toLowerCase().split(/\s+/).filter(w => w.length > 1);
  function findRun(q) {
    const words = findWords(q), C = cur(); if (!words.length) return null;
    const hits = [];
    findAll().forEach((x, n) => {
      if (!words.every(w => x.t.indexOf(w) >= 0)) return;
      const head = (x.i < 0 ? x.l.title : x.l.steps[x.i].h).toLowerCase();
      hits.push({ x: x, n: n, score: (x.l.course === C ? 4 : 0) + (words.every(w => head.indexOf(w) >= 0) ? 3 : 0) + (S.done[x.l.id] ? 1 : 0) });
    });
    return hits.sort((a, b) => b.score - a.score || a.n - b.n).map(h => h.x);
  }
  const findSnip = (md, words) => {
    const flat = String(md || '').replace(/`/g, '').replace(/\s+/g, ' ').trim(), low = flat.toLowerCase();
    let p = -1; words.some(w => (p = low.indexOf(w)) >= 0);
    const from = p > 44 ? flat.indexOf(' ', p - 44) + 1 : 0, cut = flat.slice(from, from + 100);
    return (from ? '…' : '') + cut.trim() + (from + 100 < flat.length ? '…' : '');
  };
  function searchSheet() {
    const sh = openSheet('<h3>Search</h3><div class="find-row"><input type="search" class="find-in" placeholder="A word or two, such as loop or join" aria-label="Search every lesson and teaching card" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></div>' +
      '<p class="muted find-n" role="status"></p><div class="find-out"></div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
    sh.el.classList.add('tall');
    const inp = $('.find-in', sh.el), out = $('.find-out', sh.el), cnt = $('.find-n', sh.el);
    let shown = [], t = 0;
    const draw = () => {
      const q = inp.value.trim(), all = findRun(q), words = findWords(q);
      findQ = inp.value; shown = [];
      if (!all) { cnt.textContent = 'It looks through every lesson and teaching card, in every course.'; out.innerHTML = ''; return; }
      const les = all.filter(x => x.i < 0), cards = all.filter(x => x.i >= 0), a = les.slice(0, 10), b = cards.slice(0, 30);
      cnt.textContent = all.length ? plural(les.length, 'lesson') + ' and ' + plural(cards.length, 'teaching card') + (les.length > a.length || cards.length > b.length ? '. The closest are shown.' : '.') : 'Nothing found. Try one word, or a shorter one.';
      const btn = x => { shown.push(x); const l = x.l, c = x.i < 0 ? null : l.steps[x.i]; return '<button type="button" class="nrow" data-hit="' + (shown.length - 1) + '"><b>' + esc(c ? c.h : l.title) + '</b><small>' + esc(l.course.name) + (c ? ': ' + esc(l.title) : ', Unit ' + (l.course.units.indexOf(l.unit) + 1)) + '</small><small class="snip-t">' + esc(c ? findSnip(c.md, words) : l.blurb || '') + '</small></button>'; };
      out.innerHTML = (a.length ? '<p class="tag">Lessons</p>' + a.map(btn).join('') : '') + (b.length ? '<p class="tag">Teaching cards</p>' + b.map(btn).join('') : '');
      sh.el.scrollTop = 0;
    };
    inp.oninput = () => { clearTimeout(t); t = setTimeout(draw, 140); };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); draw(); } };
    out.onclick = e => { const b = e.target.closest('[data-hit]'); if (b && shown[+b.dataset.hit]) findShow(shown[+b.dataset.hit]); };
    inp.value = findQ; draw();
    try { inp.focus({ preventScroll: true }); } catch (e) { }
  }
  function findShow(x) {
    const l = x.l, C = l.course, lang = C.lang, c = x.i < 0 ? null : l.steps[x.i], can = unlocked(l);
    const x0 = '<button type="button" class="sh-x" data-close aria-label="Close">' + ICON.x + '</button></div>';
    const body = c ? '<div class="sh-head"><p class="tag">' + esc(C.name) + ': ' + esc(l.title) + '</p>' + x0 + '<h3>' + esc(c.h) + '</h3><div class="sh-t lb"><div class="prose">' + rich(c.md || '') + '</div>' + (c.fig ? figHtml(c.fig) : '') +
        (c.code ? '<div class="code lines" tabindex="0" role="group" aria-label="Example code">' + codeLines(c.code, lang) + '</div>' : '') + (lang === 'xl' && c.code && c.sheet ? '<div class="xl-host lb-xl"></div>' : '') + '</div>'
      : '<div class="sh-head"><p class="tag">' + esc(C.name) + ', Unit ' + (C.units.indexOf(l.unit) + 1) + ': ' + esc(l.unit.title) + '</p>' + x0 + '<h3>' + esc(l.title) + '</h3><div class="sh-t"><p>' + esc(l.blurb || '') + '</p><p class="muted">' + (S.done[l.id] ? 'You’ve finished this lesson.' : can ? 'This lesson is open to you.' : 'You haven’t reached this lesson yet.') + '</p></div>';
    const start = !c && can;
    const sh = openSheet(body + '<div class="acts"><button type="button" class="key k2" data-back>Results</button><button type="button" class="key wide" data-goto><span>' + (start ? (S.done[l.id] ? 'Do it again' : 'Start the lesson') : 'Show it in the course') + '</span></button></div>');
    const xh = $('.lb-xl', sh.el); if (xh) xlExample(xh, c, true);
    sh.el.onclick = e => {
      if (e.target.closest('[data-back]')) { searchSheet(); return; }
      if (!e.target.closest('[data-goto]')) return;
      sh.close();
      if (C.id !== S.course) { S.course = C.id; save(true); }
      if (start) { startLesson(l); return; }
      openUnits[l.unit.level.id] = true; openUnits[l.unit.id] = true; go('home');
      const row = $('.les-btn[data-id="' + l.id + '"]', main);
      if (row) { try { row.scrollIntoView({ block: 'center' }); row.focus({ preventScroll: true }); } catch (err) { } row.closest('.row').classList.add('flash'); }
    };
  }

  /* ── the week's challenge: one target, Monday to Sunday, sized to the daily goal ── */
  const monday = () => { const now = new Date(); return addDays(now, -((now.getDay() + 6) % 7)); };
  function weekly() {
    const now = new Date(), dow = (now.getDay() + 6) % 7, mon = monday(), wk = dkey(mon);
    if (!S.wk || S.wk.w !== wk) S.wk = { w: wk, n: 0 };
    let xp = 0, days = 0;
    for (let i = 0; i <= dow; i++) { const v = S.days[dkey(addDays(mon, i))] || 0; xp += v; if (v > 0) days++; }
    const size = S.goal >= 40 ? 2 : S.goal >= 20 ? 1 : 0, kind = ['days', 'xp', 'lessons'][Math.floor(LG.dayNum(mon) / 7) % 3];
    const need = kind === 'days' ? [3, 4, 5][size] : kind === 'xp' ? S.goal * 5 : [4, 6, 10][size];
    const got = kind === 'days' ? days : kind === 'xp' ? xp : S.wk.n;
    return { kind: kind, need: need, got: Math.min(got, need), done: got >= need, xp: xp, days: days, n: S.wk.n, left: 6 - dow,
      say: kind === 'days' ? 'Practise on ' + need + ' days this week' : kind === 'xp' ? 'Earn ' + need + ' XP this week' : 'Finish ' + need + ' lessons this week' };
  }
  function weeklyHtml() {
    if (S.calm) return '';
    const w = weekly();
    return '<div class="d-mile d-chal' + (w.done ? ' done' : '') + '"><p class="d-ml">This week’s challenge</p><b>' + w.say + '</b><span class="bar" role="img" aria-label="' + w.got + ' of ' + w.need + '"><i style="width:' + Math.round(w.got / w.need * 100) + '%"></i></span>' +
      '<small>' + (w.done ? 'Done. A new one starts on Monday.' : w.got + ' of ' + w.need + ' so far. ' + (w.left ? plural(w.left, 'day') + ' left after today.' : 'Today is the last day.')) + '</small>' +
      (w.done ? '<button type="button" class="key sm k2" data-wcard>See your result card</button>' : '') + '</div>';
  }
  function weekCard() {
    const w = weekly(), when = monday().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }), st = streak(), share = PWA && typeof navigator.share === 'function';
    const text = 'Loop, week of ' + when + ': challenge done (' + w.say.replace(' this week', '').toLowerCase() + '). ' + w.xp + ' XP across ' + plural(w.days, 'day') + (w.n ? ', ' + plural(w.n, 'lesson') + ' finished' : '') + (st > 1 ? ', and a ' + st + '-day streak' : '') + '.';
    const fact = (n, word) => '<div><b>' + n + '</b><span>' + word + '</span></div>';
    const sh = openSheet('<h3 class="sr">Your result card</h3><div class="wcard hero"><div class="wc-top"><span class="brand" aria-hidden="true">loop<i></i></span><span class="wc-when">Week of ' + when + '</span></div>' +
      '<div class="wc-mid">' + blink('happy') + '<div><p class="wc-h">Challenge done</p><p class="wc-say">' + w.say.replace(' this week', '') + '</p></div></div>' +
      '<div class="wc-facts">' + fact(w.xp, 'XP') + fact(w.days, w.days === 1 ? 'day' : 'days') + fact(w.n, w.n === 1 ? 'lesson' : 'lessons') + fact(st, 'day streak') + '</div></div>' +
      '<p class="muted wc-note">Copy it as a line of text to send to someone' + (share ? ', or share it' : '') + '.</p>' +
      '<div class="acts"><button type="button" class="key k2" data-close>Close</button>' + (share ? '<button type="button" class="key k2" data-share>Share</button>' : '') + '<button type="button" class="key wide" data-copy><span>Copy as text</span></button></div>');
    sh.el.onclick = e => {
      if (e.target.closest('[data-copy]')) copyText(text, 'Your week');
      else if (e.target.closest('[data-share]')) { try { navigator.share({ text: text }).catch(() => { }); } catch (err) { } }
    };
  }

  /* ── Blink's outfits: earned by finishing lessons, and worn everywhere Blink appears ── */
  const FITS = [
    { id: 'none', name: 'None', how: '', ok: () => true },
    { id: 'cap', name: 'Cap', how: 'After 5 lessons', ok: n => n >= 5 },
    { id: 'specs', name: 'Glasses', how: 'After 15 lessons', ok: n => n >= 15 },
    { id: 'bow', name: 'Bow tie', how: 'Finish a level', ok: () => COURSES.some(c => c.levels.some(levelDone)) },
    { id: 'crown', name: 'Crown', how: 'After 50 lessons', ok: n => n >= 50 }
  ];
  const fitsOpen = () => { const n = ALL.filter(l => S.done[l.id]).length; return FITS.filter(f => f.ok(n)).map(f => f.id); };
  const fitsHtml = () => { const open = fitsOpen(); return '<div class="fits">' + FITS.map(f => { const ok = open.indexOf(f.id) >= 0; return '<button type="button" class="fit" data-fit="' + f.id + '"' + (ok ? '' : ' disabled') + ' aria-pressed="' + ((S.fit || 'none') === f.id) + '">' + blink('', f.id) + '<span>' + f.name + '</span><small>' + (ok ? (f.how ? 'Unlocked' : 'As it comes') : f.how) + '</small></button>'; }).join('') + '</div>'; };

  /* ── text size and contrast ──
     The size is a zoom on the whole app. It is held back on a narrow screen, so that the page is never laid out narrower than 320 pixels, the narrowest width the layout is checked at. */
  const SIZES = [1, 1.1, 1.2];
  let ZOOM = 1;
  function applyLook() {
    const de = document.documentElement, z = Math.max(1, Math.min(SIZES[S.size] || 1, window.innerWidth / 320));
    ZOOM = Math.round(z * 100) / 100;
    if (ZOOM > 1) de.style.setProperty('--zoom', ZOOM); else de.style.removeProperty('--zoom');
    if (S.hc) de.dataset.hc = '1'; else delete de.dataset.hc;
  }
  const sizeHeld = () => (SIZES[S.size] || 1) > ZOOM + 0.005;

  /* ── a certificate for each level finished ── */
  function certSheet(v) {
    if (!v || !levelDone(v)) return;
    const C = v.course, builds = v.lessons.filter(l => l.build).length, tasks = v.lessons.reduce((n, l) => n + l.steps.filter(s => s.t === 'code' || s.t === 'fix').length, 0);
    const d = Math.max.apply(null, v.lessons.map(l => (S.done[l.id] && S.done[l.id].d) || 0)), when = d ? addDays(new Date(), d - dayNum()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const facts = plural(v.lessons.length, 'lesson') + ', ' + plural(tasks, 'checked task') + (builds ? ' and ' + plural(builds, 'build') : ''), units = v.units.map(u => u.title);
    const sh = openSheet('<h3 class="sr">Certificate</h3><div class="cert"><p class="cert-k">Certificate of completion</p>' +
      '<label class="cert-name"><span class="sr">Your name, as it should appear</span><input type="text" maxlength="40" placeholder="Your name" autocomplete="name" spellcheck="false"></label>' +
      '<p class="cert-s">has finished</p><p class="cert-h">Level ' + v.n + ', ' + esc(v.name) + '</p><p class="cert-s">of the ' + esc(C.name) + ' course on Loop</p>' +
      '<p class="cert-f">' + facts + '</p><p class="cert-u">' + units.map(esc).join(' · ') + '</p>' +
      '<div class="cert-b">' + blink('happy') + '<span>' + (when ? esc(when) : 'loop') + '</span></div></div>' +
      '<p class="muted cert-note">This records what you finished in Loop. It isn’t a formal qualification.</p>' +
      '<div class="acts"><button type="button" class="key k2" data-close>Close</button>' + (PWA ? '<button type="button" class="key k2" data-print>Print</button>' : '') + '<button type="button" class="key wide" data-copy><span>Copy the details</span></button></div>');
    const inp = $('.cert-name input', sh.el); inp.value = S.name || '';
    let t = 0;
    inp.oninput = () => { S.name = inp.value.slice(0, 40); clearTimeout(t); t = setTimeout(() => save(false), 500); };
    sh.onClose = () => { clearTimeout(t); save(false); };
    sh.el.onclick = e => {
      if (e.target.closest('[data-copy]')) copyText('Certificate of completion: ' + ((S.name || '').trim() || 'The holder') + ' has finished Level ' + v.n + ', ' + v.name + ', of the ' + C.name + ' course on Loop' + (when ? ', on ' + when : '') + '. ' + facts + '. Units: ' + units.join('; ') + '.', 'Your certificate');
      else if (e.target.closest('[data-print]')) {
        const de = document.documentElement, off = () => { de.classList.remove('print-cert'); window.removeEventListener('afterprint', off); };
        de.classList.add('print-cert'); window.addEventListener('afterprint', off);
        setTimeout(() => { try { window.print(); } catch (err) { off(); } }, 60);
      }
    };
  }

  /* ───────── picture credits ───────── */
  function creditsSheet() {
    const L = typeof LOOP_PHOTO_CREDITS !== 'undefined' ? LOOP_PHOTO_CREDITS : [], U = typeof LOOP_PHOTO_LIC !== 'undefined' ? LOOP_PHOTO_LIC : {};
    const out = (href, text) => '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(text) + '</a>';
    openSheet('<h3>Picture credits</h3><div class="sh-t credits"><p>Nine photographs are from the ' + out('https://wordpress.org/photos/', 'WordPress Photo Directory') + ', where every picture is given to the public domain (' + out(U['CC0 1.0'] || '#', 'CC0 1.0') + ').</p>' +
      '<p>' + (['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'][L.length] || L.length) + ' are from Wikimedia Commons. Each name leads to the picture’s own page, which names its author.</p><ul>' +
      L.map(c => '<li>' + out(c.page, c.what) + (c.who ? ', by ' + esc(c.who) : '') + ', ' + out(U[c.lic] || '#', c.lic) + '. Here it is ' + esc(c.did) + '.</li>').join('') + '</ul>' +
      '<p>Those under a CC BY-SA licence are offered here, as changed, under that same licence.</p></div>' +
      '<div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
  }
