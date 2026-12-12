/* Loop, the app itself: everything the learner sees and touches.
   Kept as parts in src/app, which join.js puts together, in name order, as app.js. Make changes in the parts. */
(function () {
  'use strict';
  setTimeout(() => { const sp = document.getElementById('splash'); if (sp) sp.remove(); }, 9000);      // the splash never outstays a failed start
  const K = CORE, esc = K.esc, hl = K.hl;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const app = $('#app'), topEl = $('#top'), main = $('#main'), foot = $('#foot'), nav = $('#nav');

  /* Loop's own icons: one set, drawn on a 24-unit grid with a 2-unit stroke, round ends and round corners, outlines only (Run's
     triangle is the one solid). The four in 23-yours.js (search, project, real tool, certificate) are drawn the same way. */
  const ico = (body, size, cls) => '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  const ICON = {
    home: ico('<path d="M3.5 10.8 12 4l8.5 6.8"/><path d="M5.8 9.2v10a1.3 1.3 0 0 0 1.3 1.3H10v-5.3h4v5.3h2.9a1.3 1.3 0 0 0 1.3-1.3v-10"/>', 20),
    tune: ico('<path d="M4 7.5h8.5M18.5 7.5H20M4 16.5h1.5M11.5 16.5H20"/><circle cx="15.5" cy="7.5" r="2.7"/><circle cx="8.5" cy="16.5" r="2.7"/>', 20),
    chev: ico('<path d="m9.5 6 6 6-6 6"/>', 16),
    brain: ico('<path d="M12 5.6a3.1 3.1 0 0 0-5.9 1 3.1 3.1 0 0 0-1.9 5.4 3.3 3.3 0 0 0 3.5 5.6A2.7 2.7 0 0 0 12 18.8"/><path d="M12 5.6a3.1 3.1 0 0 1 5.9 1 3.1 3.1 0 0 1 1.9 5.4 3.3 3.3 0 0 1-3.5 5.6 2.7 2.7 0 0 1-4.3 1.2"/><path d="M12 5.6v13.2M9 10.5c1 0 1.8.5 2.2 1.3M15 10.5c-1 0-1.8.5-2.2 1.3"/>', 20),
    puzzle: ico('<path d="M5 9h3.3a2.3 2.3 0 1 1 4.4 0H16v3.3a2.3 2.3 0 1 1 0 4.4V20H5z"/>', 20),
    play: ico('<path d="M8 5.6v12.8a.9.9 0 0 0 1.4.8l10-6.4a.9.9 0 0 0 0-1.6l-10-6.4A.9.9 0 0 0 8 5.6z" fill="currentColor"/>', 16),
    check: ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 20),
    lock: ico('<rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><path d="M12 14.5v2"/>', 18),
    arrow: ico('<path d="M5 12h14M13 6l6 6-6 6"/>', 20),
    flame: ico('<path d="M12 21c3.8 0 6.6-2.6 6.6-6.4 0-4.4-3.2-6.3-4.9-10.6-1.8 1.5-2.9 3.6-2.9 6.1-1.2-.5-2-1.6-2.2-2.9-1.7 1.6-3.2 3.8-3.2 7.4C5.4 18.4 8.2 21 12 21z"/><path d="M12 21c-1.7 0-2.9-1.2-2.9-2.9 0-1.8 1.4-2.7 2.9-4.6 1.5 1.9 2.9 2.8 2.9 4.6 0 1.7-1.2 2.9-2.9 2.9z"/>', 18, 'fl'),
    bolt: ico('<path d="M13.2 2.8 5 13.3h6.3L10.8 21.2 19 10.7h-6.3z"/>', 18),
    x: ico('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', 20),
    back: ico('<path d="M14.5 6l-6 6 6 6"/>', 16),
    fwd: ico('<path d="m9.5 6 6 6-6 6"/>', 16),
    steps: ico('<path d="M5.5 6.3v11.4a.8.8 0 0 0 1.2.7l8.3-5.7a.8.8 0 0 0 0-1.4L6.7 5.6a.8.8 0 0 0-1.2.7z"/><path d="M19 6v12"/>', 16),
    flag: ico('<path d="M5.5 21V4"/><path d="M5.5 4.5h11.8l-2.8 4.2 2.8 4.3H5.5"/>', 18),
    learn: ico('<path d="M12 6.6C10.2 5.2 7.6 4.6 4 4.9v13.7c3.6-.3 6.2.3 8 1.7 1.8-1.4 4.4-2 8-1.7V4.9c-3.6-.3-6.2.3-8 1.7z"/><path d="M12 6.6v13.7"/>', 24),
    review: ico('<path d="M19.6 10.6A7.8 7.8 0 0 0 5.4 7.4"/><path d="M4.4 13.4a7.8 7.8 0 0 0 14.2 3.2"/><path d="M5 3.6v4.2h4.2M19 20.4v-4.2h-4.2"/>', 24),
    code: ico('<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="m7.5 9.5 3 2.5-3 2.5M12.5 15h4"/>', 24),
    stats: ico('<path d="M6 20v-6.5M12 20V5M18 20v-9.5"/>', 24),
    tab: ico('<path d="M4 12h11.5M11.5 8l4 4-4 4M20 6.5v11"/>', 18)
  };

  /* ───────── helpers ───────── */
  // `code` in lesson text, and ``code with a ` in it`` for the few places that need a backtick inside
  const inline = s => esc(s).replace(/``\s?(.+?)\s?``|`([^`]+)`/g, (m, a, b) => '<code class="ic">' + (a !== undefined ? a : b) + '</code>');
  const rich = s => s.split(/\n\n+/).map(p => '<p>' + inline(p) + '</p>').join('');
  const richAI = (s, lang) => s.split(/```(?:\w+)?\n?/).map((p, i) =>
    i % 2 ? '<pre class="code sm">' + hl(p.replace(/\n+$/, ''), lang) + '</pre>'
      : p.trim() ? p.trim().split(/\n\n+/).map(x => '<p>' + inline(x).replace(/\n/g, '<br>') + '</p>').join('') : '').join('');
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  /* The calendar rules (streaks, freezes, review dates, levels) live in logic.js, where they are tested on their own. */
  const LG = LOOP_LOGIC;
  const dkey = d => LG.dkey(d || new Date()), addDays = LG.addDays, dayNum = () => LG.dayNum(new Date());
  /* A code block too wide for the screen scrolls sideways. To be scrolled from a keyboard it has to be somewhere the Tab key can land.
     So does a goal box, which keeps its columns in the terminal courses. */
  const scrollers = root => $$('.code, .goal-box pre', root).forEach(p => { if (p.scrollWidth > p.clientWidth + 1 && !p.hasAttribute('tabindex')) { p.tabIndex = 0; p.setAttribute('role', 'group'); p.setAttribute('aria-label', (p.classList.contains('code') ? 'Code' : 'What it should show') + '. It’s wider than the screen, and scrolls sideways.'); } });
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const coarse = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
  /* One element per line. The indent is drawn as padding, not as spaces, so that a line too long for the screen wraps under its own start (see v22 in the styles). */
  const codeLines = (code, lang) => {
    const raw = String(code).split('\n');
    return hl(code, lang).split('\n').map((l, i) => {
      const n = (/^ */.exec(raw[i] || '') || [''])[0].length, cut = n > 0 && l.slice(0, n) === ' '.repeat(n) && l.length > n;
      return '<div class="cl" data-l="' + (i + 1) + '" style="--in:' + (cut ? n : 0) + '">' + ((cut ? l.slice(n) : l) || ' ') + '</div>';
    }).join('');
  };
  const codeBox = (code, lang) => '<div class="code lines" role="group" aria-label="Code">' + codeLines(code, lang) + '</div>';    // read-only code that wraps on a narrow screen
  const peek = el => { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } };

  let toastT = 0;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
  }

  /* ───────── course illustrations ─────────
     A small picture for each course, drawn for Loop on a 64-unit grid: navy line work (2.5 units, round ends), white and yellow fills, on a
     tile of the course's own tint. They are the same in light and dark, like an app's icon. artTile(course) gives the tile; a course with no
     picture of its own gets the brackets. The tile is decoration (aria-hidden): the course's name is always written beside it. */
  const ART_INK = '#1B2154';
  const ART_TINT = { sky: ['#D6EDFF', '#8FCBFF'], violet: ['#E7E0FF', '#B4A3FF'], coral: ['#FFE1D6', '#FFA88A'], mint: ['#D3F5E5', '#86DDB5'],
    sun: ['#FFF2C9', '#FFCF5C'], rose: ['#FFDDE9', '#FFA3C4'], slate: ['#DCE0F7', '#9AA4E6'] };
  const ART = {
    python: ['sky', '<path d="M18 46c0-7 6-9 14-9s14-3 14-9-5-9-11-9" stroke="#1B2154" stroke-width="10"/><path d="M18 46c0-7 6-9 14-9s14-3 14-9-5-9-11-9" stroke="#FFC83D" stroke-width="5.5"/><circle cx="31" cy="19" r="7.5" fill="#FFC83D" stroke="#1B2154" stroke-width="2.5"/><circle cx="29" cy="17.5" r="1.8" fill="#1B2154" stroke="none"/><path d="M24 20.5h-5M19 20.5l-2.5-2M19 20.5l-2.5 2" stroke-width="2"/><circle cx="18" cy="46" r="2.4" fill="#1B2154" stroke="none"/>'],
    js: ['sun', '<path d="M24 14c-5 0-6 3-6 7v4c0 3-2 5-5 5 3 0 5 2 5 5v4c0 4 1 7 6 7M40 14c5 0 6 3 6 7v4c0 3 2 5 5 5-3 0-5 2-5 5v4c0 4-1 7-6 7" stroke-width="3.2"/><path d="M32 22l2.4 5.6L40 30l-5.6 2.4L32 38l-2.4-5.6L24 30l5.6-2.4z" fill="#fff"/>'],
    sql: ['violet', '<ellipse cx="32" cy="17" rx="15" ry="6" fill="#fff"/><path d="M17 17v30c0 3.3 6.7 6 15 6s15-2.7 15-6V17" fill="#fff"/><path d="M17 27c0 3.3 6.7 6 15 6s15-2.7 15-6M17 37c0 3.3 6.7 6 15 6s15-2.7 15-6"/><path d="M17 37c0 3.3 6.7 6 15 6s15-2.7 15-6v-10c0 3.3-6.7 6-15 6s-15-2.7-15-6z" fill="#FFC83D"/><ellipse cx="32" cy="17" rx="15" ry="6"/>'],
    tsql: ['slate', '<ellipse cx="27" cy="18" rx="13" ry="5.5" fill="#fff"/><path d="M14 18v26c0 3 5.8 5.5 13 5.5S40 47 40 44V18" fill="#fff"/><path d="M14 27c0 3 5.8 5.5 13 5.5S40 30 40 27M14 36c0 3 5.8 5.5 13 5.5"/><ellipse cx="27" cy="18" rx="13" ry="5.5"/><circle cx="44" cy="43" r="9.5" fill="#FFC83D"/><circle cx="44" cy="43" r="3.4" fill="#fff"/><path d="M44 30.5v3M44 52.5v3M31.5 43h3M53.5 43h3M35.2 34.2l2.1 2.1M50.7 49.7l2.1 2.1M35.2 51.8l2.1-2.1M50.7 36.3l2.1-2.1"/>'],
    web: ['coral', '<rect x="10" y="14" width="44" height="36" rx="6" fill="#fff"/><path d="M10 23h44"/><circle cx="16" cy="18.5" r="1.4" fill="#1B2154" stroke="none"/><circle cx="21" cy="18.5" r="1.4" fill="#1B2154" stroke="none"/><circle cx="26" cy="18.5" r="1.4" fill="#1B2154" stroke="none"/><rect x="16" y="28" width="32" height="8" rx="2.5" fill="#FFC83D"/><path d="M17 42h12M17 46h8"/><rect x="35" y="40" width="13" height="7" rx="2" fill="#1B2154" stroke="none"/>'],
    react: ['sky', '<rect x="22" y="9" width="20" height="13" rx="4" fill="#FFC83D"/><rect x="9" y="41" width="18" height="13" rx="4" fill="#fff"/><rect x="37" y="41" width="18" height="13" rx="4" fill="#fff"/><path d="M32 22v8M18 41v-5c0-3 2-6 5-6h18c3 0 5 3 5 6v5"/><path d="M14 47.5h8M42 47.5h8M27 15.5h10" stroke-width="2"/>'],
    next: ['slate', '<rect x="9" y="14" width="22" height="30" rx="4" fill="#fff"/><rect x="33" y="20" width="22" height="30" rx="4" fill="#FFC83D"/><path d="M14 22h12M14 27h9M14 32h11M38 28h12M38 33h8M38 38h10" stroke-width="2"/><path d="M20 50c4 5 10 6 15 3" stroke-width="2.5"/><path d="M33 49.5l2.5 3.5-4 1.5" stroke-width="2.5"/>'],
    cf: ['sun', '<path d="M18 44h28a9 9 0 0 0 1-18 12 12 0 0 0-23-2 10 10 0 0 0-6 20z" fill="#fff"/><path d="M34 24l-7 11h6l-3 9 9-12h-6l3-8z" fill="#FFC83D"/><path d="M13 52h38" stroke-width="2" stroke-dasharray="1 5"/>'],
    excel: ['mint', '<rect x="10" y="12" width="44" height="40" rx="5" fill="#fff"/><path d="M10 22h44M10 32h44M10 42h44M24 12v40M39 12v40"/><rect x="24" y="32" width="15" height="10" fill="#FFC83D"/><rect x="24" y="32" width="15" height="10" stroke-width="3"/><path d="M14.5 17h5M28.5 17h6M43.5 17h6" stroke-width="2"/>'],
    git: ['coral', '<path d="M20 12v40M20 24c0 9 24 4 24 14v2M44 40c0 6-24 2-24 10"/><circle cx="20" cy="14" r="5" fill="#fff"/><circle cx="20" cy="32" r="5" fill="#fff"/><circle cx="44" cy="37" r="5.5" fill="#FFC83D"/><circle cx="20" cy="50" r="5" fill="#fff"/>'],
    linux: ['slate', '<rect x="9" y="13" width="46" height="38" rx="6" fill="#1B2154"/><path d="M9 21h46" stroke="#3B4384"/><circle cx="15" cy="17" r="1.4" fill="#FFC83D" stroke="none"/><circle cx="20" cy="17" r="1.4" fill="#fff" stroke="none"/><circle cx="25" cy="17" r="1.4" fill="#fff" stroke="none"/><path d="M17 29l7 5-7 5" stroke="#FFC83D" stroke-width="3"/><path d="M28 41h12" stroke="#fff" stroke-width="3"/>'],
    net: ['sky', '<path d="M32 22v14M18 44l14-8 14 8"/><circle cx="32" cy="36" r="5.5" fill="#FFC83D"/><circle cx="18" cy="45" r="5.5" fill="#fff"/><circle cx="46" cy="45" r="5.5" fill="#fff"/><rect x="25" y="13" width="14" height="10" rx="3" fill="#fff"/><path d="M23 9.5a13 13 0 0 1 18 0M27 12.5a7 7 0 0 1 10 0" stroke-width="2"/>'],
    sec: ['violet', '<path d="M32 9l18 6v13c0 12-8 20-18 25-10-5-18-13-18-25V15z" fill="#fff"/><path d="M32 9v44" stroke="none"/><path d="M32 14.5l13.5 4.5v9c0 9-6 15.5-13.5 19.5z" fill="#FFC83D" stroke="none"/><path d="M32 9l18 6v13c0 12-8 20-18 25-10-5-18-13-18-25V15z"/><circle cx="32" cy="29" r="4.2" fill="#1B2154" stroke="none"/><path d="M32 31v8" stroke-width="3.5"/>'],
    pc: ['mint', '<path d="M24 12v6M32 12v6M40 12v6M24 46v6M32 46v6M40 46v6M12 24h6M12 32h6M12 40h6M46 24h6M46 32h6M46 40h6"/><rect x="18" y="18" width="28" height="28" rx="5" fill="#fff"/><rect x="25" y="25" width="14" height="14" rx="3" fill="#FFC83D"/><circle cx="22.5" cy="22.5" r="1.3" fill="#1B2154" stroke="none"/>'],
    ai: ['violet', '<path d="M14 22l18-6M14 22l18 10M14 42l18-10M14 42l18 10M32 16l18 16M32 32l18 0M32 48l18-16M14 22l18 26M14 42l18-26" stroke-width="1.8"/><circle cx="14" cy="22" r="4.5" fill="#fff"/><circle cx="14" cy="42" r="4.5" fill="#fff"/><circle cx="32" cy="16" r="4.5" fill="#fff"/><circle cx="32" cy="32" r="4.5" fill="#fff"/><circle cx="32" cy="48" r="4.5" fill="#fff"/><circle cx="50" cy="32" r="5.5" fill="#FFC83D"/><path d="M50 9l1.6 3.4L55 14l-3.4 1.6L50 19l-1.6-3.4L45 14l3.4-1.6z" fill="#fff" stroke-width="1.8"/>'],
    ts: ['sky', '<path d="M12 20h22l12 12-12 12H12z" fill="#fff"/><circle cx="20" cy="32" r="3" fill="#FFC83D"/><path d="M28 30h8M28 35h5" stroke-width="2"/><circle cx="47" cy="20" r="8" fill="#FFC83D"/><path d="M43.3 20.2l2.6 2.6 4.8-5" stroke-width="2.5"/>'],
    lua: ['slate', '<circle cx="28" cy="34" r="16" fill="#fff"/><path d="M38 21.5a12 12 0 1 1-13.5 19.4A14 14 0 0 0 38 21.5z" fill="#FFC83D" stroke="none"/><circle cx="28" cy="34" r="16"/><circle cx="49" cy="15" r="5" fill="#FFC83D"/><path d="M14 12l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1zM52 44l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8z" fill="#fff" stroke-width="1.6"/>'],
    rs: ['coral', '<path d="M20 30l-4-14M44 30l4-14"/><rect x="9" y="30" width="46" height="18" rx="5" fill="#fff"/><circle cx="17" cy="39" r="2.4" fill="#FFC83D" stroke="none"/><circle cx="24" cy="39" r="2.4" fill="#3CCB8A" stroke="none"/><rect x="31" y="35.5" width="6" height="7" rx="1" fill="#1B2154" stroke="none"/><rect x="40" y="35.5" width="6" height="7" rx="1" fill="#1B2154" stroke="none"/><path d="M11 12.5a8 8 0 0 1 10-2M53 12.5a8 8 0 0 0-10-2" stroke-width="2"/>'],
    cw: ['sun', '<path d="M8 25h12M8 39h12M44 32h12"/><path d="M20 18h12a14 14 0 0 1 0 28H20z" fill="#fff"/><circle cx="56" cy="32" r="3.5" fill="#FFC83D"/><path d="M11 20v-4M11 44v-4" stroke-width="2"/><path d="M27 27v10" stroke-width="2.5"/><circle cx="33" cy="32" r="4.5" stroke-width="2.5"/>'],
    el: ['mint', '<path d="M24 41v13M34 41v8h8M42 49l2-3 3 6 3-6 3 6 2-3h4"/><path d="M19 41V27a10 10 0 0 1 20 0v14z" fill="#FFC83D"/><path d="M16 41h26" stroke-width="3"/><path d="M29 18a8 8 0 0 0-5 4" stroke="#fff" stroke-width="2.5"/><path d="M11 18l-4-3M9 30H4M48 18l4-3M50 30h5" stroke-width="2"/>'],
    it: ['rose', '<rect x="9" y="12" width="34" height="26" rx="4" fill="#fff"/><path d="M19 46h14M26 38v8"/><path d="M15 21h12M15 26h8" stroke-width="2"/><path d="M50.5 24.5a7 7 0 0 1-9.4 8.6L32 42.2a3 3 0 0 1-4.2-4.2l9.1-9.1a7 7 0 0 1 8.6-9.4l-4.3 4.3 1.2 3.3 3.3 1.2z" fill="#FFC83D"/>'],
    _: ['slate', '<path d="M24 16c-5 0-6 3-6 7v3c0 3-2 6-5 6 3 0 5 3 5 6v3c0 4 1 7 6 7M40 16c5 0 6 3 6 7v3c0 3 2 6 5 6-3 0-5 3-5 6v3c0 4-1 7-6 7" stroke-width="3.2"/><circle cx="32" cy="32" r="4" fill="#FFC83D"/>']
  };
  const artTile = c => {
    const a = ART[c && c.id] || ART._, t = ART_TINT[a[0]];
    return '<span class="art" style="--a1:' + t[0] + ';--a2:' + t[1] + '" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="' + ART_INK + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' + a[1] + '</svg></span>';
  };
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

  /* ───────── state ───────── */
  const KEY = 'loop.v1';
  const PG = { py: '# Try anything you like here\nname = "world"\nprint(f"Hello, {name}!")\n', js: '// Try anything you like here\nlet name = "world";\nconsole.log(`Hello, ${name}!`);\n',
    lua: '-- Try anything you like here\nlocal name = "world"\nprint("Hello, " .. name .. "!")\n',
    ts: '// Try anything you like here\nlet name: string = "world";\nconsole.log(`Hello, ${name}!`);\n',
    sql: '-- The practice tables are games, studios and sales\nSELECT title, price FROM games\nORDER BY price DESC;\n',
    html: '<style>\n  h1 { color: tomato; }\n</style>\n<h1>Hello!</h1>\n<p>Change me, then press Run.</p>\n',
    tsql: "DECLARE @genre NVARCHAR(50) = 'Puzzle';\n\nSELECT TOP 3 title, price\nFROM games\nWHERE genre = @genre\nORDER BY price DESC;\n",
    cf: '// try: GET /\n// try: GET /hello?name=Ann\n\nexport default {\n  async fetch(request, env) {\n    const url = new URL(request.url);\n    if (url.pathname === "/hello") {\n      const name = url.searchParams.get("name");\n      return Response.json({ message: "Hello " + name });\n    }\n    return new Response("Welcome to " + env.SHOP_NAME);\n  },\n};\n',
    next: '// app/page.js\nimport Link from \'next/link\';\n\nexport default function Home() {\n  return (\n    <main>\n      <h1>Home</h1>\n      <Link href="/about">About</Link>\n    </main>\n  );\n}\n\n// app/about/page.js\nexport default function About() {\n  return <h1>About us</h1>;\n}\n',
    git: 'git init\necho "Hello" > notes.txt\ngit add notes.txt\ngit commit -m "First commit"\ngit log --oneline\n',
    xl: 'A1: Item\nB1: Price\nA2: Tea\nB2: 3\nA3: Jam\nB3: 2\nA4: Total\nB4: =SUM(B2:B3)\n',
    jsx: 'import { useState } from \'react\';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return (\n    <button onClick={() => setCount(count + 1)}>\n      Pressed {count} times\n    </button>\n  );\n}\n' };
  PG.sh = '# A practice Linux machine. Nothing here can harm your phone.\npwd\nls\ncat notes.txt\n';
  PG.net = '# A practice network: this machine, a router and a pretend internet\nip addr\nping -c 2 192.168.1.1\nnslookup loop.example\n';
  PG.sec = '# A practice lab. Everything on this machine is yours to test.\nss -tln\necho -n "password123" | sha256sum\n';
  PG.rs = '! A practice office: a router, two switches and five PCs.\n! Lines starting with ! are notes, as in a real device\'s settings.\nenable\nshow ip interface brief\n';
  PG.cw = '# A circuit: name the inputs, then one line for each gate\ninputs a b\nc = AND a b\ns = XOR a b\n\n# Or write a program for the CPU instead, such as:\n# LOAD x\n# OUT\n# HALT\n# x: DATA 7\n';
  PG.mpy = '# A practice Pico W. Its parts are on these pins:\n# LEDs: green GP13, amber GP14, red GP15\n# button GP16, buzzer GP18\n# light sensor GP26, knob GP27\n# servo GP17, motor driver GP10 and GP11\n# I2C on GP4 (SDA) and GP5 (SCL):\n# sensor 0x18, display 0x3C\n# lamp GP21, LED strip GP22\n# capacitor: GP20 charges, GP28 reads\n# GPS on UART0 (GP0, GP1)\n# Wi-Fi: HomeWiFi (see secrets.py)\nfrom machine import Pin\nimport time\n\nled = Pin(15, Pin.OUT)\nfor i in range(6):\n    led.toggle()\n    time.sleep(0.5)\n';
  PG.win = 'rem A practice Windows PC in a small office.\nrem Lines starting with rem are notes.\nhostname\nipconfig\nping 192.168.1.1\n';
  PG.pc = '# Write a parts list, then press Run to check it\ncpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: matx\n';
  const fresh = () => ({ calm: false, exp: 0, proj: {}, rb: {}, v: 4, days: {}, done: {}, mem: {}, cp: {}, fz: {}, pz: {}, sr: {}, theme: 'classic', frz: 1, frzAt: 0, sg: 0, ob: 0, q: null, goal: 20, sound: true, course: COURSES[0].id, pg: Object.assign({}, PG), pgLang: 'py', at: 0, pj: {}, real: {}, fit: 'none', size: 0, hc: false, name: '', wk: null, rec: [], hi: 0, nohello: false });
  /* Saved data can come back damaged or from an older version, so every part is checked before it's trusted. */
  const plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const tidy = o => {
    const s = Object.assign(fresh(), plain(o) ? o : {});
    if (typeof s.pg === 'string') s.pg = { py: s.pg, js: PG.js };
    if (!s.pg || typeof s.pg !== 'object') s.pg = {};
    Object.keys(PG).forEach(k => { if (typeof s.pg[k] !== 'string') s.pg[k] = PG[k]; });
    if (!BY[s.course]) s.course = COURSES[0].id;
    ['days', 'done', 'mem', 'cp', 'fz', 'pz', 'sr', 'rb'].forEach(k => { if (!plain(s[k])) s[k] = {}; });
    Object.keys(s.days).forEach(k => { const v = +s.days[k]; if (!/^\d{4}-\d\d-\d\d$/.test(k) || !(v > 0)) delete s.days[k]; else s.days[k] = Math.min(5000, Math.round(v)); });
    Object.keys(s.done).forEach(k => { const d = s.done[k]; if (!plain(d)) delete s.done[k]; else { d.n = Math.max(1, +d.n || 1); d.best = Math.max(0, Math.min(100, +d.best || 0)); } });
    Object.keys(s.mem).forEach(k => { const m = s.mem[k]; if (!Array.isArray(m) || !isFinite(m[0]) || !isFinite(m[1])) delete s.mem[k]; else s.mem[k] = [Math.max(0, Math.min(5, Math.round(m[0]))), Math.round(m[1])]; });
    Object.keys(s.cp).forEach(k => { if (!(+s.cp[k] > 0)) delete s.cp[k]; else s.cp[k] = Math.min(100, +s.cp[k]); });
    Object.keys(s.sr).forEach(k => { s.sr[k] = Math.max(0, +s.sr[k] || 0); });
    if (!plain(s.q) || !Array.isArray(s.q.ids) || typeof s.q.d !== 'string') s.q = null; else if (!plain(s.q.p)) s.q.p = {};
    s.goal = [10, 20, 40].indexOf(+s.goal) >= 0 ? +s.goal : 20;
    s.sg = Math.max(0, +s.sg || 0); s.frzAt = +s.frzAt || 0; s.at = +s.at || 0; s.ob = s.ob ? 1 : 0; s.sound = s.sound !== false; s.wrap = s.wrap !== false;
    if (typeof s.theme !== 'string') s.theme = 'classic';
    if (typeof s.pgLang !== 'string' || !PG[s.pgLang]) s.pgLang = 'py';
    s.frz = Math.max(0, Math.min(LG.MAX_FREEZES, +s.frz || 0));
    s.calm = s.calm === true; s.exp = [0, 1, 2].indexOf(+s.exp) >= 0 ? +s.exp : 0;
    if (!plain(s.proj)) s.proj = {};
    Object.keys(s.proj).forEach((k, i) => { if (typeof s.proj[k] !== 'string' || !s.proj[k].trim() || i >= 60) delete s.proj[k]; else s.proj[k] = s.proj[k].slice(0, 20000); });
    ['pj', 'real'].forEach(k => { if (!plain(s[k])) s[k] = {}; Object.keys(s[k]).forEach(u => { const n = Math.round(+s[k][u]); if (!(n > 0) || n > 255) delete s[k][u]; else s[k][u] = n; }); });
    s.fit = ['none', 'cap', 'specs', 'bow', 'crown'].indexOf(s.fit) >= 0 ? s.fit : 'none'; s.size = [0, 1, 2].indexOf(+s.size) >= 0 ? +s.size : 0; s.hc = s.hc === true;
    s.name = typeof s.name === 'string' ? s.name.slice(0, 40) : '';
    s.rec = Array.isArray(s.rec) ? s.rec.filter(r => Array.isArray(r) && isFinite(r[0]) && isFinite(r[1])).slice(-12).map(r => [Math.max(0, Math.min(100, Math.round(r[0]))), Math.round(r[1])]) : [];
    s.hi = Math.max(0, +s.hi || 0); s.nohello = s.nohello === true; s.hialways = s.hialways === true;
    s.script = s.script === true;                            // terminal tasks shown as a script to write and run, not as a terminal
    s.wk = plain(s.wk) && /^\d{4}-\d\d-\d\d$/.test(s.wk.w) ? { w: s.wk.w, n: Math.max(0, Math.min(999, Math.round(+s.wk.n || 0))) } : null;
    s.v = 4;
    return s;
  };
  let S = fresh();
  function loadLocal() { try { const r = localStorage.getItem(KEY); if (r) S = tidy(JSON.parse(r)); } catch (e) { } }
  /* Saving can fail without a sound: a private window, a full disk, a blocked cookie setting. The learner is told once, and settings says so. */
  let saveOk = true, cloudOk = true, saveWarned = false;
  function saveLocal() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; }
    catch (e) { saveOk = false; if (!cloud && !saveWarned && typeof toast === 'function') { saveWarned = true; setTimeout(() => toast('This browser isn’t letting Loop save your progress'), 600); } }
  }

  let cloud = null, cloudBusy = false, cloudDirty = false, touched = false;
  function mergeState(R) {
    R = tidy(R);
    const days = Object.assign({}, R.days);
    Object.keys(S.days).forEach(k => { days[k] = Math.max(days[k] || 0, S.days[k]); });
    const done = Object.assign({}, R.done);
    Object.keys(S.done).forEach(k => {
      const a = S.done[k], b = done[k];
      done[k] = b ? { n: Math.max(a.n || 0, b.n || 0), best: Math.max(a.best || 0, b.best || 0) } : a;
    });
    const mem = Object.assign({}, R.mem);
    Object.keys(S.mem).forEach(k => { if (!mem[k] || S.mem[k][1] > mem[k][1]) mem[k] = S.mem[k]; });
    const cp = Object.assign({}, R.cp);
    Object.keys(S.cp).forEach(k => { cp[k] = Math.max(cp[k] || 0, S.cp[k]); });
    const newer = (R.at || 0) > (S.at || 0) ? R : S, older = newer === R ? S : R;
    const both = (a, b, f) => { const o = Object.assign({}, a); Object.keys(b || {}).forEach(k => { o[k] = k in o ? f(o[k], b[k]) : b[k]; }); return o; };
    S = tidy({ days: days, done: done, mem: mem, cp: cp, fz: Object.assign({}, R.fz, S.fz), pz: Object.assign({}, R.pz, S.pz), pzd: newer.pzd, srd: newer.srd, theme: newer.theme,
      sr: { py: Math.max(R.sr.py || 0, S.sr.py || 0), js: Math.max(R.sr.js || 0, S.sr.js || 0) }, frz: newer.frz, frzAt: newer.frzAt, sg: newer.sg, lost: newer.lost,
      ob: Math.max(R.ob || 0, S.ob || 0), q: newer.q, goal: newer.goal || 20, sound: newer.sound !== false, course: newer.course, pg: newer.pg, pgLang: newer.pgLang, at: Math.max(R.at || 0, S.at || 0),
      /* these used to be dropped here, so a merge with the account's copy switched calm mode off and lost the kept builds */
      calm: newer.calm, exp: newer.exp, wrap: newer.wrap, proj: Object.assign({}, older.proj, newer.proj), rb: both(R.rb, S.rb, Math.max),
      pj: both(R.pj, S.pj, (a, b) => a | b), real: Object.assign({}, R.real, S.real), fit: newer.fit, size: newer.size, hc: newer.hc, name: newer.name || older.name,
      wk: R.wk && S.wk && R.wk.w === S.wk.w ? { w: S.wk.w, n: Math.max(R.wk.n, S.wk.n) } : newer.wk,
      rec: newer.rec, hi: Math.max(R.hi || 0, S.hi || 0), nohello: newer.nohello, hialways: newer.hialways, script: newer.script });
  }
  async function initCloud() {
    try {
      if (!window.claude || !window.claude.use) return;
      const got = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const db = got[0], user = got[1];
      if (!db || !user) return;
      const id = await user.id();
      if (!id) return;
      const ref = db.doc('data/users/' + id + '/progress');
      const snap = await ref.get();
      const before = JSON.stringify([S.days, S.done]);
      let remote = '';
      if (snap.exists) {
        const d = snap.data();
        if (d && d.state) { const R = JSON.parse(JSON.stringify(d.state)); remote = JSON.stringify([R.days || {}, R.done || {}]); mergeState(R); }
      }
      cloud = ref; saveLocal();
      if (obSheet && (S.ob || Object.keys(S.done).length)) { S.ob = 1; obSheet.onClose = null; obSheet.close(); obSheet = null; }
      const now = JSON.stringify([S.days, S.done]);
      applyTheme();
      if ((now !== remote && now !== '[{},{}]') || touched) pushCloud();
      if (view === 'stats' || (now !== before && (view === 'home' || view === 'practice'))) go(view);
    } catch (e) { }
  }
  async function pushCloud() {
    if (!cloud) return;
    if (cloudBusy) { cloudDirty = true; return; }
    cloudBusy = true;
    try { await cloud.set({ v: 4, state: JSON.parse(JSON.stringify(S)), engine: engineTier }); cloudOk = true; } catch (e) { cloudOk = false; }
    cloudBusy = false;
    if (cloudDirty) { cloudDirty = false; pushCloud(); }
  }
  function save(toCloud) { S.at = Date.now(); saveLocal(); if (toCloud) pushCloud(); }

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
    if (r.t === 'froze') { r.keys.forEach(k => { S.fz[k] = 1; }); S.frz -= r.n; note = { t: 'froze', n: r.n, streak: r.streak }; save(true); }
    else { note = { t: 'lost', streak: r.streak }; S.lost = r.key; saveLocal(); }
  }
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
      const pool = any ? ['perfect', 'combo', 'code', 'step', 'play'] : ['lesson', 'combo'];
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

  /* ───────── key colours, unlocked by levelling up ───────── */
  const THEMES = [
    { id: 'classic', name: 'Classic', lvl: 1, key: '#FFC83D' },
    { id: 'sky', name: 'Sky', lvl: 3, key: '#74C7FF', edge: '#2E86C8', band: 'rgba(116, 199, 255, .2)' },
    { id: 'pink', name: 'Bubblegum', lvl: 5, key: '#FF9FD6', edge: '#CC5C9F', band: 'rgba(255, 159, 214, .2)' },
    { id: 'violet', name: 'Violet', lvl: 7, key: '#B9A1FF', edge: '#7C5FD6', band: 'rgba(185, 161, 255, .22)' }
  ];
  function applyTheme() {
    const t = THEMES.find(x => x.id === S.theme) || THEMES[0], st = document.documentElement.style;
    ['--key', '--key-edge', '--band'].forEach(p => st.removeProperty(p));
    if (t.edge && levelOf(totalXp()) >= t.lvl) { st.setProperty('--key', t.key); st.setProperty('--key-edge', t.edge); st.setProperty('--band', t.band); }
    applyLook();
  }

  /* ───────── daily puzzle: one a day, pitched at the units finished so far ───────── */
  const unitsDone = c => c.units.filter(u => u.lessons.every(l => S.done[l.id])).length;
  function todaysPuzzle(C) {
    const lvl = unitsDone(C), open = PUZZLES.filter(p => p.lvl <= lvl && p.sol[C.lang]), today = dkey();
    if (!open.length) return null;
    if (!S.pzd || S.pzd.d !== today) S.pzd = { d: today };
    let p = open.find(x => x.id === S.pzd[C.id]);
    if (!p) {
      const unsolved = open.filter(x => !S.pz[C.id + ':' + x.id]), list = unsolved.length ? unsolved : open;
      const top = Math.max.apply(null, list.map(x => x.lvl)), best = list.filter(x => x.lvl === top);
      p = best[dayNum() % best.length];
      S.pzd[C.id] = p.id;
    }
    return p;
  }
  const puzzleSolved = (C, p) => S.pz[C.id + ':' + p.id] === dkey();
  function startPuzzle() {
    const C = cur(), lang = C.lang, p = todaysPuzzle(C);
    if (!p || puzzleSolved(C, p)) return;
    begin('puzzle', { id: 'puzzle', title: p.title, course: C, puzzle: p }, [{ t: 'code', q: p.task, starter: (p.start && p.start[lang]) || '', expect: p.expect,
      must: Array.isArray(p.must) ? p.must : (p.must && p.must[lang]), mustNot: p.mustNot && p.mustNot[lang], vary: p.vary,
      hint: typeof p.hint === 'string' ? p.hint : p.hint[lang], sol: p.sol[lang] }], lang);
  }

  /* ───────── speed round: quick-fire questions against the clock ───────── */
  let SP = null;
  function spotOf(s) {   // a "fix the bug" task whose fix changes exactly one line can be asked as "tap the bug"
    if (s._spot !== undefined) return s._spot;
    const a = (s.starter || '').split('\n'), b = (s.sol || '').split('\n'), d = [];
    if (a.length === b.length) a.forEach((l, i) => { if (l !== b[i]) d.push(i); });
    return (s._spot = d.length === 1 && a.length > 1 ? { t: 'spot', q: 'Tap the line with the bug', code: s.starter, a: d[0] + 1 } : null);
  }
  function speedPool(C) {
    const pool = [];
    C.lessons.forEach(l => {
      if (!S.done[l.id]) return;
      l.steps.forEach(s => {
        if (s.t === 'choice' && s.opts.every(o => o.length <= 60) && (!s.code || s.code.split('\n').length <= 6)) pool.push(s);
        else if (s.t === 'spot') pool.push(s);
        else if (s.t === 'blank' && s.gaps.length === 1 && s.code.split('\n').length <= 6) {   // a one-gap blank works as "which piece fits?"
          if (!s._quick) { const o = s.opts.filter((x, i, a) => a.indexOf(x) === i); s._quick = { t: 'choice', q: s.q || 'Which piece fills the gap?', code: s.code, opts: o, a: o.indexOf(s.gaps[0]), mono: true }; }
          if (s._quick.a >= 0) pool.push(s._quick);
        }
        else if (s.t === 'fix' && !s.long) { const v = spotOf(s); if (v) pool.push(v); }
      });
    });
    return pool;
  }
  function startSpeed() {
    const C = cur(), pool = speedPool(C);
    if (pool.length < 8) { toast('Finish another lesson or two to unlock the speed round'); return; }
    SP = { lang: C.lang, q: shuffle(pool), i: 0, score: 0, end: 0, timer: 0, lock: false, snap: questSnap() };
    go('speed');
  }
  function viewSpeed() {
    const best = S.sr[SP.lang] || 0;
    topEl.innerHTML = '<div class="ltop"><button type="button" class="x" aria-label="Leave">' + ICON.x + '</button><div class="prog time" role="timer" aria-label="Time left"><i style="width:100%"></i></div><span class="combo" aria-label="Score">0</span></div>';
    $('.x', topEl).onclick = () => { clearInterval(SP.timer); SP = null; go('practice'); };
    main.innerHTML = '<div class="page sp-ready">' + blink('happy') + '<h1 class="vh">Speed round</h1><p class="lead">Sixty seconds. Tap the right answer as fast as you can. Each wrong answer costs three seconds.</p>' +
      '<p class="muted">' + (best ? 'Your best so far is ' + best + '.' : 'Set your first score.') + '</p></div>';
    footBtn('Start the clock', () => {
      foot.innerHTML = ''; SP.end = Date.now() + 60000;
      SP.timer = setInterval(() => {
        if (!SP) return;
        const left = SP.end - Date.now(), bar = $('.prog.time i', topEl);
        if (bar) bar.style.width = Math.max(0, left / 600) + '%';
        if (left <= 0) endSpeed();
      }, 100);
      speedQ();
    });
  }
  function speedQ() {
    const s = SP.q[SP.i++ % SP.q.length], lang = SP.lang;
    main.scrollTop = 0;
    main.innerHTML = '<article class="step fast"><h2 class="q">' + inline(s.q) + '</h2>' + (s.t === 'spot'
      ? '<div class="code lines pick">' + hl(s.code, lang).split('\n').map((l, i) => '<button type="button" class="cl" data-v="' + (i + 1) + '"><span class="n">' + (i + 1) + '</span>' + (l || ' ') + '</button>').join('') + '</div>'
      : (s.code ? codeBox(s.code, lang) : '') + '<div class="opts">' + shuffle(s.opts.map((_, i) => i)).map(i =>
        '<button type="button" class="opt' + (s.mono ? ' mono' : '') + '" data-v="' + i + '">' + (s.mono ? hl(s.opts[i], lang) : inline(s.opts[i])) + '</button>').join('') + '</div>') + '</article>';
    main.firstChild.onclick = e => {
      const b = e.target.closest('[data-v]'); if (!b || !SP || SP.lock) return;
      SP.lock = true;
      const ok = +b.dataset.v === s.a;
      $$('[data-v]', main).forEach(x => { if (+x.dataset.v === s.a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      if (ok) { SP.score++; SND.ok(); const c = $('.combo', topEl); if (c) { c.textContent = SP.score; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
      else { SP.end -= 3000; SND.bad(); }
      setTimeout(() => { if (SP && view === 'speed') { SP.lock = false; if (SP.end > Date.now()) speedQ(); } }, ok ? 240 : 850);
    };
  }
  function endSpeed() {
    clearInterval(SP.timer);
    const lang = SP.lang, score = SP.score, prev = S.sr[lang] || 0, first = S.srd !== dkey();
    S.sr[lang] = Math.max(prev, score); S.srd = dkey(); bump('speed', 1);
    const r = Object.assign(award(Math.min(first ? 10 : 2, score), SP.snap), { kind: 'speed', title: 'Speed round', lang: lang, passed: true, perfect: false,
      rows: [['score', score + (prev && score > prev ? ', a new best' : '')], ['best', S.sr[lang]]] });
    SP = null; go('result', r);
  }

  /* ───────── sound ───────── */
  let actx = null;
  function beep(seq) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      let t = actx.currentTime + 0.01;
      seq.forEach(n => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1]);
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + n[1] + 0.02); t += n[1] * 0.75;
      });
    } catch (e) { }
  }
  const SND = {
    ok: () => beep([[659, .09], [988, .16]]),
    bad: () => { beep([[208, .13], [156, .22]]); try { navigator.vibrate && navigator.vibrate(35); } catch (e) { } },
    done: () => beep([[523, .1], [659, .1], [784, .1], [1047, .28]])
  };

  /* ───────── engines ─────────
     Python is compiled to JavaScript by Skulpt, which then has to evaluate it. Three routes, tried in order:
     the browser's own eval; an injected script tag; and, where a page forbids both, the Sval interpreter. */
  let evalReady = false, engineTier = '';
  function ensureEval() {
    if (evalReady) return; evalReady = true;
    try { if ((0, eval)('1+1') === 2) { engineTier = 'eval'; return; } } catch (e) { }
    const nonce = ($('script[nonce]') || {}).nonce || '';
    let n = 0;
    const split = code => { code = String(code); const i = code.lastIndexOf('\n'); return [code.slice(0, i), code.slice(i + 1).replace(/;\s*$/, '')]; };
    const viaScript = code => {
      const p = split(code), key = '__loop_ret' + (n++), s = document.createElement('script');
      if (nonce) s.nonce = nonce;
      s.textContent = 'window["' + key + '"]=(function(){\n' + p[0] + '\nreturn ' + p[1] + ';\n})();';
      document.head.appendChild(s); s.remove();
      const v = window[key]; try { delete window[key]; } catch (e) { }
      return v;
    };
    const viaSval = code => {
      const p = split(code), it = new window.Sval({ ecmaVer: 'latest', sandBox: true });
      it.import({ Sk: window.Sk });
      it.run('exports.r = (function(){\n' + p[0] + '\nreturn ' + p[1] + ';\n})();');
      return it.exports.r;
    };
    let alt = null;
    try { if (viaScript('\n7') === 7) { alt = viaScript; engineTier = 'script'; } } catch (e) { }
    if (!alt && window.Sval) { alt = viaSval; engineTier = 'sval'; }
    if (!alt) { alt = () => { throw new Error('ENGINE_BLOCKED'); }; engineTier = 'blocked'; }
    const native = window.eval;
    // Only Skulpt's compiled modules take the alternative route; anything else keeps the browser's own behaviour.
    const shim = code => /\n\$(compiledmod|builtinmodule);?\s*$/.test(String(code)) ? alt(code) : native(code);
    try { window.eval = shim; } catch (e) { }
    try { if (window.Sk && Sk.global && Sk.global !== window) Sk.global.eval = shim; } catch (e) { }
  }
  const loaded = new Promise(res => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', res); else res(); });
  /* The SQL engine is over a megabyte, so it is only fetched when SQL is first used. */
  let sqlLoad = null;
  const loadSql = () => sqlLoad || (sqlLoad = new Promise(res => {
    if (window.initSqlJs) { res(true); return; }
    const el = document.createElement('script');
    el.src = window.LOOP_SQL_URL; el.onload = () => res(true); el.onerror = () => { sqlLoad = null; res(false); };
    document.head.appendChild(el);
  }));
  /* The TypeScript compiler is bigger still, so it too waits until TypeScript is first used. */
  let tsLoad = null;
  const loadTs = () => tsLoad || (tsLoad = new Promise(res => {
    if (window.ts && window.ts.createProgram) { res(true); return; }
    const el = document.createElement('script');
    el.src = window.LOOP_TS_URL; el.onload = () => res(!!(window.ts && window.ts.createProgram)); el.onerror = () => { tsLoad = null; el.remove(); res(false); };
    document.head.appendChild(el);
  }));
  /* On a patchy connection an engine can fail to download. Each run gives it one more try before giving up. */
  const fetching = {};
  const refetch = src => fetching[src] || (fetching[src] = new Promise(res => {
    const el = document.createElement('script');
    el.src = src; el.onload = () => { delete fetching[src]; res(true); }; el.onerror = () => { delete fetching[src]; el.remove(); res(false); };
    document.head.appendChild(el);
  }));
  const engineSrc = re => { const el = $$('script[src]').find(x => re.test(x.src)); return el ? el.src : ''; };
  async function ensureEngine(lang) {
    if (lang === 'py' || lang === 'mpy') {      // MicroPython runs in the same engine, with the practice Pico's modules in front
      if (window.Sk && Sk.misceval && Sk.builtinFiles) return true;
      const a = engineSrc(/skulpt\.min\.js/), b = engineSrc(/skulpt-stdlib\.js/);
      if (!a || !b) return false;
      if (!(window.Sk && Sk.misceval) && !(await refetch(a))) return false;
      if (!(window.Sk && Sk.builtinFiles) && !(await refetch(b))) return false;
      return !!(window.Sk && Sk.misceval && Sk.builtinFiles);
    }
    if (window.Sval) return true;
    const c = engineSrc(/sval/);
    return !!c && (await refetch(c)) && !!window.Sval;
  }
  /* The installable version, served from its own web address, sets LOOP_PWA. It can be added to a home screen, works offline,
     and keeps progress on the device, so it also offers a backup file. Inside Claude none of this is switched on. */
  const PWA = typeof LOOP_PWA !== 'undefined' && !!LOOP_PWA;
  let installEvt = null;
  const standalone = () => !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true);
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const SETUP = {};
  const isSql = l => l === 'sql' || l === 'tsql';   // SQL Server runs on the same engine and the same practice database
  const isSh = K.isSh, isTerm = l => l === 'git' || l === 'rs' || l === 'win' || isSh(l);   // commands typed into a terminal (or a router's console, or Command Prompt)
  COURSES.forEach(c => { if (c.setup) SETUP[c.lang] = c.setup; });
  async function runCode(lang, code, opts) {
    await loaded;
    const none = { out: '', screen: '', err: 'ENGINE', line: null, steps: [] };
    if (lang === 'html' || isTerm(lang) || lang === 'pc' || lang === 'cw') return K.run(lang, code, opts);
    if (lang === 'cf') { if (opts && (opts.d1 || opts.dos) && !(await loadSql())) return none; return K.run(lang, code, opts); }
    if (isSql(lang)) return (await loadSql()) ? K.run(lang, code, Object.assign({ setup: SETUP.sql }, opts)) : none;
    if (lang === 'lua') return K.run(lang, code, opts);      // Lua's engine is part of the page
    if (!(await ensureEngine(lang))) return none;
    if (lang === 'ts' && !(await loadTs())) return none;
    if (lang === 'py' || lang === 'mpy') ensureEval();
    return K.run(lang, code, opts);
  }

  /* ───────── web pages: render the learner's HTML and CSS safely, and judge what it produces ───────── */
  const PV_BASE = ':host{display:block}.pv-page{all:initial;display:block;contain:paint;isolation:isolate;position:relative;box-sizing:border-box;min-height:60px;padding:10px 12px;background:#fff;color:#000;font:16px/1.35 "Times New Roman",Times,serif;overflow-wrap:break-word;overflow:auto}.pv-page img{max-width:100%}';
  const IMG = { cat: '🐱', dog: '🐶', sun: '☀️', tree: '🌳', star: '⭐' };
  const emojiSvg = e => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 100 100"><text x="50" y="54" font-size="78" text-anchor="middle" dominant-baseline="middle">' + e + '</text></svg>');
  function buildPage(code) {
    const doc = new DOMParser().parseFromString(String(code), 'text/html');
    $$('script, iframe, object, embed, link, meta, base', doc).forEach(n => n.remove());
    $$('*', doc).forEach(el => Array.prototype.slice.call(el.attributes).forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name); }));
    $$('img', doc).forEach(im => {
      const src = im.getAttribute('src') || '', known = IMG[src.replace(/\.\w+$/, '').toLowerCase()];
      im.setAttribute('data-src', src); im.setAttribute('src', emojiSvg(known || '🖼️'));
    });
    const css = $$('style', doc).map(st => st.textContent).join('\n').replace(/(^|[\s,{}>+~])(?:body|html)(?=[\s,{.:#\[>+~]|$)/g, '$1.pv-page').replace(/:root\b/g, '.pv-page');
    $$('style', doc).forEach(n => n.remove());
    return { css: css, body: doc.body.innerHTML, title: doc.title };
  }
  function renderPage(host, code) {
    const fresh = !host.shadowRoot, root = host.shadowRoot || host.attachShadow({ mode: 'open' }), pg = buildPage(code);
    root.innerHTML = '<style>' + PV_BASE + '\n' + pg.css + '</style><div class="pv-page">' + pg.body + '</div>';
    if (fresh) {
      root.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a'); if (a) { e.preventDefault(); toast('Links are switched off in the preview'); } });
      root.addEventListener('submit', e => e.preventDefault(), true);
    }
    return { page: root.querySelector('.pv-page'), title: pg.title };
  }
  /* A task lists what the finished page must contain. The first rule that fails supplies the feedback. */
  /* ── React: real components, compiled in the page and run by the same safe interpreter as the JavaScript course ── */
  const JSX_BASE = '.pv-page{font:16px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}.pv-page button{font:inherit;padding:6px 12px;margin:2px 4px 2px 0;border-radius:8px;border:1px solid #8a8a8a;background:#f2f2f2;color:#111}.pv-page input,.pv-page select{font:inherit;padding:6px 8px;margin:2px 4px 2px 0}.pv-page ul{padding-left:22px}.pv-page .vt ul{list-style:none;padding-left:0;margin:0 0 6px}.vt li{margin:2px 0}.vt-pass{color:#1b7a3a}.vt-fail{color:#b3261e}.vt-msg{white-space:pre-wrap;font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;color:#6b1d17;margin:2px 0 6px 16px}.vt-sum{font-weight:600;margin:4px 0 0;white-space:pre}';
  let reactLoad = null;
  function loadReact() {
    if (window.React && window.ReactDOM && window.Babel) return Promise.resolve(true);
    return reactLoad || (reactLoad = (async () => {
      const urls = typeof LOOP_REACT_URLS !== 'undefined' ? LOOP_REACT_URLS : [];
      for (let i = 0; i < urls.length; i++) { if (!(await refetch(urls[i]))) { reactLoad = null; return false; } }
      const ok = !!(window.React && window.ReactDOM && window.Babel && window.Sval);
      if (!ok) reactLoad = null;
      return ok;
    })());
  }
  const errText = e => e && e.name && e.message !== undefined ? e.name + ': ' + e.message : String(e);
  /* When an error boundary in the learner's code catches an error, React still reports it by passing the error alone to console.error. The
     app never calls console.error itself, so while a learner's components are on screen that report goes to the preview's console, where a
     browser's developer tools would show it. */
  let rxSay = null;
  (function () {
    const real = console.error;
    console.error = function (e) {
      if (rxSay && arguments.length === 1 && e && typeof e === 'object' && typeof e.message === 'string' && 'stack' in e) { rxSay(errText(e)); return; }
      return real.apply(console, arguments);
    };
  })();
  function compileJsx(code) {
    try { return { js: Babel.transform(code, { presets: [['react', { runtime: 'classic' }]], plugins: ['transform-modules-commonjs'], filename: 'App.jsx', retainLines: true, compact: false }).code }; }
    catch (e) {
      const m = String((e && e.message) || e), pos = /\((\d+):(\d+)\)/.exec(m);
      return { err: 'SyntaxError: ' + m.split('\n')[0].replace(/^\/?App\.jsx:\s*/, '').replace(/\s*\(\d+:\d+\)\s*$/, ''), line: pos ? +pos[1] : null };
    }
  }
  function friendlyJsx(err, code, line) {
    const m = String(err); let x;
    if (m === 'ENGINE') return { name: 'React didn’t load', line: null, detail: '', tip: 'The tools that run React couldn’t be downloaded. Check your connection, then press Run again.' };
    if (m === 'NOAPP') return { name: 'Nothing to show', line: null, detail: '', tip: 'There’s no component called App. Write `export default function App() { … }` and return some JSX from it.' };
    if (/^SyntaxError/.test(m)) {
      const tip = /Unterminated JSX/.test(m) ? 'A tag was opened and never closed. Check that every opening tag has its closing partner.'
        : /Adjacent JSX elements/.test(m) ? 'A component can return only one element. Wrap them in a `<div>`, or in an empty pair, `<>` and `</>`.'
        : (x = /closing tag for <([\w.]*)>/.exec(m)) ? 'The closing tag doesn’t match `<' + x[1] + '>`. Tags have to close in the reverse of the order they opened.'
        : /Unterminated string/.test(m) ? 'A piece of text is missing its closing quote.'
        : 'React couldn’t read the code at this point. Look for a missing bracket, curly bracket, quote or closing tag just before it.';
      return { name: 'SyntaxError', line: line || null, detail: m.replace(/^SyntaxError:\s*/, ''), tip: tip };
    }
    if (/#301\b|Too many re-renders/.test(m)) return { name: 'Too many re-renders', line: null, detail: '', tip: 'The component changes its own state while it’s being drawn, so it never finishes. Change state inside an event handler such as `onClick`, not in the body of the component.' };
    if (/#31\b|not valid as a React child/.test(m)) return { name: 'React can’t show that', line: null, detail: '', tip: 'A whole object was put between curly brackets. Show one of its values instead, such as `{user.name}`.' };
    if (/#130\b|Element type is invalid/.test(m)) return { name: 'Unknown component', line: null, detail: '', tip: 'A tag names a component that doesn’t exist. Component names start with a capital letter, and have to be defined before they’re used.' };
    if (/Assignment to constant/.test(m) && /useState\s*\(/.test(String(code || ''))) return { name: 'TypeError', line: null, detail: 'A constant was given a new value', tip: 'If that was a piece of state, it can’t be changed by assigning to it. Call its setter, such as `setCount(count + 1)`, and React draws the page again.' };
    if ((x = /(use[A-Z]\w*) is not defined/.exec(m))) return { name: 'ReferenceError', line: null, detail: x[1] + ' is not defined', tip: /^use(State|Effect|Ref|Reducer|Context|Memo|Callback|LayoutEffect|Id|Transition|DeferredValue|SyncExternalStore)$/.test(x[1]) ? '`' + x[1] + '` has to be imported. Add it to the import on the first line: `import { ' + x[1] + ' } from \'react\';`.' : 'There’s no function called `' + x[1] + '` yet. A hook of your own has to be written, above the component that uses it.' };
    if ((x = /(createContext|memo|Fragment|Component|Suspense|lazy|startTransition) is not defined/.exec(m))) return { name: 'ReferenceError', line: null, detail: x[1] + ' is not defined', tip: '`' + x[1] + '` has to be imported. Add it to the import on the first line: `import { ' + x[1] + ' } from \'react\';`.' };
    if ((x = /\b(test|it|describe|expect|vi) is not defined/.exec(m))) return { name: 'ReferenceError', line: null, detail: x[1] + ' is not defined', tip: '`' + x[1] + '` comes from the test runner. Import it: `import { test, expect } from \'vitest\';`, with `' + x[1] + '` in the list.' };
    if ((x = /\b(renderHook|act) is not defined/.exec(m))) return { name: 'ReferenceError', line: null, detail: x[1] + ' is not defined', tip: '`' + x[1] + '` comes from React Testing Library. Import it: `import { renderHook, act } from \'@testing-library/react\';`.' };
    return K.friendly('js', err, code);
  }
  /* Draws a component inside a preview frame. Resolves to { ok, page, logs, unmount } or { err, line, logs }. */
  async function mountJsx(frame, code, o) {
    o = o || {};
    const logs = [];
    if (!(await loadReact())) return { err: 'ENGINE', logs: logs };
    // a check can add tests of its own after the learner's (o.probe). They run like any other, and are reported apart from the learner's.
    const c = compileJsx(o.probe ? code + '\n;__vtProbe();\n{ const { test, it, describe, expect, vi, renderHook, act } = __vt;\n' + o.probe + '\n}' : code);
    if (c.err) return { err: c.err, line: c.line, logs: logs };
    const say = function () { const t = Array.prototype.map.call(arguments, v => typeof v === 'string' ? v : (() => { try { return JSON.stringify(v); } catch (e) { return String(v); } })()).join(' '); logs.push(t); if (o.onLog) o.onLog(t); };
    const timers = [];
    let App = null, results = null;
    const kit = testKit(timers);
    try {
      const RX = guardReact(React, e => { frame.__thrown = e; if (o.onThrow) o.onThrow(e); });
      const it = new Sval({ ecmaVer: 'latest', sandBox: true }), mods = Object.assign({ react: RX, 'react-dom': ReactDOM, 'react-dom/client': ReactDOM }, kit.mods);
      const store = frame.__store || (frame.__store = {});
      /* A pretend network: the addresses a step lists answer with data, after a short wait. A key is an address, or a method and an address
         ("POST https://…"), and one ending in "?" stands for that address with any query. An answer is data, or { $: status, body, wait } to
         choose the status and the delay ($: 0 is a dead connection), or a function of the request that returns either. Every request is noted,
         so that a check can ask what was sent. */
      const calls = frame.__calls = [];
      const jsxFetch = async (input, init) => {
        init = init || {};
        const url = String(input && input.url ? input.url : input), method = String(init.method || (input && input.method) || 'GET').toUpperCase();
        const net = o.net || {}, bare = url.split('?')[0], key = [method + ' ' + url, method + ' ' + bare + '?', url, bare + '?'].find(k => Object.prototype.hasOwnProperty.call(net, k));
        let body = null; if (typeof init.body === 'string') { try { body = JSON.parse(init.body); } catch (e) { body = init.body; } }
        const n = calls.filter(c => c.key === key).length;
        calls.push({ method: method, url: url, key: key, body: init.body === undefined || init.body === null ? '' : String(init.body) });
        let ans = key ? net[key] : undefined;
        if (typeof ans === 'function') ans = ans({ method: method, url: url, query: Object.fromEntries(new URLSearchParams(url.split('?')[1] || '')), body: body, n: n });
        const rep = ans && typeof ans === 'object' && typeof ans.$ === 'number' ? ans : null, sig = init.signal;
        const gone = () => new DOMException('The request was cancelled', 'AbortError');
        if (sig && sig.aborted) throw gone();
        await new Promise((res, rej) => { const id = setTimeout(res, rep && rep.wait ? Math.min(+rep.wait || 0, 3000) : 40); timers.push(id); if (sig) sig.addEventListener('abort', () => { clearTimeout(id); rej(gone()); }); });
        if (rep) { if (rep.$ === 0) throw new TypeError('Failed to fetch'); if ([204, 205, 304].indexOf(rep.$) >= 0) return new SimResponse(null, { status: rep.$ }); return SimResponse.json(rep.body === undefined ? null : rep.body, { status: rep.$ }); }
        if (key) return SimResponse.json(ans);
        if (/^https?:\/\/api\.loop\.dev\//.test(url)) return new SimResponse('Not found', { status: 404 });
        throw new TypeError('Failed to fetch');
      };
      it.import({ React: RX, console: { log: say, error: say, warn: say, info: say }, fetch: jsxFetch, JSON: JSON, Promise: Promise,
        localStorage: { getItem: k => Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null, setItem: (k, v) => { store[String(k)] = String(v); }, removeItem: k => { delete store[k]; }, clear: () => { Object.keys(store).forEach(k => delete store[k]); } },
        require: n => { if (!mods[n]) throw new Error('There’s no module called ' + n + ' here'); return mods[n]; },
        setTimeout: kit.timer((f, ms) => { const id = setTimeout(f, Math.min(+ms || 0, 5000)); timers.push(id); return id; }), clearTimeout: kit.unTimer(id => clearTimeout(id)),
        setInterval: kit.timer((f, ms) => { const id = setInterval(f, Math.max(+ms || 0, 50)); timers.push(id); return id; }, true), clearInterval: kit.unTimer(id => clearInterval(id)),
        __vt: kit.all, __vtProbe: kit.probe });
      it.run(c.js + '\n;exports.__App = typeof App !== "undefined" ? App : undefined;');
      App = it.exports.default || it.exports.__App;
      if (kit.tests.length) results = await kit.run();
    } catch (e) { return { err: errText(e), logs: logs }; }
    frame.__tests = results ? results.filter(r => !r.hidden) : null; frame.__probe = results ? results.filter(r => r.hidden) : null;
    if (typeof App !== 'function' && !(results && results.length)) return { err: 'NOAPP', logs: logs };
    if (frame.__un) frame.__un();
    const fresh = !frame.shadowRoot, shadow = frame.shadowRoot || frame.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<style>' + PV_BASE + JSX_BASE + (o.css || '') + '</style><div class="pv-page"></div>';
    if (fresh) shadow.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a'); if (a) { e.preventDefault(); toast('Links are switched off in the preview'); } });
    if (fresh) shadow.addEventListener('submit', e => { e.preventDefault(); });   // a form in the preview must never reload the app
    const page = shadow.querySelector('.pv-page');
    let caught = null;
    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { bad: false }; }
      static getDerivedStateFromError() { return { bad: true }; }
      componentDidCatch(e) { caught = e; if (o.onError) o.onError(e); }
      render() { return this.state.bad ? null : this.props.children; }
    }
    const root = ReactDOM.createRoot(page), loud = console.error;
    console.error = function () { };
    const mine = results ? results.filter(r => !r.hidden) : [];
    const tree = !results ? React.createElement(Boundary, null, React.createElement(App))
      : React.createElement(React.Fragment, null, typeof App === 'function' ? React.createElement(Boundary, null, React.createElement(App)) : null, mine.length ? React.createElement(VtReport, { results: mine }) : null);
    try { ReactDOM.flushSync(() => root.render(tree)); }
    catch (e) { caught = caught || e; }
    finally { console.error = loud; }
    rxSay = say;
    const unmount = () => { if (rxSay === say) rxSay = null; timers.forEach(id => { clearTimeout(id); clearInterval(id); }); const q = console.error; console.error = function () { }; try { root.unmount(); } catch (e) { } console.error = q; if (frame.__un === unmount) frame.__un = null; };
    frame.__un = unmount;
    if (caught) return { err: errText(caught), logs: logs, page: page, unmount: unmount };
    return { ok: true, page: page, logs: logs, unmount: unmount };
  }
  /* Learner code gets React through this. An error thrown inside an event handler would otherwise surface as a bare "Script error.", with
     nothing to explain. Here it is caught where the handler is called, handed to `seen`, and goes no further. */
  function guardReact(base, seen) {
    const guard = f => f.__g || (f.__g = function () { try { return f.apply(this, arguments); } catch (e) { seen(e); } });
    const RX = Object.assign(Object.create(base), base);   // own copies, so that `import React, { … }` finds them too
    RX.createElement = function (type, props) {
      if (props && typeof type === 'string') {
        let p = null;
        for (const k in props) if (/^on[A-Z]/.test(k) && typeof props[k] === 'function') { p = p || Object.assign({}, props); p[k] = guard(props[k]); }
        if (p) { const a = Array.prototype.slice.call(arguments); a[1] = p; return base.createElement.apply(base, a); }
      }
      return base.createElement.apply(base, arguments);
    };
    return RX;
  }
  /* ── Level 5: tests, as Vitest and React Testing Library run them ──
     A file can hold tests: `test`, `describe`, `expect` and `vi` from 'vitest', and `renderHook` and `act` from '@testing-library/react'.
     They run one after another before the page is drawn, and the preview shows the runner's report, with the first line of each failure
     as Vitest prints it. vi.useFakeTimers() fakes only the timers the file itself starts; React's own scheduling is left alone. */
  function vtShow(value, o) {                            // loupe, which Vitest uses for its messages: [ 1, 2 ], { a: 'x' }, +0, [Function inc], …(3)
    o = o || { truncate: 40, seen: [] };
    const cut = (s, n) => s.length > n && s.length > 1 ? (1 > n ? '…' : s.slice(0, Math.max(0, n - 1)) + '…') : s;
    const list = (items, each) => {
      if (!items.length) return '';
      const orig = o.truncate; let out = '', peek = '', tr = '';
      for (let i = 0; i < items.length; i++) {
        const last = i + 1 === items.length, second = i + 2 === items.length;
        tr = '…(' + (items.length - i) + ')';
        o.truncate = orig - out.length - (last ? 0 : 2);
        const s = peek || each(items[i]) + (last ? '' : ', ');
        const next = out.length + s.length, trl = next + tr.length;
        if (last && next > orig && out.length + tr.length <= orig) break;
        if (!last && !second && trl > orig) break;
        peek = last ? '' : each(items[i + 1]) + (second ? '' : ', ');
        if (!last && second && trl > orig && next + peek.length > orig) break;
        out += s;
        if (!last && !second && next + peek.length >= orig) { tr = '…(' + (items.length - i - 1) + ')'; break; }
        tr = '';
      }
      return out + tr;
    };
    const prop = kv => { o.truncate -= 2; const k = /^[a-zA-Z_][a-zA-Z_0-9]*$/.test(kv[0]) ? kv[0] : JSON.stringify(kv[0]).replace(/'/g, '\\\'').replace(/\\"/g, '"').replace(/(^"|"$)/g, '\''); o.truncate -= k.length; return k + ': ' + vtShow(kv[1], o); };
    if (value === null) return 'null';
    if (value === undefined) return 'undefined';
    if (typeof value === 'number') return isNaN(value) ? 'NaN' : value === Infinity ? 'Infinity' : value === -Infinity ? '-Infinity' : value === 0 ? (1 / value === Infinity ? '+0' : '-0') : cut(String(value), o.truncate);
    if (typeof value === 'string') return '\'' + cut(value.replace(/['\\\n\t\r\b\f]/g, c => ({ '\'': '\\\'', '\\': '\\\\', '\n': '\\n', '\t': '\\t', '\r': '\\r', '\b': '\\b', '\f': '\\f' })[c]), o.truncate - 2) + '\'';
    if (typeof value === 'boolean') return String(value);
    if (typeof value === 'function') return value.name ? '[Function ' + cut(value.name, o.truncate - 11) + ']' : '[Function]';
    if (Array.isArray(value)) { if (!value.length) return '[]'; o.truncate -= 4; return '[ ' + list(value, v => vtShow(v, o)) + ' ]'; }
    if (typeof value === 'object') {
      const keys = Object.getOwnPropertyNames(value); if (!keys.length) return '{}';
      if (o.seen.indexOf(value) >= 0) return '[Circular]';
      o.truncate -= 4; o.seen.push(value);
      const s = list(keys.map(k => [k, value[k]]), prop); o.seen.pop();
      return '{ ' + s + ' }';
    }
    return String(value);
  }
  function vtEqual(a, b) {                               // toEqual: the same shape and values, ignoring properties that are undefined
    if (Object.is(a, b)) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    if (a instanceof Date || b instanceof Date) return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
    if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => vtEqual(x, b[i]));
    const ka = Object.keys(a).filter(k => a[k] !== undefined), kb = Object.keys(b).filter(k => b[k] !== undefined);
    return ka.length === kb.length && ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && vtEqual(a[k], b[k]));
  }
  function testKit(timers) {
    const tests = [], roots = [], fk = { on: false, now: 0, id: 1e9, q: [] };
    let group = '', hidden = false;
    const AE = msg => { const e = new Error(msg); e.name = 'AssertionError'; return e; };
    const show = v => vtShow(v);
    const spyName = f => '"' + (f.__vtName || 'vi.fn()') + '"';
    const expect = got => {
      const make = neg => {
        const need = (ok, yes, no) => { if (ok === neg) throw AE(neg ? no : yes); };
        const calls = () => { if (!got || !got.mock) throw new TypeError(show(got) + ' is not a spy or a call to a spy!'); return got.mock.calls; };
        return {
          toBe: w => need(Object.is(got, w), 'expected ' + show(got) + ' to be ' + show(w) + ' // Object.is equality', 'expected ' + show(got) + ' not to be ' + show(w) + ' // Object.is equality'),
          toEqual: w => need(vtEqual(got, w), 'expected ' + show(got) + ' to deeply equal ' + show(w), 'expected ' + show(got) + ' to not deeply equal ' + show(w)),
          toStrictEqual: w => need(vtEqual(got, w), 'expected ' + show(got) + ' to strictly equal ' + show(w), 'expected ' + show(got) + ' to not strictly equal ' + show(w)),
          toHaveLength: n => need(got !== null && got !== undefined && got.length === n, 'expected ' + show(got) + ' to have a length of ' + n + ' but got ' + (got && got.length), 'expected ' + show(got) + ' to not have a length of ' + n),
          toContain: x => { const str = typeof got === 'string'; need(!!got && got.indexOf(x) >= 0, 'expected ' + show(got) + ' to ' + (str ? 'contain ' : 'include ') + show(x), 'expected ' + show(got) + ' to not ' + (str ? 'contain ' : 'include ') + show(x)); },
          toMatch: re => need(typeof re === 'string' ? String(got).indexOf(re) >= 0 : re.test(String(got)), 'expected ' + show(got) + ' to match ' + (typeof re === 'string' ? show(re) : String(re)), 'expected ' + show(got) + ' not to match ' + (typeof re === 'string' ? show(re) : String(re))),
          toBeNull: () => need(got === null, 'expected ' + show(got) + ' to be null', 'expected ' + show(got) + ' not to be null'),
          toBeUndefined: () => need(got === undefined, 'expected ' + show(got) + ' to be undefined', 'expected ' + show(got) + ' not to be undefined'),
          toBeDefined: () => need(got !== undefined, 'expected ' + show(got) + ' to be defined', 'expected ' + show(got) + ' to be undefined'),
          toBeTruthy: () => need(!!got, 'expected ' + show(got) + ' to be truthy', 'expected ' + show(got) + ' to not be truthy'),
          toBeFalsy: () => need(!got, 'expected ' + show(got) + ' to be falsy', 'expected ' + show(got) + ' to not be falsy'),
          toBeGreaterThan: n => need(got > n, 'expected ' + show(got) + ' to be greater than ' + show(n), 'expected ' + show(got) + ' to be not greater than ' + show(n)),
          toBeLessThan: n => need(got < n, 'expected ' + show(got) + ' to be less than ' + show(n), 'expected ' + show(got) + ' to be not less than ' + show(n)),
          toBeGreaterThanOrEqual: n => need(got >= n, 'expected ' + show(got) + ' to be greater than or equal to ' + show(n), 'expected ' + show(got) + ' to be not greater than or equal to ' + show(n)),
          toBeLessThanOrEqual: n => need(got <= n, 'expected ' + show(got) + ' to be less than or equal to ' + show(n), 'expected ' + show(got) + ' to be not less than or equal to ' + show(n)),
          toThrow: want => {
            let err = null, threw = false; try { got(); } catch (e) { threw = true; err = e; }
            const em = err && err.message !== undefined ? String(err.message) : String(err);
            if (want === undefined) need(threw, 'expected [Function] to throw an error', 'expected [Function] to not throw an error but \'' + (err && err.name ? err.name + ': ' + em : em) + '\' was thrown');
            else need(threw && (typeof want === 'string' ? em.indexOf(want) >= 0 : want.test(em)), threw ? 'expected [Function] to throw error ' + (typeof want === 'string' ? 'including ' + show(want) : 'matching ' + String(want)) + ' but got ' + show(em) : 'expected [Function] to throw an error', 'expected [Function] to not throw error ' + (typeof want === 'string' ? 'including ' + show(want) : 'matching ' + String(want)));
          },
          toHaveBeenCalled: () => { const n = calls().length; need(n > 0, 'expected ' + spyName(got) + ' to be called at least once', 'expected ' + spyName(got) + ' to not be called at all, but actually been called ' + n + ' times'); },
          toHaveBeenCalledTimes: t => { const n = calls().length; need(n === t, 'expected ' + spyName(got) + ' to be called ' + t + ' times, but got ' + n + ' times', 'expected ' + spyName(got) + ' to not be called ' + t + ' times'); },
          toHaveBeenCalledWith: function () { const a = Array.prototype.slice.call(arguments); need(calls().some(c => vtEqual(c, a)), 'expected ' + spyName(got) + ' to be called with arguments: ' + show(a), 'expected ' + spyName(got) + ' to not be called with arguments: ' + show(a)); }
        };
      };
      const m = make(false); m.not = make(true); return m;
    };
    const vi = {
      fn: impl => {
        const f = function () { const a = Array.prototype.slice.call(arguments); f.mock.calls.push(a); const r = f.__impl ? f.__impl.apply(this, a) : f.__ret; f.mock.results.push({ type: 'return', value: r }); return r; };
        f.mock = { calls: [], results: [] }; f.__impl = impl || null;
        f.mockReturnValue = v => { f.__ret = v; f.__impl = null; return f; }; f.mockImplementation = g => { f.__impl = g; return f; };
        f.mockName = n => { f.__vtName = String(n); return f; }; f.mockClear = () => { f.mock.calls = []; f.mock.results = []; return f; };
        return f;
      },
      useFakeTimers: () => { fk.on = true; return vi; }, useRealTimers: () => { fk.on = false; fk.q = []; return vi; },
      isFakeTimers: () => fk.on, getTimerCount: () => fk.q.length,
      advanceTimersByTime: ms => { if (!fk.on) throw new Error('Timers are not mocked. Try calling "vi.useFakeTimers()" first.'); const end = fk.now + Math.max(0, +ms || 0); for (let n = 0; n < 10000; n++) { const due = fk.q.filter(t => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!due) break; fk.now = due.at; if (due.every) due.at += due.every; else fk.q.splice(fk.q.indexOf(due), 1); due.f(); } fk.now = end; return vi; },
      runAllTimers: () => { for (let n = 0; n < 10000 && fk.q.length; n++) vi.advanceTimersByTime(Math.max(0, Math.min.apply(null, fk.q.map(t => t.at)) - fk.now)); return vi; }
    };
    const act = cb => {
      let r; ReactDOM.flushSync(() => { r = cb(); });
      if (r && typeof r.then === 'function') return Promise.resolve(r).then(v => new Promise(ok => setTimeout(ok, 0)).then(() => { ReactDOM.flushSync(() => { }); return v; }));
      return { then: (ok, no) => Promise.resolve().then(ok, no) };   // a thenable, as React's act returns, so that `await act(…)` works either way
    };
    const renderHook = (cb, opts) => {
      const result = { current: undefined }, el = document.createElement('div'), root = ReactDOM.createRoot(el);
      function TestComponent(p) { result.current = cb(p.renderCallbackProps); return null; }
      const draw = props => ReactDOM.flushSync(() => root.render(React.createElement(TestComponent, { renderCallbackProps: props })));
      draw(opts && opts.initialProps); roots.push(root);
      return { result: result, rerender: props => draw(props), unmount: () => ReactDOM.flushSync(() => root.unmount()) };
    };
    const cleanup = () => { roots.splice(0).forEach(r => { try { ReactDOM.flushSync(() => r.unmount()); } catch (e) { } }); };
    const describe = (name, fn) => { const was = group; group = (group ? group + ' > ' : '') + String(name); try { fn(); } finally { group = was; } };
    const test = (name, fn) => { tests.push({ name: (group ? group + ' > ' : '') + String(name), fn: fn, hidden: hidden }); };
    const run = async () => {
      const out = [];
      for (let i = 0; i < tests.length; i++) {
        const t = tests[i]; let msg = '';
        try {
          let tid; const p = Promise.resolve().then(() => t.fn());
          await Promise.race([p, new Promise((ok, no) => { tid = setTimeout(() => { const e = new Error('Test timed out in 5000ms.'); e.name = 'TestTimeoutError'; no(e); }, 5000); timers.push(tid); })]).finally(() => clearTimeout(tid));
        } catch (e) { msg = e && e.name && e.message !== undefined ? e.name + ': ' + e.message : 'Error: ' + String(e); }
        finally { const loud = console.error; console.error = function () { }; try { cleanup(); } finally { console.error = loud; } }
        out.push({ name: t.name, ok: !msg, msg: msg, hidden: t.hidden });
      }
      fk.on = false; fk.q = [];
      return out;
    };
    const timer = (real, every) => (f, ms) => { if (!fk.on) return real(f, ms); const t = { id: ++fk.id, at: fk.now + Math.max(0, +ms || 0), every: every ? Math.max(1, +ms || 0) : 0, f: typeof f === 'function' ? f : () => { } }; fk.q.push(t); return t.id; };
    const unTimer = real => id => { const i = fk.q.findIndex(t => t.id === id); if (i >= 0) fk.q.splice(i, 1); else real(id); };
    return { tests: tests, run: run, timer: timer, unTimer: unTimer, probe: () => { hidden = true; },
      mods: { vitest: { __esModule: true, test: test, it: test, describe: describe, expect: expect, vi: vi }, '@testing-library/react': { __esModule: true, renderHook: renderHook, act: act, cleanup: cleanup } },
      all: { test: test, it: test, describe: describe, expect: expect, vi: vi, renderHook: renderHook, act: act } };
  }
  function VtReport(props) {                             // the runner's report: a line for each test, the first line of each failure, and the count
    const h = React.createElement, r = props.results, bad = r.filter(x => !x.ok).length, good = r.length - bad;
    return h('section', { className: 'vt', 'aria-label': 'Test results' },
      h('ul', null, r.map((x, i) => h('li', { key: i, className: x.ok ? 'vt-pass' : 'vt-fail' }, (x.ok ? '✓ ' : '× ') + x.name, x.ok ? null : h('pre', { className: 'vt-msg' }, x.msg)))),
      h('p', { className: 'vt-sum' }, 'Tests  ' + [bad ? bad + ' failed' : '', good ? good + ' passed' : ''].filter(Boolean).join(' | ') + ' (' + r.length + ')'));
  }
  /* The accessible name and description of an element, worked out as a screen reader would for the common cases: aria-labelledby,
     aria-label, a <label>, alt text, then the text inside. Used by the `name` and `described` checks. */
  function a11yText(el, attr) {
    const root = el.getRootNode(), seen = n => n.nodeType === 3 ? n.textContent : n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true' || n.hidden ? '' : n.tagName === 'IMG' ? n.getAttribute('alt') || '' : Array.prototype.map.call(n.childNodes, seen).join('');
    const txt = e => e ? Array.prototype.map.call(e.childNodes, seen).join('').replace(/\s+/g, ' ').trim() : '';   // text inside, leaving out what's hidden from screen readers
    const refs = v => v.split(/\s+/).filter(Boolean).map(id => txt(root.getElementById ? root.getElementById(id) : null)).join(' ').trim();
    if (attr === 'described') return el.getAttribute('aria-describedby') ? refs(el.getAttribute('aria-describedby')) : '';
    if (el.getAttribute('aria-labelledby')) return refs(el.getAttribute('aria-labelledby'));
    const al = (el.getAttribute('aria-label') || '').trim(); if (al) return al;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
      const lab = (el.id && root.querySelector ? root.querySelector('label[for="' + el.id.replace(/"/g, '\\"') + '"]') : null) || el.closest('label');
      if (lab) return txt(lab);
      return (el.getAttribute('title') || el.getAttribute('placeholder') || '').trim();
    }
    if (el.tagName === 'IMG') return (el.getAttribute('alt') || '').trim();
    return txt(el) || (el.getAttribute('title') || '').trim();
  }
  /* Judges a React task: compile, draw, then follow the step's script of presses, typing and checks. */
  async function checkJsx(s, code) {
    let i;
    // a mistake that stops the code compiling is the first thing to hear about
    if (!(await loadReact())) return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
    const pre = compileJsx(code);
    if (pre.err) { const f0 = friendlyJsx(pre.err, code, pre.line); return { ok: false, kind: 'dom', msg: f0.name + (f0.line ? ' on line ' + f0.line : '') + '. ' + f0.tip }; }
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-9999px;top:0;width:320px;visibility:hidden';
    document.body.appendChild(host);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let fail = '', thrown = null;
    const onErr = ev => { thrown = ev.error || ev.message; if (ev.preventDefault) ev.preventDefault(); };
    window.addEventListener('error', onErr);
    let m = null;
    try {                                                 // whatever happens in here, the listener and the hidden page are cleared away afterwards
    if (s.stored) host.__store = Object.assign({}, s.stored);
    host.__thrown = null;
    if ((s.flow || []).some(st => st.focus)) host.style.visibility = 'visible';   // a hidden page can't hold the focus, so a check of where it is needs the page shown (still far off screen)
    m = await mountJsx(host, code, { css: s.css, net: s.net, probe: s.probe });
    if (m.err === 'ENGINE') return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
    const asMsg = (e, line) => { const f = friendlyJsx(e, code, line); return f.name + (f.line ? ' on line ' + f.line : '') + '. ' + f.tip; };
    if (m.err) fail = asMsg(m.err, m.line);
    else {
      const flow = s.flow || [{ dom: s.dom || [] }];
      for (i = 0; i < flow.length && !fail; i++) {
        const st = flow[i];
        if (st.dom) fail = domFail(m.page, st.dom);
        else if (st.wait) await wait(st.wait);
        else if (st.saved) { const v = (host.__store || {})[st.saved[0]]; if (v === undefined || !(typeof st.saved[1] === 'string' ? v === st.saved[1] : st.saved[1].test(v))) fail = st.msg || 'Nothing has been saved under `' + st.saved[0] + '` yet.'; }
        else if (st.sent) {                                 // what the code has asked the pretend network for so far: { sent: 'POST https://…' or /pattern/, count, max, body: /…/ }
          const hits = (host.__calls || []).filter(c => typeof st.sent === 'string' ? (st.sent.indexOf(' ') < 0 ? c.url === st.sent : c.method + ' ' + c.url === st.sent) : st.sent.test(c.method + ' ' + c.url));
          const okN = st.count !== undefined ? hits.length === st.count : st.max !== undefined ? hits.length <= st.max : hits.length >= 1;
          if (!okN || (st.body && !hits.some(c => st.body.test(c.body)))) fail = st.msg || 'The right request hasn’t been sent yet.';
        }
        else if (st.key || st.blur) {                       // a key pressed in a box or on a button, or the moment a box is left
          const el = m.page.querySelector(st.key ? st.key[0] : st.blur);
          if (!el) fail = st.msg || 'There should be something here to use.';
          else { el.dispatchEvent(st.key ? new KeyboardEvent('keydown', { key: st.key[1], bubbles: true, composed: true, cancelable: true }) : new FocusEvent('focusout', { bubbles: true, composed: true })); await wait(25); }
        }
        else if (st.click) {
          const b = st.nth ? m.page.querySelectorAll(st.click)[st.nth] : m.page.querySelector(st.click);
          if (!b) fail = st.msg || 'There should be something to press here.';
          else { b.click(); await wait(25); }
        }
        else if (st.focus) {                                // where the keyboard is: { focus: selector, msg }
          const want = m.page.querySelector(st.focus), now = m.page.getRootNode().activeElement;
          if (!want || now !== want) fail = st.msg || 'The focus should be on ' + st.focus + ' now.';
        }
        else if (st.scroll) {                               // scroll a box: { scroll: [selector, pixels] }
          const box = m.page.querySelector(st.scroll[0]);
          if (!box) fail = st.msg || 'There should be a box that scrolls.';
          else { box.scrollTop = st.scroll[1]; box.dispatchEvent(new Event('scroll')); await wait(40); }
        }
        else if (st.probes) {                               // the step's own tests (s.probe), run against the learner's code: the first that fails gives its name
          const bad = (host.__probe || []).find(r => !r.ok);
          if (!host.__probe || !host.__probe.length) fail = st.msg || 'That couldn’t be tested.';
          else if (bad) fail = bad.name + (st.why ? ' (' + bad.msg + ')' : '');
        }
        else if (st.mutant) {                               // { mutant: [find, put], msg }: the learner's tests must catch a broken copy of the code
          const mcode = typeof st.mutant[0] === 'string' ? code.split(st.mutant[0]).join(st.mutant[1]) : code.replace(st.mutant[0], st.mutant[1]);
          if (mcode !== code) {
            const h2 = document.createElement('div'); h2.style.cssText = host.style.cssText; document.body.appendChild(h2);
            let m2 = null;
            try { m2 = await mountJsx(h2, mcode, { css: s.css, net: s.net }); const mine = h2.__tests || []; if (!m2.err && mine.length && mine.every(r => r.ok)) fail = st.msg || 'Your tests still pass when the code is broken.'; }
            finally { if (m2 && m2.unmount) { try { m2.unmount(); } catch (e) { } } h2.remove(); }
          }
        }
        else if (st.type) {
          const box = m.page.querySelector(st.type[0]);
          if (!box) fail = st.msg || 'There should be a box to type in.';
          else {
            const proto = box.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : box.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
            Object.getOwnPropertyDescriptor(proto, 'value').set.call(box, st.type[1]);
            box.dispatchEvent(new Event(box.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); await wait(25);
          }
        }
        if (!fail && (host.__thrown || thrown)) fail = asMsg(errText(host.__thrown || thrown));
      }
    }
    return fail ? { ok: false, kind: 'dom', msg: fail } : { ok: true };
    } catch (e) { return { ok: false, kind: 'dom', msg: 'That couldn’t be checked: ' + errText(e) + '. Press Check to try again.' }; }
    finally { window.removeEventListener('error', onErr); if (m && m.unmount) { try { m.unmount(); } catch (e) { /* already gone */ } } host.remove(); }
  }
  /* ── Next.js: a simulation of the App Router, built on the React engine ──
     One piece of code holds several files, each starting with a comment such as "// app/about/page.js".
     Pages, layouts, dynamic folders, Link, metadata, notFound, route handlers and server/client components behave as they do in Next. */
  const NX_FILE = /^\/\/\s+((?:[\w@.()\[\]-]+\/)*[\w.()\[\]-]+\.(?:jsx?|tsx?))\s*$/;
  const NX_BASE = '.nx-bar{display:flex;flex-direction:column;gap:3px;padding:7px 10px;background:#eceef4;border-bottom:1px solid #d3d7e3;font:12px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#3d4152}.nx-tab{font-weight:700;color:#1c1f2b}.nx-url{font-family:ui-monospace,Menlo,Consolas,monospace;background:#fff;border:1px solid #d3d7e3;border-radius:999px;padding:3px 10px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pv-page nav a{margin-right:10px}.nx-404{text-align:center;padding:18px 0}.nx-404 h1{margin:0 0 4px}';
  class SimResponse {
    constructor(body, init) { this._b = body === undefined || body === null ? '' : String(body); this.status = (init && init.status) || 200;
      this.ok = this.status >= 200 && this.status < 300; this.headers = new Headers((init && init.headers) || {});
      if ((body !== undefined && body !== null) && [101, 103, 204, 205, 304].indexOf(this.status) >= 0) throw new TypeError('Response constructor: Invalid response status code ' + this.status);   // as on the server: these answers can't carry a body
    }
    static json(data, init) { const h = new Headers((init && init.headers) || {}); if (!h.has('content-type')) h.set('content-type', 'application/json'); return new SimResponse(JSON.stringify(data === undefined ? null : data), Object.assign({}, init || {}, { headers: h })); }
    static redirect(url, init) { const r = new SimResponse('', { status: typeof init === 'number' ? init : (init && init.status) || 307 }); try { const u = new URL(String(url), 'http://localhost:3000'); r.__to = u.pathname + u.search; } catch (e) { r.__to = String(url); } return r; }
    static next() { const r = new SimResponse(''); r.__next = true; return r; }
    json() { return Promise.resolve().then(() => JSON.parse(this._b)); }
    text() { return Promise.resolve(this._b); }
  }
  function nextFiles(code) {
    const files = {}, starts = {}; let cur = null;
    String(code).split('\n').forEach((ln, i) => {
      const m = NX_FILE.exec(ln);
      if (m) { cur = m[1]; files[cur] = ''; starts[cur] = i + 1; }
      else if (cur !== null) files[cur] += ln + '\n';
      else if (ln.trim()) { cur = 'app/page.js'; files[cur] = ln + '\n'; starts[cur] = i; }
    });
    return { files: files, starts: starts };
  }
  /* A function whose first line is "use cache" keeps its answer. The source is rewritten so that the body runs through __cached, which mountNext provides.
     Line numbers are left as they were. Only function declarations are handled; anywhere else the directive is ignored, which is safe. */
  function cacheWrap(src) {
    const re = /((?:export\s+)?(?:default\s+)?async\s+function\s+(\w+)\s*\([^)]*\)\s*\{)(\s*)(['"])use cache\4;?/g;
    let out = '', last = 0, m;
    while ((m = re.exec(src))) {
      let i = re.lastIndex, depth = 1, q = null;
      for (; i < src.length && depth; i++) {
        const ch = src[i];
        if (q) { if (ch === '\\') i++; else if (ch === q) q = null; }
        else if (ch === '"' || ch === "'" || ch === '`') q = ch;
        else if (ch === '/' && src[i + 1] === '/') { const n = src.indexOf('\n', i); i = n < 0 ? src.length : n; }
        else if (ch === '{') depth++; else if (ch === '}') depth--;
      }
      if (depth) break;
      out += src.slice(last, m.index) + m[1] + m[3] + 'return __cached(' + JSON.stringify(m[2]) + ', arguments, async () => {' + src.slice(re.lastIndex, i - 1) + '}); }';
      last = i; re.lastIndex = i;
    }
    return out + src.slice(last);
  }
  /* ── Level 5: robots.txt and sitemap.xml written from robots.js and sitemap.js, the tags metadata puts in the head, next.config.js ── */
  const nxArr = v => v === undefined || v === null ? [] : Array.isArray(v) ? v : [v];
  function nxRobots(data) {                              // as Next.js 16 writes robots.txt from what robots.js returns
    let out = '';
    nxArr(data.rules).forEach(rule => {
      nxArr(rule.userAgent || ['*']).forEach(a => { out += 'User-Agent: ' + a + '\n'; });
      nxArr(rule.allow).forEach(a => { out += 'Allow: ' + a + '\n'; });
      nxArr(rule.disallow).forEach(a => { out += 'Disallow: ' + a + '\n'; });
      if (rule.crawlDelay) out += 'Crawl-delay: ' + rule.crawlDelay + '\n';
      out += '\n';
    });
    if (data.host) out += 'Host: ' + data.host + '\n';
    nxArr(data.sitemap).forEach(x => { out += 'Sitemap: ' + x + '\n'; });
    return out;
  }
  function nxSitemap(data) {                             // and sitemap.xml from what sitemap.js returns
    const list = nxArr(data), alt = list.some(i => i && i.alternates && Object.keys(i.alternates.languages || i.alternates).length > 0), img = list.some(i => i && i.images && i.images.length);
    let out = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
    if (img) out += ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"';
    out += alt ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' : '>\n';
    list.forEach(i => {
      out += '<url>\n<loc>' + i.url + '</loc>\n';
      const langs = i.alternates && i.alternates.languages;
      if (langs) Object.keys(langs).forEach(l => { out += '<xhtml:link rel="alternate" hreflang="' + l + '" href="' + langs[l] + '" />\n'; });
      nxArr(i.images).forEach(im => { out += '<image:image>\n<image:loc>' + im + '</image:loc>\n</image:image>\n'; });
      if (i.lastModified) out += '<lastmod>' + (i.lastModified instanceof Date ? i.lastModified.toISOString() : i.lastModified) + '</lastmod>\n';
      if (i.changeFrequency) out += '<changefreq>' + i.changeFrequency + '</changefreq>\n';
      if (typeof i.priority === 'number') out += '<priority>' + i.priority + '</priority>\n';
      out += '</url>\n';
    });
    return out + '</urlset>\n';
  }
  /* A URL in metadata made whole with metadataBase, as Next.js does: a path is always added to the end of the base. */
  const nxAbs = (base, u) => { const x = String(u && u.href ? u.href : u); if (/^[a-z][a-z0-9+.-]*:/i.test(x) || !base) return x; const b = String(base && base.href ? base.href : base).replace(/\/+$/, ''), q = x.replace(/^(\.{1,2}\/|\/)+/, ''); return q ? b + '/' + q : b; };
  /* The tags for the head, from metadata merged from the root layout down to the page. Objects such as openGraph are replaced whole by a
     later segment, never merged, as the Next.js docs warn. Social images with no metadataBase fall back to localhost:3000, as in development. */
  function nxHead(md, title) {
    const tags = [], base = md.metadataBase, add = (tag, attrs) => tags.push({ tag: tag, attrs: attrs });
    if (title) add('title', { text: title });
    if (md.description) add('meta', { name: 'description', content: String(md.description) });
    const rb = md.robots;
    if (rb) { const v = typeof rb === 'string' ? rb : [rb.index ? 'index' : rb.index === false ? 'noindex' : '', rb.follow ? 'follow' : rb.follow === false ? 'nofollow' : ''].filter(Boolean).join(', '); if (v) add('meta', { name: 'robots', content: v }); }
    const al = md.alternates || {};
    if (al.canonical) add('link', { rel: 'canonical', href: nxAbs(base, al.canonical) });
    Object.keys(al.languages || {}).forEach(l => add('link', { rel: 'alternate', hreflang: l, href: nxAbs(base, al.languages[l]) }));
    const og = md.openGraph;
    if (og) {
      const p = (k, v) => { if (v !== undefined && v !== null && v !== '') add('meta', { property: k, content: String(v) }); };
      p('og:title', og.title && typeof og.title === 'object' ? og.title.default || og.title.absolute : og.title); p('og:description', og.description);
      p('og:url', og.url !== undefined ? nxAbs(base, og.url) : undefined); p('og:site_name', og.siteName); p('og:locale', og.locale);
      nxArr(og.images).forEach(im => { const o = im && typeof im === 'object' && !im.href ? im : { url: im }; if (!base && !/^[a-z][a-z0-9+.-]*:/i.test(String(o.url && o.url.href ? o.url.href : o.url))) tags.warn = 'metadataBase property in metadata export is not set for resolving social open graph or twitter images, using "http://localhost:3000". See https://nextjs.org/docs/app/api-reference/functions/generate-metadata#metadatabase'; p('og:image', nxAbs(base || 'http://localhost:3000', o.url)); p('og:image:width', o.width); p('og:image:height', o.height); p('og:image:alt', o.alt); });
      p('og:type', og.type);
    }
    return tags;
  }
  const nxTagText = t => t.tag === 'title' ? '<title>' + t.attrs.text + '</title>' : '<' + t.tag + Object.keys(t.attrs).map(k => ' ' + k + '="' + t.attrs[k] + '"').join('') + ' />';
  /* images.remotePatterns from next.config.js: a URL object, or { protocol, hostname, port, pathname, search }, with * and ** */
  function nxRemoteOk(patterns, src) {
    let u; try { u = new URL(src); } catch (e) { return false; }
    const glob = (pat, val, sep) => { if (pat === undefined || pat === null) return true; const re = String(pat).split(sep).map(part => part === '**' ? '.*' : part === '*' ? '[^' + sep + ']+' : part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(sep === '.' ? '\\.' : '/'); return new RegExp('^' + re + '$').test(val); };
    return nxArr(patterns).some(pt => {
      const o = pt && pt.href ? { protocol: pt.protocol.replace(':', ''), hostname: pt.hostname, port: pt.port, pathname: pt.pathname, search: pt.search } : pt || {};
      return (!o.protocol || o.protocol.replace(':', '') === u.protocol.replace(':', '')) && glob(o.hostname, u.hostname, '.') && (o.port === undefined || o.port === u.port) &&
        glob(o.pathname, u.pathname, '/') && (o.search === undefined || o.search === u.search);
    });
  }
  function compileNext(code) {
    const split = nextFiles(code), out = {}, names = Object.keys(split.files);
    for (let i = 0; i < names.length; i++) {
      const f = names[i];
      try { out[f] = Babel.transform(cacheWrap(split.files[f]), { presets: /\.tsx?$/.test(f) ? [['react', { runtime: 'classic' }], ['typescript', { isTSX: true, allExtensions: true }]] : [['react', { runtime: 'classic' }]], plugins: ['transform-modules-commonjs'], filename: f, retainLines: true, compact: false }).code; }
      catch (e) {
        const m = String((e && e.message) || e), pos = /\((\d+):(\d+)\)/.exec(m);
        return { err: 'SyntaxError: ' + m.split('\n')[0].replace(/^\/?[^:]+:\s*/, '').replace(/\s*\(\d+:\d+\)\s*$/, ''), line: pos ? +pos[1] + split.starts[f] : null, file: f };
      }
    }
    return { js: out, files: split.files };
  }
  function friendlyNext(err, code, line) {
    const m = String(err); let x;
    if ((x = /NEXTNOEXPORT:(\S+)/.exec(m))) return { name: 'Nothing to show', line: null, detail: '', tip: '`' + x[1] + '` needs a default export, such as `export default function Page() { … }`.' };
    if ((x = /NEXTHOOK:(\w+)/.exec(m))) return { name: 'Server Component', line: null, detail: x[1] + ' needs a Client Component', tip: '`' + x[1] + '` only works in a Client Component. Make `"use client";` the first line of the file that uses it.' };
    if ((x = /NEXTMOD:(\S+)/.exec(m))) return { name: 'Module not found', line: null, detail: 'Can’t resolve ' + x[1], tip: 'Nothing matches the import `' + x[1] + '`. Check it against the file names in the comments, and the packages Next provides.' };
    if ((x = /NEXTERRCLIENT:(\S+)/.exec(m))) return { name: 'error.js must be a Client Component', line: null, detail: '', tip: '`' + x[1] + '` has to start with `"use client";`, because it can offer a button that tries again.' };
    if (/NEXTAFTERREQ/.test(m)) return { name: 'Request data can’t be read inside after here', line: null, detail: '', tip: 'In a page or a layout, read `cookies()` or `headers()` before calling `after`, and use the values inside it.' };
    if (/NEXTCACHEREQ/.test(m)) return { name: 'Cookies can’t be read in a cached function', line: null, detail: '', tip: 'A cached answer is shared between visitors, so it can’t depend on one visitor’s cookies. Read the cookie outside the function, and pass the value in as an argument.' };
    if (/NEXTCOOKIE/.test(m)) return { name: 'Cookies can’t be changed here', line: null, detail: '', tip: 'A page can read cookies, but only a Server Function or a Route Handler can set or delete one. Move the change into a function that a form calls.' };
    if (/NEXTMIDDLE/.test(m)) return { name: 'middleware.js has a new name', line: null, detail: '', tip: 'Since Next.js 16 the file is called `proxy.js`, and the function it exports is called `proxy`.' };
    if (/NEXTPROXY/.test(m)) return { name: 'proxy.js exports nothing to run', line: null, detail: '', tip: '`proxy.js` needs `export function proxy(request) { … }`.' };
    if (/NEXTUPDATETAG/.test(m)) return { name: 'updateTag can’t be used here', line: null, detail: '', tip: '`updateTag` only works inside a Server Function. In a Route Handler, use `revalidateTag`.' };
    if (/NEXTCACHETAG/.test(m)) return { name: 'cacheTag needs a cached function', line: null, detail: '', tip: '`cacheTag` only works inside a function that starts with `"use cache"`.' };
    if ((x = /NEXTSERVERONLY:(\S+)/.exec(m))) return { name: 'Build error', line: null, detail: '\'server-only\' cannot be imported from a Client Component module. It should only be used from a Server Component.', tip: '`' + x[1] + '` is marked `server-only`, and a Client Component imports it, directly or through another file. Keep that import in Server Components, and hand the Client Component only the values it needs, as props.' };
    if ((x = /(Image with src "[^"]*" (?:is missing required "(?:width|height)" property|has both "(?:width|height)" and "fill" properties)[^\n]*)/.exec(m))) return { name: 'Error', line: null, detail: x[1], tip: '`next/image` needs `width` and `height`, the picture’s size in pixels, so that it can keep the space while it loads. If the size isn’t known, use `fill` instead, inside a box with `position: relative`.' };
    if ((x = /Invalid response status code (\d+)/.exec(m))) return { name: 'TypeError', line: null, detail: 'Response constructor: Invalid response status code ' + x[1], tip: 'A ' + x[1] + ' answer can’t carry a body, and `Response.json` always has one. Use `new Response(null, { status: ' + x[1] + ' })`.' };
    if ((x = /hostname "([^"]+)" is not configured under images/.exec(m))) return { name: 'Error', line: null, detail: 'Invalid src prop on `next/image`, hostname "' + x[1] + '" is not configured under images in your `next.config.js`', tip: 'Pictures from another site have to be allowed first. In `next.config.js`, add the host to `images.remotePatterns`, as narrowly as you can.' };
    if (/NEXTROOT/.test(m)) return { name: 'Missing root layout tags', line: null, detail: '', tip: 'The root layout has to return the `<html>` and `<body>` tags, with `{children}` inside the body.' };
    if (/fetch failed/.test(m)) return { name: 'fetch failed', line: null, detail: '', tip: 'Nothing answers at the address being fetched. Check the spelling of the URL.' };
    if (/(#31\b|not valid as a React child)[\s\S]*Promise/.test(m)) return { name: 'React can’t wait for that', line: null, detail: '', tip: 'A component that uses `await` is being drawn somewhere this practice setup can’t wait for it. Keep `async` to pages and layouts, and pass the data down as props.' };
    return friendlyJsx(err, code, line);
  }
  /* Draws a Next app inside a preview frame. Resolves to { ok | err, page, logs, unmount, nav, where, title, api, settled, error }. */
  async function mountNext(frame, code, o) {
    o = o || {};
    const logs = [];
    if (!(await loadReact())) return { err: 'ENGINE', logs: logs };
    const c = compileNext(code);
    if (c.err) return { err: c.err, line: c.line, logs: logs };
    const files = c.files, names = Object.keys(files), mods = {}, timers = [];
    const say = function () { const t = Array.prototype.map.call(arguments, v => typeof v === 'string' ? v : (() => { try { return JSON.stringify(v); } catch (e) { return String(v); } })()).join(' '); logs.push(t); if (o.onLog) o.onLog(t); };
    const isClient = f => /^\s*(?:\/\/[^\n]*\n\s*)*(['"])use client\1/.test(files[f]);
    const isActions = f => /^\s*(?:\/\/[^\n]*\n\s*)*(['"])use server\1/.test(files[f]);   // a "use server" file stays on the server, whoever imports its functions
    const ServerReact = Object.assign({}, React);
    ['useState', 'useEffect', 'useReducer', 'useRef', 'useContext', 'useLayoutEffect', 'useMemo', 'useCallback', 'useActionState', 'useOptimistic'].forEach(h => { ServerReact[h] = () => { throw new Error('NEXTHOOK:' + h); }; });
    // the routes, read from the file names
    const pages = [], apis = [], layouts = {}, loadings = {}, errors = {}, notFounds = {}, metaFiles = {}; let notFoundFile = null;
    const segs = dir => dir.split('/').filter(x => x && !/^\(.*\)$/.test(x));
    names.forEach(f => {
      const m = /^app\/(?:(.*)\/)?(page|layout|route|not-found|loading|error)\.(?:jsx?|tsx?)$/.exec(f); if (!m) return;
      const dir = m[1] || '';
      if (m[2] === 'loading') { loadings[dir] = f; return; }
      if (m[2] === 'error') { errors[dir] = f; return; }
      if (m[2] === 'page') pages.push({ file: f, segs: segs(dir), dir: dir }); else if (m[2] === 'route') apis.push({ file: f, segs: segs(dir), dir: dir });
      else if (m[2] === 'layout') layouts[dir] = f; else { notFounds[dir] = f; if (!dir) notFoundFile = f; }   // notFound() finds the nearest one; an address that matches nothing gets the root's
    });
    names.forEach(f => { const m = /^app\/(robots|sitemap|manifest)\.(?:jsx?|tsx?)$/.exec(f); if (m) metaFiles[{ robots: '/robots.txt', sitemap: '/sitemap.xml', manifest: '/manifest.webmanifest' }[m[1]]] = { file: f, kind: m[1] }; });
    const matchSegs = (pat, parts) => {
      const params = {}; let i = 0;
      for (; i < pat.length; i++) {
        const all = /^\[\.\.\.(\w+)\]$/.exec(pat[i]), one = /^\[(\w+)\]$/.exec(pat[i]);
        if (all) { if (parts.length <= i) return null; params[all[1]] = parts.slice(i).map(decodeURIComponent); return params; }
        if (i >= parts.length) return null;
        if (one) params[one[1]] = decodeURIComponent(parts[i]); else if (pat[i] !== parts[i]) return null;
      }
      return i === parts.length ? params : null;
    };
    const find = (list, path) => {
      const parts = path.split('?')[0].split('#')[0].split('/').filter(Boolean), dyn = r => r.segs.filter(x => x.charAt(0) === '[').length;
      const sorted = list.slice().sort((a, b) => dyn(a) - dyn(b));
      for (let i = 0; i < sorted.length; i++) { const params = matchSegs(sorted[i].segs, parts); if (params) return { r: sorted[i], params: params }; }
      return null;
    };
    // navigation state, and the pieces Next provides
    let cur = '/', curParams = {}, curTitle = '', lastErr = null, pending = Promise.resolve(), alive = true, crashes = 0, root = null, caught = null, stale = false, acting = null;
    const ClientReact = guardReact(React, e => { lastErr = e; if (o.onThrow) o.onThrow(e); });   // Client Components: a handler that throws is reported, not lost
    /* ── Level 3: form state, cookies, proxy.js and the cache ── */
    const jar = Object.assign({}, o.cookies || {}), cache = {}, actBus = [];
    let payload = [], head = [], sentEls = new WeakSet();                          // Level 5: the props each Client Component was sent, and the head's tags, for the page on show
    let inAct = 0, cacheNow = null;
    const cookieStore = () => ({
      get: n => (Object.prototype.hasOwnProperty.call(jar, n) ? { name: n, value: jar[n] } : undefined), has: n => Object.prototype.hasOwnProperty.call(jar, n),
      getAll: () => Object.keys(jar).map(n => ({ name: n, value: jar[n] })), toString: () => Object.keys(jar).map(n => n + '=' + jar[n]).join('; '),
      set: (n, v, opt) => { if (!inAct) throw new Error('NEXTCOOKIE'); if (n && typeof n === 'object') { opt = n; v = n.value; n = n.name; } const val = String(v === undefined || v === null ? '' : v);
        if (val === '' || (opt && typeof opt.maxAge === 'number' && opt.maxAge <= 0)) delete jar[String(n)]; else jar[String(n)] = val; stale = true; },   // an empty value or a maxAge of 0 is the other way to delete one
      delete: n => { if (!inAct) throw new Error('NEXTCOOKIE'); delete jar[n]; stale = true; } });
    const cached = async (name, args, fn) => {
      let key; try { key = name + ':' + JSON.stringify(Array.prototype.slice.call(args)); } catch (e) { return fn(); }
      const hit = cache[key];
      if (hit) { if (hit.old) delete cache[key]; return hit.v; }        // marked by revalidateTag: this reader still gets the kept answer, and the next one gets a fresh one
      const entry = { tags: [], v: undefined, old: false }, prev = cacheNow; cacheNow = entry;
      const run = fn(); cacheNow = prev;                                  // cacheTag and cacheLife are called before the first await, so they have been seen by now
      entry.v = await run; cache[key] = entry; return entry.v;
    };
    const clearTag = (tag, soft) => { Object.keys(cache).forEach(k => { if (cache[k].tags.indexOf(String(tag)) >= 0) { if (soft) cache[k].old = true; else delete cache[k]; } }); stale = true; };
    const FormCtx = React.createContext({ pending: false, data: null, method: null, action: null });
    function SimForm(props) {               // a form with a function for its action: knows when that function is running, for useFormStatus
      const st = React.useState(false), on = React.useRef(true), act = props.__act;
      React.useEffect(() => () => { on.current = false; }, []);
      const rest = Object.assign({}, props); delete rest.__act;
      rest.action = React.useCallback(async fd => { st[1](true); try { return await act(fd); } finally { if (on.current) st[1](false); } }, [act]);
      return React.createElement(FormCtx.Provider, { value: { pending: st[0], data: null, method: st[0] ? 'post' : null, action: st[0] ? act : null } }, React.createElement('form', rest));
    }
    const withForms = RX => { const make = RX.createElement; RX.createElement = function (type, props) { if (type === 'form' && props && typeof props.action === 'function') { const a = Array.prototype.slice.call(arguments); a[0] = SimForm; a[1] = Object.assign({}, props, { __act: props.action }); return make.apply(RX, a); } return make.apply(RX, arguments); }; };
    withForms(ServerReact); withForms(ClientReact);
    /* after(job): work kept until the answer has gone. Here that's once the page has been drawn, or once a Server Function or a Route
       Handler has finished. A page's jobs can't read cookies or headers, as in Next. */
    const afterQ = []; let afterPage = 0;
    const runAfter = async fromPage => {
      const jobs = afterQ.splice(0); if (!jobs.length) return;
      if (fromPage) afterPage++;
      try { for (let i = 0; i < jobs.length; i++) { try { await (typeof jobs[i] === 'function' ? jobs[i]() : jobs[i]); } catch (e) { const f = friendlyNext(errText(e)); say('Error in after(): ' + f.name + '. ' + f.tip); if (o.onThrow) o.onThrow(e); } } }
      finally { if (fromPage) afterPage--; }
    };
    /* React.cache: one answer for each set of arguments, for the length of one request (here, one visit to a page) */
    let reqMemo = new Map();
    ServerReact.cache = fn => function () {
      let key; try { key = JSON.stringify(Array.prototype.slice.call(arguments)); } catch (e) { return fn.apply(this, arguments); }
      let byFn = reqMemo.get(fn); if (!byFn) reqMemo.set(fn, (byFn = new Map()));
      if (!byFn.has(key)) byFn.set(key, fn.apply(this, arguments));
      return byFn.get(key);
    };
    /* use(promise) in a Client Component: wait inside the nearest Suspense, then read the value (or throw the error) */
    ClientReact.use = p => {
      if (!p || typeof p.then !== 'function') throw new Error('use() needs a promise here');
      if (p.__st === 'ok') return p.__v;
      if (p.__st === 'bad') throw p.__e;
      if (!p.__st) { p.__st = 'wait'; p.then(v => { p.__st = 'ok'; p.__v = v; }, e => { p.__st = 'bad'; p.__e = e; }); }
      throw p;
    };
    ServerReact.use = ClientReact.use;
    ClientReact.useActionState = (fn, init) => {
      const st = React.useState(init), busy = React.useState(false), ref = React.useRef(st[0]); ref.current = st[0];
      const run = React.useCallback(async fd => { busy[1](true); try { const r = await fn(ref.current, fd); if (alive) st[1](r); } finally { if (alive) busy[1](false); } }, [fn]);
      return [st[0], run, busy[0]];
    };
    ClientReact.useOptimistic = (base, reduce) => {
      const st = React.useState([]);
      React.useEffect(() => { const off = () => st[1]([]); actBus.push(off); return () => { const i = actBus.indexOf(off); if (i >= 0) actBus.splice(i, 1); }; }, []);
      return [st[0].reduce((acc, x) => (typeof reduce === 'function' ? reduce(acc, x) : x), base), x => st[1](a => a.concat([x]))];
    };
    const domLib = client => ({ __esModule: true, useFormStatus: client ? () => React.useContext(FormCtx) : () => { throw new Error('NEXTHOOK:useFormStatus'); } });
    const proxyFile = names.find(f => /^(?:src\/)?proxy\.(?:jsx?|tsx?)$/.test(f)), oldProxy = names.find(f => /^(?:src\/)?middleware\.(?:jsx?|tsx?)$/.test(f));
    const matcherHit = (mt, pathname) => { try { return new RegExp('^' + String(mt).replace(/\/:\w+\*/g, '(?:/.*)?').replace(/:\w+/g, '[^/]+') + '/?$').test(pathname); } catch (e) { return false; } };
    const runProxy = async path => {
      if (oldProxy && !proxyFile) throw new Error('NEXTMIDDLE');
      if (!proxyFile) return null;
      const pm = load(proxyFile), fn = typeof pm.proxy === 'function' ? pm.proxy : typeof pm.default === 'function' ? pm.default : null, pathname = path.split('?')[0];
      if (!fn) throw new Error('NEXTPROXY');
      if (pm.config && pm.config.matcher && ![].concat(pm.config.matcher).some(mt => matcherHit(mt, pathname))) return null;
      const url = 'http://localhost:3000' + path, res = await fn({ url: url, method: 'GET', headers: new Headers(o.headers || {}), nextUrl: new URL(url), cookies: cookieStore() });
      return res && typeof res.__to === 'string' && res.__to !== path ? res.__to : null;
    };
    const nearest = (map, dir) => { const parts = dir.split('/').filter(Boolean); for (let i = parts.length; i >= 0; i--) { const d = parts.slice(0, i).join('/'); if (map[d]) return map[d]; } return null; };
    const env = o.env || {}, publicEnv = {}; Object.keys(env).forEach(k => { if (/^NEXT_PUBLIC_/.test(k)) publicEnv[k] = env[k]; });
    const hist = [], waited = [];
    const quiet = fn => { const loud = console.error; console.error = function () { }; try { fn(); } finally { console.error = loud; } };
    const Link = props => { const rest = Object.assign({}, props); delete rest.children; delete rest.prefetch; delete rest.replace; delete rest.scroll; rest.href = String(props.href); rest.onClick = e => { e.preventDefault(); if (props.onClick) props.onClick(e); nav(String(props.href)); }; return React.createElement('a', rest, props.children); };
    Link.__nxClient = true; SimForm.__nxClient = true;
    const libs = {
      'next/link': { __esModule: true, default: Link },
      'next/navigation': { __esModule: true, useRouter: () => ({ push: p => { nav(String(p)); }, replace: p => { nav(String(p)); }, back: () => { if (hist.length > 1) { hist.pop(); nav(hist.pop()); } }, refresh: () => { nav(cur); }, prefetch: () => { } }), usePathname: () => cur.split('?')[0], useParams: () => curParams, useSearchParams: () => new URLSearchParams(cur.split('?')[1] || ''), notFound: () => { throw { __nx: 'nf' }; }, redirect: to => { throw { __nx: 'go', to: String(to) }; } },
      'next/server': { __esModule: true, NextResponse: SimResponse, after: job => { afterQ.push(job); } },
      'next/cache': { __esModule: true, revalidatePath: () => { Object.keys(cache).forEach(k => { delete cache[k]; }); stale = true; }, revalidateTag: tag => { clearTag(tag, true); }, updateTag: tag => { if (!inAct) throw new Error('NEXTUPDATETAG'); clearTag(tag, false); },
        refresh: () => { stale = true; }, cacheLife: () => { }, cacheTag: function () { if (!cacheNow) throw new Error('NEXTCACHETAG'); Array.prototype.forEach.call(arguments, t => cacheNow.tags.push(String(t))); } },
      'next/headers': { __esModule: true, cookies: () => { if (cacheNow) throw new Error('NEXTCACHEREQ'); if (afterPage) throw new Error('NEXTAFTERREQ'); return Promise.resolve(cookieStore()); }, headers: () => { if (cacheNow) throw new Error('NEXTCACHEREQ'); if (afterPage) throw new Error('NEXTAFTERREQ'); return Promise.resolve(new Headers(o.headers || {})); } },
      'next/image': { __esModule: true, default: NxImage }
    };
    /* next/image, with the checks Next.js makes in development: a size or fill, an alt, and a host that next.config.js allows. The picture
       itself is a grey stand-in of the right shape, since the preview can't fetch it. */
    let config = null;
    const nextConfig = () => {
      if (config) return config;
      config = {};
      const cf = names.find(f => /^next\.config\.(?:js|ts)$/.test(f));
      if (cf) { const mod = { exports: {} }, it = new Sval({ ecmaVer: 'latest', sandBox: true }); it.import({ module: mod, URL: URL, process: { env: Object.assign({ NODE_ENV: 'development' }, env) } }); it.run(c.js[cf]); config = it.exports.default || (mod.exports && Object.keys(mod.exports).length ? mod.exports : {}); }
      return config;
    };
    function NxImage(props) {
      const src = String(props.src && props.src.src ? props.src.src : props.src || ''), fill = !!props.fill;
      if (fill && props.width) throw new Error('Image with src "' + src + '" has both "width" and "fill" properties. Only one should be used.');
      if (fill && props.height) throw new Error('Image with src "' + src + '" has both "height" and "fill" properties. Only one should be used.');
      if (!fill && props.width === undefined) throw new Error('Image with src "' + src + '" is missing required "width" property.');
      if (!fill && props.height === undefined) throw new Error('Image with src "' + src + '" is missing required "height" property.');
      if (/^https?:\/\//.test(src) && !nxRemoteOk(((nextConfig().images || {}).remotePatterns), src)) throw new Error('Invalid src prop (' + src + ') on `next/image`, hostname "' + new URL(src).hostname + '" is not configured under images in your `next.config.js`\nSee more info: https://nextjs.org/docs/messages/next-image-unconfigured-host');
      if (props.alt === undefined) say('Image is missing required "alt" property. Please add Alternative Text to describe the image for screen readers and search engines.');
      const w = +props.width || 300, h = +props.height || 200, lazy = !props.preload && !props.priority && (props.loading === undefined || props.loading === 'lazy');
      const pic = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><rect width="100%" height="100%" fill="#dfe3ee"/></svg>');
      const style = fill ? { position: 'absolute', height: '100%', width: '100%', inset: 0, objectFit: props.style && props.style.objectFit, color: 'transparent' } : Object.assign({ color: 'transparent', maxWidth: '100%', height: 'auto' }, props.style || {});
      return React.createElement('img', { alt: props.alt, loading: lazy ? 'lazy' : undefined, width: fill ? undefined : props.width, height: fill ? undefined : props.height, decoding: 'async', 'data-nimg': fill ? 'fill' : '1', 'data-src': src, sizes: props.sizes, className: props.className, fetchpriority: props.fetchPriority, style: style, src: pic });
    }
    NxImage.__nxClient = true; NxImage.__nxSim = true;
    const resolveFile = (from, spec) => {
      let base;
      if (spec.slice(0, 2) === '@/') base = spec.slice(2);
      else { const parts = from.split('/').slice(0, -1); spec.split('/').forEach(x => { if (x === '..') parts.pop(); else if (x !== '.' && x !== '') parts.push(x); }); base = parts.join('/'); }
      return [base, base + '.js', base + '.jsx', base + '.ts', base + '.tsx', base + '/index.js', base + '/index.jsx'].find(t => t in files) || null;
    };
    const simFetch = async (input, init) => {
      init = init || {};
      const url = String(input && input.url ? input.url : input), local = url.replace(/^https?:\/\/localhost(:\d+)?/, '');
      if (local.charAt(0) === '/') {
        const mf = metaFiles[local.split('?')[0]];
        if (mf) {                                         // robots.js, sitemap.js and manifest.js answer at the addresses Next gives them
          const mm = load(mf.file); if (typeof mm.default !== 'function') throw new Error('NEXTNOEXPORT:' + mf.file);
          const data = await mm.default();
          return mf.kind === 'robots' ? new SimResponse(nxRobots(data || {}), { headers: { 'content-type': 'text/plain' } }) : mf.kind === 'sitemap' ? new SimResponse(nxSitemap(data || []), { headers: { 'content-type': 'application/xml' } }) : new SimResponse(JSON.stringify(data), { headers: { 'content-type': 'application/manifest+json' } });
        }
        const hit = find(apis, local);
        if (!hit) return new SimResponse('Not found', { status: 404 });
        const method = String(init.method || 'GET').toUpperCase(), hm = load(hit.r.file);
        let fn = hm[method];
        if (typeof fn !== 'function' && method === 'HEAD' && typeof hm.GET === 'function') fn = hm.GET;          // as Next does: HEAD is answered by GET, and OPTIONS lists what the route accepts
        if (typeof fn !== 'function' && method === 'OPTIONS') { const has = ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'PATCH'].filter(k => typeof hm[k] === 'function'); if (has.indexOf('GET') >= 0 && has.indexOf('HEAD') < 0) has.push('HEAD'); return new SimResponse(null, { status: 204, headers: { Allow: ['OPTIONS'].concat(has).sort().join(', ') } }); }
        if (typeof fn !== 'function') return new SimResponse(null, { status: 405 });
        inAct++; let res; try { res = await fn({ url: 'http://localhost:3000' + local, cookies: cookieStore(), method: method, headers: new Headers(init.headers || {}), json: () => Promise.resolve().then(() => JSON.parse(init.body || 'null')), text: () => Promise.resolve(String(init.body || '')), nextUrl: { pathname: local.split('?')[0], searchParams: new URLSearchParams(local.split('?')[1] || '') } }, { params: Promise.resolve(hit.params) }); } finally { inAct--; }
        await runAfter(false);
        return res instanceof SimResponse ? res : SimResponse.json(res);
      }
      if (o.net && Object.prototype.hasOwnProperty.call(o.net, url)) { if (/\/slow\//.test(url)) await new Promise(r => { timers.push(setTimeout(r, o.quick ? 160 : 900)); }); return SimResponse.json(o.net[url]); }
      if (/^https?:\/\/api\.loop\.dev\//.test(url)) return new SimResponse('Not found', { status: 404 });
      throw new TypeError('fetch failed');
    };
    /* A module that a Client Component imports, directly or through others, goes to the browser too, so `import "server-only"` anywhere
       along the way stops the build. The imports are read from the source, as a bundler would. */
    const serverOnly = (f, seen) => {
      if (seen[f]) return null; seen[f] = 1;
      const src = files[f] || '', re = /(?:import\s+(?:[^'"]*?\s+from\s+)?|require\s*\(\s*)['"]([^'"]+)['"]/g; let m;
      while ((m = re.exec(src))) { if (m[1] === 'server-only') return f; if (/^(\.|@\/)/.test(m[1])) { const t = resolveFile(f, m[1]); const bad = t && !isClient(t) && !isActions(t) ? serverOnly(t, seen) : null; if (bad) return bad; } }
      return null;
    };
    /* The browser's fetch: when a Route Handler throws, the server answers 500 and logs the error, as it would on a real server. */
    const clientFetch = async (input, init) => {
      try { return await simFetch(input, init); }
      catch (e) { const url = String(input && input.url ? input.url : input); if (!/^(\/|https?:\/\/localhost)/.test(url)) throw e; say('⨯ ' + errText(e)); return new SimResponse(null, { status: 500 }); }
    };
    const load = f => {
      if (mods[f]) return mods[f];
      const client = isClient(f), it = new Sval({ ecmaVer: 'latest', sandBox: true });
      mods[f] = {};
      it.import({ React: client ? ClientReact : ServerReact, console: { log: say, error: say, warn: say, info: say }, fetch: client ? clientFetch : simFetch, Response: SimResponse, JSON: JSON, Promise: Promise, process: { env: Object.assign({ NODE_ENV: 'development' }, client ? publicEnv : env) }, FormData: FormData, URL: URL, URLSearchParams: URLSearchParams, Headers: Headers, __cached: cached,
        setTimeout: (fn, ms) => { const id = setTimeout(fn, Math.min(+ms || 0, 5000)); timers.push(id); return id; }, clearTimeout: id => clearTimeout(id),
        setInterval: (fn, ms) => { const id = setInterval(fn, Math.max(+ms || 0, 50)); timers.push(id); return id; }, clearInterval: id => clearInterval(id),
        require: spec => {
          if (spec === 'react') return client ? ClientReact : ServerReact;
          if (libs[spec]) return libs[spec];
          if (spec === 'react-dom') return domLib(client);
          if (spec === 'server-only' && client) throw new Error('NEXTSERVERONLY:' + f);
          if (spec === 'server-only' || spec === 'client-only') return {};
          if (/^(\.|@\/)/.test(spec)) { const t = resolveFile(f, spec); if (!t) throw new Error('NEXTMOD:' + spec); if (client && !isActions(t)) { const bad = serverOnly(t, {}); if (bad) throw new Error('NEXTSERVERONLY:' + bad); } return load(t); }
          throw new Error('NEXTMOD:' + spec);
        } });
      it.run(c.js[f]);
      mods[f] = it.exports;
      if (client) Object.keys(it.exports).forEach(k => { if (typeof it.exports[k] === 'function') it.exports[k].__nxClient = true; });
      return mods[f];
    };
    /* ── Level 4: Server Components inside Server Components, and streaming ──
       A Server Component's output is walked before it's drawn: every Server Component in it is called, and awaited if it's async, so the
       page waits for it. A <Suspense> stops the walk. In its place goes a Stream, which shows the fallback at once, walks its own part in
       the background, and swaps it in when it's ready, as Next streams the slow parts of a page. Client Components are left for React to
       draw, but the Server Components handed to them as children are walked too. */
    let streams = 0;
    const serverFn = t => typeof t === 'function' && !t.__nxClient && !(t.prototype && t.prototype.isReactComponent);
    const resolveTree = async node => {
      if (Array.isArray(node)) return Promise.all(node.map(resolveTree));
      if (!React.isValidElement(node)) return node;
      const t = node.type;
      if (t === React.Suspense) return React.createElement(Stream, { key: 'nxs' + (++streams), fallback: node.props.fallback, tree: node.props.children });
      if (serverFn(t)) {
        for (let tries = 0; ; tries++) {           // a component that used use() on a promise not yet settled is tried again once it has
          try { return resolveTree(await t(node.props)); }
          catch (e) { if (!(e && typeof e.then === 'function') || tries > 20) throw e; try { await e; } catch (e2) { } }
        }
      }
      if (typeof t === 'function' && t.__nxClient && !t.__nxSim && !sentEls.has(node)) {   // a Client Component: what it's given is sent to the browser
        sentEls.add(node);
        const sent = {}; Object.keys(node.props).forEach(k => { if (k !== 'children') sent[k] = node.props[k]; });
        let text; try { text = JSON.stringify(sent, (k, v) => typeof v === 'function' ? '$F' : v); } catch (e) { text = '{}'; }
        payload.push({ name: t.displayName || t.name || 'Component', props: text });
      }
      const kids = node.props.children;
      if (kids === undefined || kids === null || typeof kids !== 'object') return node;
      return React.cloneElement(node, { children: await resolveTree(kids) });
    };
    function Stream(props) {
      const st = React.useState(null);
      React.useEffect(() => {
        let on = true;
        resolveTree(props.tree).then(x => { if (on && alive) st[1]({ el: x }); runAfter(true); }, e => { if (on && alive) st[1]({ err: e }); });
        return () => { on = false; };
      }, [props.tree]);
      if (st[0] && st[0].err) throw st[0].err;
      const fb = props.fallback === undefined ? null : props.fallback;
      return st[0] ? React.createElement(React.Suspense, { fallback: fb }, st[0].el) : fb;
    }
    Stream.__nxClient = true; Stream.__nxSim = true; Link.__nxSim = true; SimForm.__nxSim = true;
    const call = async (f, Comp, props) => isClient(f) ? React.createElement(Comp, props) : await resolveTree(await Comp(props));
    const build = async (path, waiting) => {
      const hit = find(pages, path); let el = null, title = '';
      const args = () => ({ params: Promise.resolve(hit ? hit.params : {}), searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(path.split('?')[1] || ''))) });
      const mds = [];
      const meta = async m => {                           // a title from metadata or generateMetadata; a layout's template wraps the title of what's inside it
        let md = m && m.metadata;
        if (m && typeof m.generateMetadata === 'function') md = await m.generateMetadata(args());
        if (md && typeof md === 'object') mds.unshift(md);
        const t = md && md.title;
        if (t && typeof t === 'object') title = title ? (t.template ? String(t.template).replace('%s', title) : title) : String(t.default || '');
        else if (t && !title) title = String(t);
      };
      try {
        if (!hit) {
          const raw = path.split('?')[0];
          if (!waiting && (metaFiles[raw] || find(apis, path))) {     // an address with a route, but no page: the browser shows what the route answers
            const res = await simFetch(path), body = await res.text();
            return { el: React.createElement('pre', { className: 'nx-raw' }, body), title: raw.split('/').pop(), raw: true };
          }
          throw { __nx: 'nf' };
        }
        curParams = hit.params;
        if (waiting) { const lm0 = load(waiting); if (typeof lm0.default !== 'function') throw new Error('NEXTNOEXPORT:' + waiting); el = await call(waiting, lm0.default, {}); }
        else {
          const mod = load(hit.r.file);
          if (typeof mod.default !== 'function') throw new Error('NEXTNOEXPORT:' + hit.r.file);
          if (mod.dynamicParams === false && typeof mod.generateStaticParams === 'function') {   // only the params generateStaticParams lists; any other is a 404
            const made = nxArr(await mod.generateStaticParams({ params: {} }));
            if (!made.some(p => Object.keys(hit.params).every(k => p && String(p[k]) === String(hit.params[k])))) throw { __nx: 'nf' };
          }
          el = await call(hit.r.file, mod.default, args());
          await meta(mod);
        }
      } catch (e) {
        if (e && e.__nx === 'go') return { go: e.to };
        const ef = hit && !(e && e.__nx) ? nearest(errors, hit.r.dir) : null;
        if (ef) {                                         // error.js catches what the page threw, and shows something calmer in its place
          if (!isClient(ef)) throw new Error('NEXTERRCLIENT:' + ef);
          const em = load(ef); if (typeof em.default !== 'function') throw new Error('NEXTNOEXPORT:' + ef);
          say('Caught by ' + ef + ': ' + ((e && e.message) || e));
          /* As in Next.js 16.3 and later: retry fetches the page again and draws it; reset only clears the boundary and redraws what the
             server already sent, so an error the page threw on the server simply shows again, and nothing here changes. */
          el = React.createElement(em.default, { error: e instanceof Error ? e : new Error(String(e)), retry: () => { nav(cur); }, reset: () => { } }); title = 'Error';
        } else
        if (!(e && e.__nx === 'nf')) throw e; else {
        title = '404: This page could not be found';
        const nff = hit ? nearest(notFounds, hit.r.dir) : notFoundFile;
        if (nff) { const nf = load(nff); if (typeof nf.default !== 'function') throw new Error('NEXTNOEXPORT:' + nff); el = await call(nff, nf.default, {}); }
        else el = React.createElement('div', { className: 'nx-404' }, React.createElement('h1', null, '404'), React.createElement('p', null, 'This page could not be found.'));
        }
      }
      const dirs = [''];
      if (hit) hit.r.dir.split('/').filter(Boolean).reduce((acc, x) => { const d = acc ? acc + '/' + x : x; dirs.push(d); return d; }, '');
      for (let i = dirs.length - 1; i >= 0; i--) {
        const lf = layouts[dirs[i]]; if (!lf) continue;
        const lm = load(lf);
        if (typeof lm.default !== 'function') throw new Error('NEXTNOEXPORT:' + lf);
        el = await call(lf, lm.default, { children: el, params: Promise.resolve(hit ? hit.params : {}) });
        await meta(lm);
      }
      const merged = {}; mds.forEach(md => Object.keys(md).forEach(k => { if (k !== 'title') merged[k] = md[k]; }));   // shallow: a later segment's openGraph replaces the whole of an earlier one
      return { el: el, title: title || 'Next app', head: nxHead(merged, title || 'Next app') };
    };
    // the frame: a browser bar, then the page
    if (frame.__un) frame.__un();
    const fresh = !frame.shadowRoot, shadow = frame.shadowRoot || frame.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<style>' + PV_BASE + JSX_BASE + NX_BASE + (o.css || '') + '</style><div class="nx-bar"><span class="nx-tab"></span><span class="nx-url"></span></div><div class="pv-page"></div>';
    if (fresh) {
      shadow.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a'); if (!a || e.defaultPrevented) return; e.preventDefault(); const h = a.getAttribute('href') || ''; if (h.charAt(0) === '/' && frame.__nav) frame.__nav(h); else toast('Links to other sites are switched off in the preview'); });
      shadow.addEventListener('submit', e => { if (frame.__act) frame.__act(e); }, true);
      shadow.addEventListener('submit', e => { e.preventDefault(); });
    }
    const page = shadow.querySelector('.pv-page'), urlEl = shadow.querySelector('.nx-url'), tabEl = shadow.querySelector('.nx-tab');
    class Boundary extends React.Component {
      constructor(props) { super(props); this.state = { bad: false }; }
      static getDerivedStateFromError() { return { bad: true }; }
      componentDidCatch(e) { caught = e; lastErr = e; crashes++; if (o.onError) o.onError(e); }
      render() { return this.state.bad ? null : this.props.children; }
    }
    root = ReactDOM.createRoot(page);
    function nav(path) {
      pending = pending.then(async () => {
        if (!alive) return;
        reqMemo = new Map(); payload = []; sentEls = new WeakSet();
        let out, hops = 0;
        lastErr = null;
        const show = (el, title) => { urlEl.textContent = 'localhost:3000' + (path === '/' ? '' : path); tabEl.textContent = title; caught = null; quiet(() => { try { ReactDOM.flushSync(() => root.render(React.createElement(Boundary, { key: 'b' + crashes }, el))); } catch (e) { caught = caught || e; lastErr = lastErr || e; } }); };
        const h0 = find(pages, path), lf0 = h0 && !proxyFile ? nearest(loadings, h0.r.dir) : null;
        if (lf0) { try { const w = await build(path, lf0); if (w.el && alive) { show(w.el, 'Loading…'); waited.push(path); await new Promise(r => setTimeout(r, 30)); } } catch (e) { } }
        try { let to, ph = 0; while ((to = await runProxy(path)) && ph++ < 5) path = to; out = await build(path); while (out.go && hops++ < 5) { path = out.go; while ((to = await runProxy(path)) && ph++ < 9) path = to; out = await build(path); } }
        catch (e) { lastErr = e; if (o.onError) o.onError(e); out = { el: null, title: 'Error' }; }
        if (!alive) return;
        cur = path; hist.push(path); curTitle = out.title; head = out.head || [];
        if (/payload/.test(o.show || '')) payload.forEach(x => say('Sent to the browser: <' + x.name + '> ' + x.props));
        if (head.warn) say('⚠ ' + head.warn);           // as the development server warns, once
        if (/head/.test(o.show || '') && !out.raw) say('<head> for ' + path + ':\n' + head.map(nxTagText).join('\n'));
        urlEl.textContent = 'localhost:3000' + (path === '/' ? '' : path); tabEl.textContent = out.title;
        caught = null;
        quiet(() => { try { ReactDOM.flushSync(() => root.render(React.createElement(Boundary, { key: 'b' + crashes }, out.el))); } catch (e) { caught = caught || e; lastErr = lastErr || e; } });
        // as in Next itself, the root layout has to supply the html and body tags
        await runAfter(true);                            // after(): what the page scheduled runs once it has been sent
        if (!lastErr && !out.raw && layouts[''] && !page.querySelector('html body')) { lastErr = new Error('NEXTROOT'); if (o.onError) o.onError(lastErr); }
      });
      return pending;
    }
    frame.__nav = nav;
    const propsOf = el => { const k = el ? Object.keys(el).find(x => x.indexOf('__reactProps$') === 0) : null; return k ? el[k] : null; };
    frame.__act = e => {
      const form = e.target, fp = propsOf(form), bp = propsOf(e.submitter);
      const fn = bp && typeof bp.formAction === 'function' ? bp.formAction : fp && typeof fp.action === 'function' ? fp.action : null;
      if (!fn) {                                          // an ordinary search form: its fields go into the address, and the app moves there
        const act = form.getAttribute('action'), method = (form.getAttribute('method') || 'get').toLowerCase();
        if (act !== null && method === 'get' && (act === '' || act.charAt(0) === '/')) { e.preventDefault(); e.stopPropagation(); const qs = new URLSearchParams(new FormData(form)).toString(); acting = nav((act ? act.split('?')[0] : cur.split('?')[0]) + (qs ? '?' + qs : '')); }
        return;
      }
      e.preventDefault(); e.stopPropagation();
      let data; try { data = new FormData(form, e.submitter || undefined); } catch (e0) { data = new FormData(form); }   // the button that was pressed sends its name and value too
      if (e.submitter && e.submitter.name) data.append(e.submitter.name, e.submitter.value);
      const before = acting;
      acting = (async () => {
        if (before) await before;
        let to = null; stale = false; lastErr = null;
        inAct++;
        try { await fn(data); try { form.reset(); } catch (e2) { } }
        catch (err) { if (err && err.__nx === 'go') to = err.to; else if (err && err.__nx === 'nf') to = '/__missing__'; else { lastErr = err; if (o.onError) o.onError(err); return; } }
        finally { inAct--; }
        await runAfter(false);
        if (to !== null) await nav(to); else if (stale) await nav(cur);     // the page is only drawn again if the function asked for fresh data
        actBus.slice().forEach(f => { try { f(); } catch (e3) { } });       // what useOptimistic was showing in the meantime gives way to the real thing
      })();
    };
    const unmount = () => { alive = false; timers.forEach(id => { clearTimeout(id); clearInterval(id); }); quiet(() => { try { root.unmount(); } catch (e) { } }); if (frame.__un === unmount) { frame.__un = null; frame.__nav = null; frame.__act = null; } };
    frame.__un = unmount;
    await nav(o.path || '/');
    const api = { page: page, logs: logs, unmount: unmount, nav: nav, where: () => cur, title: () => curTitle, api: (path, init) => simFetch(path, init), settled: () => Promise.resolve(acting).then(() => pending), error: () => lastErr, waited: () => waited, cookies: () => Object.assign({}, jar), payload: () => payload.slice(), head: () => head.slice() };
    if (lastErr) return Object.assign(api, { err: errText(lastErr) });
    return Object.assign(api, { ok: true });
  }
  /* Judges a Next task by visiting addresses, pressing links, and calling route handlers. */
  async function checkNext(s, code) {
    let i;
    if (!(await loadReact())) return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
    const asMsg = (e, line) => { const f = friendlyNext(e, code, line); return f.name + (f.line ? ' on line ' + f.line : '') + '. ' + f.tip; };
    const pre = compileNext(code);
    if (pre.err) return { ok: false, kind: 'dom', msg: asMsg(pre.err, pre.line) };
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-9999px;top:0;width:320px;visibility:hidden';
    document.body.appendChild(host);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let fail = '', thrown = null;
    const onErr = ev => { thrown = ev.error || ev.message; if (ev.preventDefault) ev.preventDefault(); };
    window.addEventListener('error', onErr);
    let m = null;
    try {                                                 // whatever happens in here, the listener and the hidden page are cleared away afterwards
    const flow = s.flow || [{ dom: s.dom || [] }], skip = flow[0] && flow[0].go && !flow[0].during ? 1 : 0, first = skip ? flow[0].go : '/';
    m = await mountNext(host, code, { css: s.css, net: s.net, env: s.env, cookies: s.cookies, headers: s.headers, path: first, quick: true });
    if (m.err === 'ENGINE') return { ok: false, kind: 'err', res: { err: 'ENGINE' } };
    if (m.err) fail = asMsg(m.err, m.line);
    for (i = skip; i < flow.length && !fail; i++) {
      const st = flow[i];
      if (st.dom) fail = domFail(m.page, st.dom);
      else if (st.go && st.during) { const pn = m.nav(st.go); await wait(90); fail = domFail(m.page, st.during); await pn; await wait(25); }
      else if (st.go) { await m.nav(st.go); await wait(25); }
      else if (st.wait) await wait(st.wait);
      else if (st.click) { const b = st.nth ? m.page.querySelectorAll(st.click)[st.nth] : m.page.querySelector(st.click); if (!b) fail = st.msg || 'There should be something to press here.'; else if (st.during) { b.click(); await wait(st.after || 70); fail = domFail(m.page, st.during); await m.settled(); await wait(25); } else { b.click(); await wait(25); await m.settled(); await wait(25); } }
      else if (st.type) {
        const box = m.page.querySelector(st.type[0]);
        if (!box) fail = st.msg || 'There should be a box to type in.';
        else { Object.getOwnPropertyDescriptor(box.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(box, st.type[1]); box.dispatchEvent(new Event('input', { bubbles: true })); await wait(25); }
      }
      else if (st.cookie) { const jar = m.cookies ? m.cookies() : {}, has = Object.prototype.hasOwnProperty.call(jar, st.cookie[0]), want = st.cookie[1]; if (want === null ? has : !has || (want !== true && jar[st.cookie[0]] !== String(want))) fail = st.msg || (want === null ? 'The `' + st.cookie[0] + '` cookie should be gone by now.' : 'There should be a cookie called `' + st.cookie[0] + '` by now.'); }
      else if (st.url) { if (m.where().split('?')[0] !== st.url) fail = st.msg || 'That should lead to ' + st.url + ', and it led to ' + m.where() + '.'; }
      else if (st.title) { if (m.title().trim().toLowerCase() !== st.title.toLowerCase() && !(st.title === '404' && /^404/.test(m.title()))) fail = st.msg || 'The page’s title should be ' + st.title + '.'; }
      else if (st.api) {
        // { api, method, body (sent as JSON) or raw (sent as it is), headers, status, json, text, header: { name: value or /pattern/ or null } }
        let res = null, data, bad = '', body = '';
        try { res = await m.api(st.api, { method: st.method || 'GET', headers: st.headers, body: st.raw !== undefined ? st.raw : st.body === undefined ? undefined : JSON.stringify(st.body) }); body = await res.text(); if ('json' in st) data = JSON.parse(body); } catch (e) { bad = errText(e); }
        const hd = st.header || {}, hbad = Object.keys(hd).find(k => { const v = res && res.headers.get(k); return hd[k] === null ? v !== null : v === null || !(typeof hd[k] === 'string' ? v === hd[k] : hd[k].test(v)); });
        if (bad && !res) fail = asMsg(bad) + (st.msg ? ' ' + st.msg : '');      // the handler threw: say what went wrong, then what was wanted
        else if (res.status !== (st.status || 200)) fail = st.msg || (res.status === 404 ? 'Nothing answers at ' + st.api + ' yet. It needs a `route.js` file in the matching folder.' : res.status === 405 ? 'The route exists, but doesn’t export a function called ' + (st.method || 'GET') + '.' : 'The route answered with status ' + res.status + '.');
        else if ('json' in st && (bad || JSON.stringify(data) !== JSON.stringify(st.json))) fail = st.msg || 'The route should answer with ' + JSON.stringify(st.json) + '.';
        else if (st.text !== undefined && (typeof st.text === 'string' ? body !== st.text : !st.text.test(body))) fail = st.msg || 'The answer’s text isn’t what it should be.';
        else if (hbad) fail = st.hmsg || st.msg || 'The answer should have the header ' + hbad + '.';
      }
      else if (st.payload) {                              // { payload: /pattern/, none: true }: what was sent to the browser for the Client Components
        const sent = (m.payload ? m.payload() : []).map(x => '<' + x.name + '> ' + x.props).join('\n'), hit = st.payload.test(sent);
        if (st.none ? hit : !hit) fail = st.msg || 'That isn’t what the browser should be sent.';
      }
      else if (st.head) {                                 // { head: [dom rules] }: the tags in the page’s head
        const hel = document.createElement('div');
        (m.head ? m.head() : []).forEach(t => { const e = document.createElement(t.tag === 'title' ? 'x-title' : t.tag); Object.keys(t.attrs).forEach(k => { if (k === 'text') e.textContent = t.attrs[k]; else e.setAttribute(k, t.attrs[k]); }); hel.appendChild(e); });
        fail = domFail(hel, st.head);
      }
      if (!fail && m.error && m.error()) fail = asMsg(errText(m.error()));
      if (!fail && thrown) fail = asMsg(errText(thrown));
    }
    return fail ? { ok: false, kind: 'dom', msg: fail } : { ok: true };
    } catch (e) { return { ok: false, kind: 'dom', msg: 'That couldn’t be checked: ' + errText(e) + '. Press Check to try again.' }; }
    finally { window.removeEventListener('error', onErr); if (m && m.unmount) { try { m.unmount(); } catch (e) { /* already gone */ } } host.remove(); }
  }
  const isRx = lang => lang === 'jsx' || lang === 'next';
  /* The checklist shared by page tasks and React tasks. Returns the first failing rule's message, or ''. */
  function domFail(page, rules) {
    const text = e => e.textContent.replace(/\s+/g, ' ').trim();
    const same = (el, prop, val, want) => {
      const probe = document.createElement('x-probe');
      probe.style.display = 'block'; if (/^border.*width$/.test(prop)) probe.style.borderStyle = 'solid';
      page.appendChild(probe); probe.style.setProperty(prop, val);
      const a = getComputedStyle(probe).getPropertyValue(prop), b = getComputedStyle(el).getPropertyValue(prop);
      probe.remove();
      return (a === b) === want;
    };
    const attrOk = (el, k, want) => {
      const v = k === 'value' && 'value' in el ? el.value : el.getAttribute(el.tagName === 'IMG' && k === 'src' && el.hasAttribute('data-src') ? 'data-src' : k);
      return v !== null && (typeof want === 'string' ? String(v).trim() === want : want.test(v));
    };
    let fail = '';
    (rules || []).some(r => {
      let els = [];
      try { els = r.sel === 'body' ? [page] : Array.prototype.slice.call(page.querySelectorAll(r.sel)); } catch (e) { }
      if (r.text !== undefined) els = els.filter(e => typeof r.text === 'string' ? text(e).toLowerCase() === r.text.toLowerCase() : r.text.test(text(e)));
      if (r.attr) els = els.filter(e => Object.keys(r.attr).every(k => attrOk(e, k, r.attr[k])));
      ['name', 'described'].forEach(k => { if (r[k] !== undefined) els = els.filter(e => { const t = a11yText(e, k); return typeof r[k] === 'string' ? t.toLowerCase() === r[k].toLowerCase() : r[k].test(t); }); });   // what a screen reader says it is, and what it adds
      if (r.fills) els = els.filter(e => { const c = page.querySelector(r.fills); if (!c) return false; const cs = getComputedStyle(c); return e.getBoundingClientRect().width >= c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2; });
      if (r.css) els = els.filter(e => Object.keys(r.css).every(k => same(e, k, r.css[k], true)));
      if (r.cssNot) els = els.filter(e => Object.keys(r.cssNot).every(k => same(e, k, r.cssNot[k], false)));
      const ok = r.count !== undefined ? els.length === r.count : els.length >= 1;
      if (!ok) fail = r.msg;
      return !ok;
    });
    return fail;
  }
  function checkHtml(s, code) {
    let i;
    for (i = 0; i < (s.must || []).length; i++) if (!s.must[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.must[i][1] };
    for (i = 0; i < (s.mustNot || []).length; i++) if (s.mustNot[i][0].test(code)) return { ok: false, kind: 'dom', msg: s.mustNot[i][1] };
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-9999px;top:0;width:320px;visibility:hidden';
    document.body.appendChild(host);
    const fail = domFail(renderPage(host, code).page, s.dom);
    host.remove();
    return fail ? { ok: false, kind: 'dom', msg: fail } : { ok: true };
  }
  /* ── Excel: a small grid whose formulas are really worked out ── */
  function xlGrid(ev, hot) {
    hot = Object.assign({}, hot);
    (ev.spilled || []).forEach(k => { if (!hot[k]) hot[k] = 'spill'; });
    const rows = Math.max(ev.rows, 2), cols = Math.max(ev.cols, 2);
    let h = '<div class="xl-wrap" tabindex="0" role="group" aria-label="Sheet"><table class="xl"><thead><tr><td class="corner"></td>', r, c;
    for (c = 1; c <= cols; c++) h += '<th scope="col">' + K.xl.colName(c) + '</th>';
    h += '</tr></thead><tbody>';
    for (r = 1; r <= rows; r++) {
      h += '<tr><th scope="row">' + r + '</th>';
      for (c = 1; c <= cols; c++) { const k = K.xl.colName(c) + r, kind = ev.kinds[k] || ''; h += '<td class="' + (kind === 'n' ? 'n' : kind === 'e' ? 'e' : kind === 'b' ? 'b' : '') + (hot[k] ? ' ' + hot[k] : '') + '">' + esc(ev.vals[k] || '') + '</td>'; }
      h += '</tr>';
    }
    return h + '</tbody></table></div>' + ((ev.names || []).length ? '<p class="xl-names">' + ev.names.map(n => '<b class="mono">' + esc(n[0]) + '</b> is the name of ' + esc(n[1])).join(' · ') + '</p>' : '');
  }
  const xlFirst = code => (String(code).split('\n').filter(l => l.trim())[0] || '').trim();
  /* A worked example: the sheet with its formula cells empty, or (with run) worked out. */
  function xlExample(box, s, run) {
    const sc = K.xl.script(s.code), cells = K.xl.build(s.sheet, null, s.names), hot = {};
    sc.order.forEach(k => { hot[k] = run ? 'new' : 'hot'; cells[k] = run ? sc.cells[k] : ''; });
    const ev = K.xl.evaluate(cells);
    box.innerHTML = xlGrid(ev, hot);
    return { ev: ev, order: sc.order };
  }
  const xlGoal = s => { const t = (s.fill || [s.cell]).concat(s.also || []), ev = K.xl.evaluate(K.xl.place(s, s.sol)); return t.map(c => c + ': ' + (ev.vals[c] === undefined || ev.vals[c] === '' ? '(empty)' : ev.vals[c])).join('\n'); };
  /* The panel under the formula bar. In a task (ctx) the formula goes into the target cells; in the playground the text is a whole sheet. */
  function XlOut(host, ctx) {
    host.innerHTML = '<div class="con pv xlp"><div class="con-head"><span>Sheet</span><div class="con-act"></div></div><div class="xl-host"></div><div class="pv-note"></div></div>';
    const grid = $('.xl-host', host), act = $('.con-act', host), note = $('.pv-note', host);
    const targets = ctx ? (ctx.fill || [ctx.cell]) : [];
    const blank = () => { const cells = K.xl.build(ctx.sheet, null, ctx.names), hot = {}; targets.forEach(t => { cells[t] = ''; hot[t] = 'hot'; }); grid.innerHTML = xlGrid(K.xl.evaluate(cells), hot); };
    const api = {
      clear() { act.innerHTML = ''; note.innerHTML = ''; },
      out() { }, flush() { }, diff() { },
      add(html) { const d = document.createElement('div'); d.innerHTML = html; note.appendChild(d); return d; },
      error(f) { api.add('<div class="con-tip">' + inline(f.tip) + '</div>'); },
      input() { return Promise.resolve(''); },
      action(label, fn) { act.innerHTML = '<button type="button" class="key sm k2" data-tutor>' + label + '</button>'; act.firstChild.onclick = fn; },
      render(code) {
        let cells, marks, hot = {};
        if (ctx) {
          const f = xlFirst(code), syn = f.charAt(0) !== '=' ? 'A formula always starts with an equals sign.' : K.xl.syntaxOf(f);
          if (syn) { blank(); api.add('<div class="con-tip">' + esc(syn) + '</div>'); return { err: 'XL', text: '' }; }
          cells = K.xl.place(ctx, f); marks = targets;
        } else {
          const sc = K.xl.script(code); cells = sc.cells;
          marks = sc.order.filter(k => typeof cells[k] === 'string' && cells[k].charAt(0) === '=');
          if (!sc.order.length) { grid.innerHTML = ''; api.add('<div class="con-tip">Write one cell on each line, like `A1: 5` or `B2: =A1*2`.</div>'.replace(/`([^`]+)`/g, '<code>$1</code>')); return { err: 'XL', text: '' }; }
          const badly = marks.find(k => K.xl.syntaxOf(cells[k]));
          if (badly) api.add('<div class="con-tip">' + esc(badly + ': ' + K.xl.syntaxOf(cells[badly])) + '</div>');
        }
        marks.forEach(t => { hot[t] = 'new'; });
        const ev = K.xl.evaluate(cells);
        grid.innerHTML = xlGrid(ev, hot);
        const bad = marks.find(t => ev.kinds[t] === 'e' && ev.vals[t] !== '#SYNTAX');
        if (bad) api.add('<div class="con-tip">' + esc(bad + ' shows ' + ev.vals[bad] + '. ' + (K.xl.TIPS[ev.vals[bad]] || '')) + '</div>');
        return { err: null, text: marks.map(t => t + ' = ' + ev.vals[t]).join('\n') };
      },
      reveal() { peek(host); }
    };
    if (ctx) blank(); else grid.innerHTML = '<p class="con-idle pv-idle">Press Run to work the sheet out.</p>';
    return api;
  }
  function Preview(host, lang) {
    host.innerHTML = '<div class="con pv"><div class="con-head"><span>Preview</span><div class="con-act"></div></div><p class="con-idle pv-idle">Press Run to see your page.</p><div class="pv-frame" hidden></div><div class="pv-note"></div></div>';
    const frame = $('.pv-frame', host), act = $('.con-act', host), note = $('.pv-note', host), head = $('.con-head span', host);
    const api = {
      clear() { act.innerHTML = ''; note.innerHTML = ''; },
      out() { }, flush() { }, diff() { },
      add(html) { const d = document.createElement('div'); d.innerHTML = html; note.appendChild(d); return d; },
      error(f) { api.add('<div class="con-tip">' + inline(f.tip) + '</div>'); },
      input() { return Promise.resolve(''); },
      action(label, fn) { act.innerHTML = '<button type="button" class="key sm k2" data-tutor>' + label + '</button>'; act.firstChild.onclick = fn; },
      render(code) {
        $('.pv-idle', host).hidden = true; frame.hidden = false;
        if (!isRx(lang)) { const r = renderPage(frame, code); head.textContent = r.title ? 'Preview: ' + r.title : 'Preview'; return null; }
        let logEl = null;
        const onLog = t => { if (!logEl) { logEl = api.add('<pre class="pv-log"></pre>').firstChild; } logEl.textContent += t + '\n'; };
        if (api.stored && !frame.__store) frame.__store = Object.assign({}, api.stored);      // what a task says is already saved in the browser
        const told = {};
        const onThrow = e => {                             // something a press or a keystroke ran has thrown: explain it once, under the preview
          const f = friendlyNext(errText(e), code), k = f.name + '|' + f.tip; if (told[k]) return; told[k] = 1;
          api.add('<p class="con-note"><b>' + esc(f.name) + '</b>' + (f.detail ? ': ' + esc(f.detail) : '') + '</p>'); api.error(f);
        };
        return (lang === 'next' ? mountNext : mountJsx)(frame, code, { css: api.css, net: api.net, env: api.env, cookies: api.cookies, headers: api.headers, show: api.show, onLog: onLog, onThrow: onThrow }).then(r => {
          if (r.err) { frame.hidden = !r.page; const f = friendlyNext(r.err, code, r.line); api.add('<p class="con-note"><b>' + esc(f.name) + (f.line ? ' on line ' + f.line : '') + '</b>' + (f.detail ? ': ' + esc(f.detail) : '') + '</p>'); api.error(f); }
          return r;
        });
      },
      reveal() { peek(host); }
    };
    return api;
  }
  const makeOut = (host, idle, lang, ctx) => lang === 'xl' ? XlOut(host, ctx) : lang === 'html' || isRx(lang) ? Preview(host, lang) : Console(host, idle || (isSql(lang) ? 'Press Run to see the answer.' : lang === 'git' ? 'Press Run to see what Git says.' : lang === 'rs' ? 'Press Run to send your commands to the device.' : lang === 'win' ? 'Press Run to send your commands to the practice PC.' : isSh(lang) ? 'Press Run to send your commands to the practice machine.' : lang === 'pc' ? 'Press Run to check the build.' : lang === 'cw' ? 'Press Run to see what it does.' : lang === 'cf' ? 'Press Run to send the request.' : ''), isSql(lang) ? 'Result' : lang === 'rs' ? 'Console' : isTerm(lang) ? 'Terminal' : lang === 'pc' ? 'Build check' : lang === 'cw' ? 'Output' : lang === 'cf' ? 'Response' : 'Console');

  /* ───────── editor ───────── */
  const KEYS = {
    py: ['⇥', '(', ')', '"', ':', '=', '#', '+', '-', '*', '/', '<', '>', '%', '[', ']', '{', '}', '_', "'", ',', '.', '!'],
    js: ['⇥', '(', ')', '{', '}', '"', ';', '=', '`', '$', '+', '-', '*', '/', '<', '>', '!', '%', '[', ']', "'", '.', ',', '&', '|', '_'],
    sql: ['SELECT ', 'FROM ', 'WHERE ', '*', ',', "'", '=', '(', ')', ';', '<', '>', 'ORDER BY ', 'AND ', 'OR ', 'LIMIT ', 'GROUP BY ', 'COUNT(*)', 'AS ', 'JOIN ', 'ON ', 'DESC', '.', '%', '||', '_'],
    html: ['⇥', '<', '>', '/', '"', '=', '{', '}', ':', ';', '.', '#', '-', '(', ')', '!', '%', ','],
    jsx: ['⇥', '<', '>', '/', '{', '}', '(', ')', '=', '"', ';', "'", '.', ',', '[', ']', '`', '$', '+', '-', '!', '?', ':', '&', '|', '*'],
    xl: ['=', '(', ')', ':', ',', '"', '$', '+', '-', '*', '/', '&', '<', '>', '%', '^', '.'],
    git: ['-', '"', '.', '>', '/', '_', ':', '~', '=', '@'],
    sh: ['-', '|', '>', '/', '.', '~', '"', '*', '_', '$', "'", '=', ':', '&', ';', '<', '+', '%', '(', ')'],
    pc: [':', '-', '?', '#'],
    rs: ['?', '.', '/', ':', '-', '|', '#', '!', '_'],
    cw: ['=', ':', '#', '_', '-', '(', ')', '+', '"', '@', '0', '1'],
    win: ['\\', '/', '.', ':', '"', '*', '-', '>', '|', '_', '%', '?', '$', '{', '}', '(', ')', "'", ','],
    tsql: ["'", ',', '(', ')', '@', '=', '*', ';', '.', '<', '>', '+', '-', '_', '#', '%', '[', ']'],
    cf: ['⇥', '(', ')', '{', '}', '"', ';', '=', '.', ',', ':', '/', '?', '!', '+', '-', '[', ']', '`', '$', "'", '<', '>', '&', '|', '*', '_'],
    next: ['⇥', '<', '>', '/', '{', '}', '(', ')', '=', '"', ';', "'", '.', ',', '[', ']', '`', '$', '+', '-', '!', '?', ':', '&', '|', '*', '@']
  };
  KEYS.net = KEYS.sec = KEYS.sh;
  KEYS.mpy = KEYS.py;
  KEYS.ts = ['⇥', '(', ')', '{', '}', ':', '"', ';', '=', '|', '<', '>', '[', ']', '`', '$', '?', '+', '-', '*', '/', '!', "'", '.', ',', '&', '_'];   // TypeScript: JavaScript's, with the colon and bar of types near the front
  KEYS.lua = ['⇥', '(', ')', '"', '=', '.', ',', '{', '}', '[', ']', '#', '~', '<', '>', '+', '-', '*', '/', '%', '^', ':', "'", '_'];   // Lua: no semicolons or arrows; # for length and ~ for not equal
  const VOID = ['br', 'img', 'hr', 'input', 'meta', 'link'];
  /* Words the key row can finish for you. `words` follow anything, `dot` follows a full stop, `tags` follow an angle bracket. */
  const WORDS = {
    py: { words: ['print(', 'input(', 'if ', 'else:', 'elif ', 'for ', 'while ', 'in ', 'range(', 'def ', 'return ', 'len(', 'int(', 'str(', 'float(', 'True', 'False', 'None', 'and ', 'or ', 'not ', 'import ', 'from ', 'class ', 'self', 'try:', 'except ', 'finally:', 'raise ', 'break', 'continue', 'pass', 'lambda ', 'yield ', 'sorted(', 'sum(', 'min(', 'max(', 'list(', 'dict(', 'set(', 'enumerate(', 'zip(', 'abs(', 'round(', 'assert ', 'as ', 'is ', 'ValueError', 'KeyError', 'ZeroDivisionError', 'TypeError', '__init__', '__str__', '__len__', 'super()', 'isinstance(', 'any(', 'all(', 'map(', 'filter(', 'next(', 'reverse=True', 'key='],
      dot: ['append(', 'pop(', 'upper()', 'lower()', 'strip()', 'split(', 'join(', 'replace(', 'count(', 'index(', 'items()', 'keys()', 'values()', 'get(', 'sort(', 'remove(', 'insert(', 'title()', 'startswith(', 'endswith(', 'add(', 'popleft()', 'extend(', 'reverse()', 'capitalize()', 'find('] },
    js: { words: ['console.log(', 'let ', 'const ', 'function ', 'return ', 'if (', 'else ', 'for (', 'while (', 'of ', 'true', 'false', 'null', 'undefined', 'new ', 'class ', 'constructor(', 'this', 'extends ', 'super(', 'try ', 'catch (', 'finally ', 'throw ', 'break', 'continue', 'typeof ', 'async ', 'await ', 'Math.', 'Number(', 'String(', 'Object.', 'JSON.', 'Error(', 'Promise', 'setTimeout(', 'static ', 'get ', 'in ', 'instanceof ', 'Array', 'Map(', 'Set(', 'prompt('],
      dot: ['log(', 'length', 'push(', 'pop(', 'shift(', 'map(', 'filter(', 'reduce(', 'forEach(', 'find(', 'includes(', 'indexOf(', 'join(', 'split(', 'slice(', 'sort(', 'toUpperCase()', 'toLowerCase()', 'trim()', 'toFixed(', 'keys(', 'values(', 'entries(', 'some(', 'every(', 'message', 'name', 'then(', 'catch(', 'toString()', 'floor(', 'round(', 'random()', 'max(', 'min(', 'parse(', 'stringify(', 'has(', 'get(', 'set(', 'add(', 'size', 'replace(', 'startsWith(', 'reverse()', 'padStart('] },
    sql: { words: ['SELECT ', 'FROM ', 'WHERE ', 'ORDER BY ', 'GROUP BY ', 'HAVING ', 'LIMIT ', 'JOIN ', 'LEFT JOIN ', 'ON ', 'AS ', 'AND ', 'OR ', 'NOT ', 'IN (', 'LIKE ', 'BETWEEN ', 'IS NULL', 'DISTINCT ', 'COUNT(', 'SUM(', 'AVG(', 'MIN(', 'MAX(', 'DESC', 'ASC', 'INSERT INTO ', 'VALUES (', 'UPDATE ', 'SET ', 'DELETE FROM ', 'CREATE TABLE ', 'NULL', 'CASE ', 'WHEN ', 'THEN ', 'ELSE ', 'END', 'WITH ', 'ROW_NUMBER() OVER (', 'RANK() OVER (', 'PARTITION BY ', 'OVER (', 'LAG(', 'UNION ', 'UNION ALL', 'EXISTS (', 'NOT EXISTS (', 'CREATE VIEW ', 'CREATE INDEX ', 'CREATE TRIGGER ', 'CREATE TEMP TABLE ', 'REFERENCES ', 'PRAGMA foreign_keys = ON;', 'ON CONFLICT (', 'DO UPDATE SET ', 'excluded.', 'DENSE_RANK() OVER (', 'NTILE(', 'ROWS BETWEEN ', 'PRECEDING', 'CURRENT ROW', 'EXPLAIN QUERY PLAN', 'AFTER ', 'OLD.', 'NEW.', 'ALTER TABLE ', 'ADD COLUMN ', 'DROP TABLE ', 'BEGIN;', 'COMMIT;', 'ROLLBACK;', 'COALESCE(', 'UPPER(', 'LOWER(', 'LENGTH(', 'SUBSTR(', 'INTEGER', 'TEXT', 'PRIMARY KEY', 'NOT NULL', 'DEFAULT ', 'UNIQUE', 'CHECK (', 'IS NOT NULL', 'games', 'studios', 'sales', 'title', 'genre', 'price', 'year', 'sold_on', 'copies', 'game_id', "strftime('%Y-%m', ", 'ROUND(', 'CAST(', 'WITH RECURSIVE ', 'studio_id', 'name', 'country'], dot: ['id', 'title', 'genre', 'year', 'price', 'studio_id', 'name', 'country'] },
    html: { words: ['color', 'background-color', 'font-size', 'font-weight', 'font-family', 'text-align', 'padding', 'margin', 'border', 'border-radius', 'display', 'flex', 'gap', 'width', 'height', 'center', 'bold', 'solid', 'href=""', 'src=""', 'alt=""', 'class=""', 'id=""', 'justify-content', 'align-items', 'line-height', 'max-width', 'text-decoration', 'none', 'block', 'white', 'black', 'tomato', 'purple'],
      tags: ['h1>', 'h2>', 'h3>', 'p>', 'ul>', 'ol>', 'li>', 'a ', 'img ', 'div', 'span', 'strong>', 'em>', 'button>', 'style>', 'br>', 'table>', 'tr>', 'td>', 'th>', 'section>', 'header>', 'footer>', 'nav>', 'main>'], dot: [] }
  };
  WORDS.tsql = { words: ['SELECT ', 'SELECT TOP ', 'FROM ', 'WHERE ', 'ORDER BY ', 'GROUP BY ', 'DECLARE @', 'SET @', 'PRINT ', 'IF ', 'ELSE', 'BEGIN', 'END', 'WHILE ', 'EXEC ', 'CREATE PROCEDURE ', 'AS', 'INT', 'NVARCHAR(50)', 'GETDATE()', 'LEN(', 'ISNULL(', 'CONCAT(', 'CAST(', 'DATEADD(', 'DATEDIFF(', 'DATENAME(', 'YEAR(', 'MONTH(', 'COUNT(*)', 'SUM(', 'INSERT INTO ', 'VALUES (', 'UPDATE ', 'DELETE FROM ', 'JOIN ', 'ON ', 'AND ', 'OR ', 'NOT EXISTS (', 'NULL', 'DESC', 'INTO #', 'OFFSET ', 'ROWS', 'FETCH NEXT ', 'ROWS ONLY', 'IDENTITY(1,1)', 'PRIMARY KEY', 'NOT NULL', 'BEGIN TRY', 'END TRY', 'BEGIN CATCH', 'END CATCH', 'RETURN;', 'GO', 'STRING_AGG(', 'IIF(',
      'games', 'studios', 'sales', 'title', 'genre', 'price', 'year', 'studio_id', 'game_id', 'sold_on', 'copies', 'name', 'country'], dot: ['title', 'price', 'genre', 'year', 'id', 'name', 'copies', 'sold_on', 'game_id', 'studio_id'], tags: [] };
  WORDS.cf = { words: ['export default {', 'async fetch(request, env) {', 'return new Response(', 'return Response.json(', 'const url = new URL(request.url);', 'const ', 'let ', 'if (', 'else ', 'return ', 'await ', 'async ', 'new URL(', 'new Response(', 'Response.json(', 'request', 'env', 'url', 'status: ', 'headers: ', 'await request.json()', 'JSON.parse(', 'JSON.stringify(', 'Number(', 'String(', 'true', 'false', 'null', '"Cache-Control"', '// try: GET /'],
    dot: ['pathname', 'searchParams.get(', 'method', 'url', 'json()', 'headers.get(', 'get(', 'put(', 'delete(', 'prepare(', 'bind(', 'all()', 'first()', 'run()', 'results', 'length', 'map(', 'filter(', 'push(', 'slice('], tags: [] };
  WORDS.next = { words: ['export default function ', 'export default async function ', 'export async function GET() {', 'export const metadata = {', 'function ', 'return ', 'import ', 'const ', "import Link from 'next/link';", "from 'next/navigation';", "from 'react';", '"use client";', 'await ', 'async ', 'await params;', 'await fetch(', 'Response.json(', 'notFound()', 'children', 'params', 'Link', 'href=', 'className=', 'onClick={', 'key={', 'useState(', 'title: ', '// app/', 'page.js', 'layout.js', 'route.js', 'true', 'false', 'null'],
    dot: ['map(', 'json()', 'filter(', 'find(', 'length', 'includes(', 'name', 'id', 'title', 'target.value', 'push('], tags: [] };
  WORDS.git = { words: ['git ', 'git status', 'git add ', 'git commit -m "', 'git log --oneline', 'git log', 'git diff', 'git branch ', 'git switch ', 'git switch -c ', 'git merge ', 'git restore ', 'git restore --staged ', 'git push', 'git push -u origin ', 'git pull', 'git clone ', 'git remote add origin ', 'git init', 'echo "', 'touch ', 'cat ', 'ls', 'cd ', 'rm ',
      'status', 'add ', 'commit -m "', 'log', 'branch ', 'switch ', 'merge ', 'restore ', 'push', 'pull', 'clone ', 'init', 'remote ', 'origin ', 'main', '--oneline', '--staged'], dot: [], tags: [] };
  WORDS.xl = { words: ['SUM(', 'AVERAGE(', 'MIN(', 'MAX(', 'COUNT(', 'COUNTA(', 'IF(', 'AND(', 'OR(', 'NOT(', 'COUNTIF(', 'SUMIF(', 'AVERAGEIF(', 'ROUND(', 'IFERROR(', 'XLOOKUP(', 'VLOOKUP(', 'INDEX(', 'MATCH(', 'LEFT(', 'RIGHT(', 'MID(', 'LEN(', 'UPPER(', 'LOWER(', 'PROPER(', 'TRIM(', 'CONCAT(', 'TEXTJOIN(', 'TRUE', 'FALSE', 'COUNTIFS(', 'SUMIFS(', 'IFS('], dot: [], tags: [] };
  WORDS.jsx = { words: ['export default function ', 'function ', 'return ', 'import ', 'const ', 'let ', 'useState(', 'useEffect(', "from 'react';", 'className=', 'onClick={', 'onChange={', 'value={', 'key={', 'props', 'children', 'true', 'false', 'null', 'if (', 'else ', 'new ', 'console.log('],
    dot: ['map(', 'filter(', 'length', 'target.value', 'name', 'id', 'push(', 'includes(', 'join(', 'toUpperCase()', 'trim()', 'preventDefault()', 'slice(', 'find(', 'reduce('], tags: [] };
  WORDS.sh = { words: ['ls', 'ls -l', 'ls -a', 'cd ', 'cd ..', 'pwd', 'cat ', 'echo ', 'mkdir ', 'touch ', 'cp ', 'cp -r ', 'mv ', 'rm ', 'rm -r ', 'head -n ', 'tail -n ', 'wc -l', 'grep ', 'grep -c ', 'grep -i ', 'sort', 'sort -n', 'sort -rn', 'uniq -c', 'cut -d', 'find . -name ', 'chmod ', 'chmod +x ', 'sudo ', 'man ', 'history', 'whoami', 'ps aux', 'kill ', 'apt install ', 'apt update', 'systemctl status ', 'systemctl stop ', 'ping -c 2 ', 'ip addr', 'ip route', 'nslookup ', 'dig +short ', 'traceroute ', 'curl -I ', 'curl ', 'ss -tln', 'ufw status', 'ufw allow ', 'ufw enable', 'sha256sum ', 'base64 -d', 'tee ', 'tr ', 'awk ', 'notes.txt', 'todo.txt', 'documents', 'pictures', 'projects', 'report.txt', 'budget.csv', '/var/log/app.log', '/var/log/auth.log', '/etc/', '/etc/resolv.conf', 'loop.example', 'shop.example', '192.168.1.1', '1.1.1.1', 'nameserver '], dot: [], tags: [] };
  WORDS.net = { words: WORDS.sh.words, dot: [], tags: [] }; WORDS.sec = { words: WORDS.sh.words.concat(['lab', 'flag', 'find . -perm ', 'grep "Failed password" ']), dot: [], tags: [] };
  WORDS.pc = { words: K.pc.words(), dot: [], tags: [] };
  WORDS.mpy = { words: ['from machine import Pin', 'from machine import ', 'import time', 'Pin(', 'ADC(', 'PWM(', 'I2C(', 'Timer(', 'UART(', 'NeoPixel(', 'while True:', 'time.sleep(', 'time.sleep_ms(', 'time.ticks_ms()',
    'with open(', 'import os', 'import network', 'import requests', 'from secrets import SSID, PASSWORD', 'time.localtime()', 'lightsleep(', 'deepsleep(', 'import asyncio', 'async def ', 'await asyncio.sleep(', 'asyncio.create_task(', 'asyncio.run(main())', 'from machine import WDT', 'import gc'].concat(WORDS.py.words),
    dot: ['value(', 'on()', 'off()', 'toggle()', 'OUT', 'IN', 'PULL_UP', 'PULL_DOWN', 'sleep(', 'sleep_ms(', 'ticks_ms()', 'ticks_diff(', 'read_u16()', 'duty_u16(', 'freq(', 'duty_ns(', 'scan()', 'readfrom_mem(', 'text(', 'fill(', 'show()', 'irq(', 'readline()', 'write(', 'any()', 'decode()', 'read()', 'close()', 'active(True)', 'connect(', 'isconnected()', 'json()', 'accept()', 'publish(', 'feed()', 'create_task(', 'sleep_ms(', 'wait()', 'set()', 'mem_free()', 'collect()'].concat(WORDS.py.dot), tags: [] };
  WORDS.rs = { words: ['enable', 'configure terminal', 'conf t', 'end', 'exit', 'show running-config', 'show ip interface brief', 'show vlan brief', 'interface ', 'interface range ', 'ip address ', '255.255.255.0', 'no shutdown', 'description ', 'hostname ', 'ping ', 'copy running-config startup-config', 'vlan ', 'name ', 'switchport mode access', 'switchport access vlan ', 'line console 0', 'line vty 0 4', 'password ', 'login', 'enable secret ', 'banner motd #', 'ip default-gateway ', 'do ',
    'switchport mode trunk', 'show interfaces trunk', 'switchport trunk native vlan ', 'switchport trunk allowed vlan ', 'encapsulation dot1Q ', 'ip route ', 'ip dhcp excluded-address ', 'ip dhcp pool ', 'network ', 'default-router ', 'dns-server ', 'show ip dhcp binding', 'ip helper-address ', 'ssh -l ', 'lldp run', 'ipconfig /renew',
    // Level 3: access lists, NAT, port security, DHCP snooping, spanning tree and EtherChannel
    'access-list ', 'ip access-list extended ', 'ip access-list standard ', 'permit ', 'deny ', 'any', 'host ', '0.0.0.255', 'ip access-group ', 'access-class ', 'show access-lists',
    'ip nat inside', 'ip nat outside', 'ip nat inside source ', 'overload', 'show ip nat translations', 'switchport port-security', 'switchport port-security mac-address sticky', 'show port-security interface ',
    'ip dhcp snooping', 'ip dhcp snooping vlan ', 'ip dhcp snooping trust', 'show spanning-tree', 'spanning-tree vlan ', 'spanning-tree mode rapid-pvst', 'spanning-tree portfast', 'spanning-tree bpduguard enable',
    'channel-group ', 'show etherchannel summary',
    // Level 4: OSPF, IPv6, HSRP, NTP, logging and traceroute
    'router ospf 1', 'router-id ', 'network ', ' area 0', 'passive-interface ', 'default-information originate', 'show ip ospf interface brief', 'ip ospf cost ', 'ip ospf 1 area 0',
    'ipv6 unicast-routing', 'ipv6 address ', 'ipv6 route ', 'show ipv6 interface brief', 'show ipv6 route', 'standby 1 ip ', 'standby 1 priority ', 'standby 1 preempt', 'show standby brief',
    'ntp server ', 'show ntp associations', 'show clock', 'service timestamps log datetime msec', 'logging buffered', 'logging host ', 'logging trap ', 'show logging', 'traceroute '], dot: [], tags: [] };
  WORDS.cw = { words: K.cw.words(), dot: [], tags: [] };
  WORDS.win = { words: ['dir', 'dir /b', 'dir /o-s', 'cd ', 'cd ..', 'cd \\', 'type ', 'copy ', 'move ', 'del ', 'mkdir ', 'echo ', 'help', 'hostname', 'whoami', 'ipconfig', 'ipconfig /all', 'ipconfig /renew', 'ipconfig /release', 'ipconfig /flushdns', 'ipconfig /displaydns', 'ping ', 'ping -n 2 ', 'tracert ', 'nslookup ', 'systeminfo', 'tasklist', 'tasklist /fi "status eq not responding"', 'taskkill /im ', 'taskkill /pid ', ' /f', 'sc query spooler', 'net stop spooler', 'net start spooler', 'sfc /scannow', 'chkdsk', 'chkdsk C: /f', 'shutdown /r /t 0', 'net user', 'net user ', ' /active:yes', ' /add', ' /logonpasswordchg:yes', 'net localgroup Administrators', 'net accounts', '| find ', '192.168.1.1', '1.1.1.1', 'www.loop.example', 'files.office.example', 'Documents', 'Desktop', 'Downloads', 'notes.txt',
    // PowerShell (Level 2): its cmdlets and their parameters
    'powershell', 'Get-Command', 'Get-Help', 'Get-Service', 'Start-Service', 'Stop-Service', 'Restart-Service', 'Get-Process', 'Stop-Process', 'Select-Object', 'Where-Object', 'Sort-Object', 'Format-Table', 'Format-List',
    'Get-ComputerInfo', 'Get-CimInstance', 'Win32_OperatingSystem', 'Get-Volume', 'Get-NetIPConfiguration', 'Get-NetAdapter', 'Enable-NetAdapter', 'Test-Connection', 'Test-NetConnection', 'Resolve-DnsName',
    'Clear-DnsClientCache', 'New-PSDrive', 'Get-PSDrive', 'Get-SmbMapping', 'Get-Printer', 'Get-PrintJob', 'Remove-PrintJob', 'Get-ExecutionPolicy', 'Set-ExecutionPolicy', 'Set-Content', 'Get-Content', 'Write-Host', 'Out-File',
    'Restart-Computer', 'foreach', ' -Name ', ' -Noun ', ' -Property ', ' -First ', ' -Descending', ' -AutoSize', ' -Count ', ' -Quiet', ' -Port ', ' -Server ', ' -PrinterName ', ' -Scope CurrentUser', ' -Persist',
    ' -DriveLetter ', 'Status', 'Responding', 'LastBootUpTime', 'SizeRemaining', 'RemoteSigned', 'Ethernet', '$false', '$true', '$hosts', '-eq ',
    // Level 3: permissions, shares, the registry, Group Policy, tasks, event logs, restore points and backups
    'icacls ', ' /grant ', ' /remove ', ' /inheritance:d', ':(OI)(CI)M', 'Accounts', 'net share', ' /grant:', 'reg query ', 'reg export ', 'reg delete ', 'reg import ', 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', ' /v ',
    'gpresult /r', 'gpupdate /force', 'schtasks', 'schtasks /query /tn ', 'schtasks /change /tn ', ' /disable', '"PhotoSync Updater"', 'robocopy ', ' /e', 'Get-ScheduledTask', 'Get-ScheduledTaskInfo', 'Disable-ScheduledTask', ' -TaskName ', ' -TaskPath ',
    'Get-WinEvent', ' -LogName ', ' -MaxEvents ', ' -FilterHashtable ', 'Get-HotFix', 'InstalledOn', 'Get-ComputerRestorePoint', 'Checkpoint-Computer', ' -Description ', 'Get-FileHash', 'Get-ItemProperty', 'Copy-Item',
    // Level 4: Defender, the firewall, BitLocker, the domain, remote support and Wi-Fi
    'Get-MpComputerStatus', 'Update-MpSignature', 'Start-MpScan', ' -ScanType FullScan', ' -ScanType QuickScan', 'Get-MpThreat', 'Get-MpThreatDetection', 'Remove-MpThreat', 'Disable-ComputerRestore', 'Enable-ComputerRestore', ' -Drive "C:\\"', 'Disable-NetAdapter',
    'Get-NetFirewallProfile', 'Set-NetFirewallProfile', ' -Enabled True', 'Get-NetConnectionProfile', 'Set-NetConnectionProfile', ' -NetworkCategory Private', 'Get-NetFirewallRule', 'Enable-NetFirewallRule', ' -DisplayGroup "Remote Desktop"',
    'manage-bde -status', 'manage-bde -protectors -get C:', 'Get-BitLockerVolume', 'Suspend-BitLocker', ' -MountPoint "C:"', ' -RebootCount 1', 'dsregcmd /status', ' /domain', 'Enter-PSSession DC01', 'Get-ADUser', ' -Properties LockedOut', 'Search-ADAccount -LockedOut', 'Unlock-ADAccount', 'Set-ADAccountPassword', ' -Identity ', ' -Reset',
    'Set-ADUser', ' -ChangePasswordAtLogon $true', 'net localgroup "Remote Desktop Users" ', 'netsh wlan show profiles', 'netsh wlan show interfaces', 'netsh wlan delete profile name='], dot: [], tags: [] };
  WORDS.ts = { words: ['console.log(', 'let ', 'const ', 'function ', 'return ', 'type ', 'interface ', ': string', ': number', ': boolean', 'string[]', 'number[]', 'readonly ', 'if (', 'else ', 'for (', 'of ', 'typeof ', 'undefined', 'null', 'true', 'false', 'as const', 'Record<', 'Partial<', 'Promise<', 'async ', 'await ', 'class ', 'new ', 'unknown', 'never', 'void'], dot: WORDS.js.dot, tags: [] };
  WORDS.lua = { words: ['print(', 'local ', 'function ', 'return ', 'end', 'if ', 'then', 'elseif ', 'else', 'for ', 'do', 'while ', 'repeat', 'until ', 'in ', 'pairs(', 'ipairs(', 'break', 'nil', 'true', 'false', 'and ', 'or ', 'not ', 'tostring(', 'tonumber(', 'type(', 'table.', 'string.', 'math.', 'io.write(', 'io.read()', 'error(', 'pcall('],
    dot: ['insert(', 'remove(', 'concat(', 'sort(', 'format(', 'rep(', 'sub(', 'upper(', 'lower(', 'len(', 'find(', 'gsub(', 'floor(', 'ceil(', 'max(', 'min(', 'random(', 'abs(', 'sqrt(', 'huge', 'pi', 'write(', 'read()'], tags: [] };
  Object.keys(WORDS).forEach(k => { const w = WORDS[k]; w.stems = {}; w.words.forEach(x => { w.stems[x.replace(/[^A-Za-z0-9_]+$/, '').toLowerCase()] = 1; }); });
  const LH = 24, PADV = 20;
  /* On a touch screen the symbol keys are one row that scrolls sideways. A fade at the edge says that there are more, and it goes at the end of the row.
     (With a mouse the keys wrap instead: see the stylesheet.) */
  function keysEdge(kb) { const more = kb.scrollWidth > kb.clientWidth + 2, end = kb.scrollLeft + kb.clientWidth >= kb.scrollWidth - 4; kb.classList.toggle('more', more && !end); kb.classList.toggle('end', more && end); }
  function Editor(host, o) {
    o = Object.assign({ value: '', min: 4, max: 12, file: 'main.py', lang: 'py' }, o);
    // A tall screen has room for more rows than the limit asked for. (The formula bar and other small editors keep their size.)
    const MAXR = o.max > 9 ? Math.max(o.max, Math.min(28, Math.floor(((window.innerHeight || 0) - 430) / 24))) : o.max;
    const IND = K.LANG[o.lang].indent, opener = o.lang === 'py' || o.lang === 'mpy' ? /:\s*(#.*)?$/ : o.lang === 'lua' ? /(\b(then|do|else|repeat)|^(?!.*\bend\b).*\bfunction\b[^\n]*\)|[{(\[])\s*(--.*)?$/ : /[{(\[]\s*(\/\/.*)?$/;
    let WRAP = S.wrap !== false;                            // long lines fold on to the next row, unless that was switched off in the settings
    // in a terminal course, a task that could be a terminal session has the switch to it where the file's name would be (o.swap)
    host.innerHTML = '<div class="ed' + (WRAP ? ' wrap' : '') + '"><div class="ed-head' + (o.swap ? ' tv' : '') + '">' + (o.swap ? viewSwitch('script', o.lang) : '<span class="ed-file"><span>' + esc(o.file) + '</span></span>') + '<span class="ed-btns">' +
      (o.onStep ? '<button type="button" class="key sm k2" data-step>' + ICON.steps + 'Step</button>' : '') +
      '<button type="button" class="key sm" data-run>' + ICON.play + 'Run</button></span></div>' +
      '<div class="ed-body"><div class="ed-mark" hidden></div><div class="ed-gut" aria-hidden="true"><div></div></div><div class="ed-code"><pre class="ed-hl" aria-hidden="true"></pre>' +
      '<textarea class="ed-ta" wrap="' + (WRAP ? 'soft' : 'off') + '" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Code editor"></textarea>' +
      (WRAP ? '<textarea class="ed-probe" wrap="soft" aria-hidden="true" tabindex="-1" readonly></textarea>' : '') + '</div></div>' +
      '<div class="keys" role="toolbar" aria-label="Code symbols">' + KEYS[o.lang].map(k =>
        '<button type="button" tabindex="-1" data-k="' + esc(k) + '"' + (k === '⇥' ? ' class="tabk" aria-label="Indent"' : '') + '>' + (k === '⇥' ? ICON.tab : esc(k)) + '</button>').join('') + '</div></div>';
    const ta = $('.ed-ta', host), probe = $('.ed-probe', host), pre = $('.ed-hl', host), gut = $('.ed-gut div', host), runBtn = $('[data-run]', host), stepBtn = $('[data-step]', host), mark = $('.ed-mark', host);
    const kb = $('.keys', host); kb.addEventListener('scroll', () => keysEdge(kb), { passive: true }); requestAnimationFrame(() => keysEdge(kb));
    let prevLen = 0, markLine = 0, tops = [0], hts = [LH], lastW = 0;
    const scroll = () => {
      pre.style.transform = 'translate(' + (-ta.scrollLeft) + 'px,' + (-ta.scrollTop) + 'px)'; gut.style.transform = 'translateY(' + (-ta.scrollTop) + 'px)';
      mark.hidden = !markLine;
      const bd = mark.parentNode; bd.classList.toggle('above', ta.scrollTop > 4); bd.classList.toggle('below', ta.scrollHeight - ta.scrollTop - ta.clientHeight > 4);   // a fade shows where there is more code
      if (markLine) { const k = Math.min(markLine, tops.length) - 1; mark.style.height = hts[k] + 'px'; mark.style.transform = 'translateY(' + (PADV / 2 + tops[k] - ta.scrollTop) + 'px)'; }
    };
    /* The coloured copy is one block per line of code. When lines fold, a line can be several rows tall, so each block is measured:
       its number in the gutter gets the same height, and the highlight band and the editor's own height follow the rows, not the lines. */
    const paint = () => {
      const rows = hl(ta.value, o.lang).split('\n'), n = rows.length;
      pre.innerHTML = rows.map(l => '<div class="el">' + (l || ' ') + '</div>').join('');
      const kids = pre.children, laid = WRAP && pre.offsetWidth > 0;
      let g = '', y = 0;
      tops = []; hts = [];
      for (let i = 0; i < n; i++) {
        const h = laid ? Math.max(LH, Math.round(kids[i].offsetHeight / LH) * LH) : LH;
        tops.push(y); hts.push(h); y += h;
        g += h === LH ? '<i>' + (i + 1) + '</i>' : '<i class="f" style="height:' + h + 'px">' + (i + 1) + '</i>';
      }
      gut.innerHTML = g;
      ta.style.height = (Math.min(Math.max(y / LH, o.min), MAXR) * LH + PADV) + 'px';
      lastW = pre.offsetWidth;
      // A browser that folds the typing layer differently from the coloured one would put the cursor in the wrong place.
      // A hidden twin of the typing layer, of no height, shows how tall the same text is when a textarea folds it. If that differs from
      // the coloured layer, this editor goes back to scrolling sideways, where the two can't disagree.
      if (laid && probe) {
        probe.value = ta.value;
        if (Math.abs(probe.scrollHeight - (y + PADV)) > 3 || Math.abs(ta.clientWidth - pre.clientWidth) > 1) {
          WRAP = false; pre.parentNode.parentNode.parentNode.classList.remove('wrap'); ta.setAttribute('wrap', 'off'); paint(); return;
        }
      }
      scroll();
    };
    let suggest = () => { };
    const changed = () => { prevLen = ta.value.length; paint(); suggest(); if (o.onChange) o.onChange(ta.value); };
    const insert = t => { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); changed(); };
    ta.value = o.value; prevLen = ta.value.length; paint();
    if (WRAP && typeof ResizeObserver === 'function') new ResizeObserver(() => { if (pre.offsetWidth !== lastW) paint(); }).observe(pre.parentNode);
    ta.addEventListener('scroll', scroll);
    // terminal tasks are typed, not pasted: typing a command out is how it's learned (their help shows commands to read, not to copy)
    if (o.typeOnly) ['paste', 'drop'].forEach(ev => ta.addEventListener(ev, e => { e.preventDefault(); toast('Type it in yourself. Typing a command out is how it sticks.'); }));
    ta.addEventListener('input', e => {
      let v = ta.value;
      if (!e.isComposing) {
        const c = K.cleanTyped(v);
        if (c !== v) { const p = ta.selectionStart + (c.length - v.length); ta.value = c; ta.setSelectionRange(p, p); v = c; }
      }
      const pos = ta.selectionStart;
      if (pos === ta.selectionEnd && v.length === prevLen + 1) {
        const before = v.slice(0, pos - 1), line = before.slice(before.lastIndexOf('\n') + 1);
        if (v[pos - 1] === '\n') {
          let ind = (line.match(/^[ \t]*/) || [''])[0];
          if (opener.test(line)) ind += IND;
          if (ind) ta.setRangeText(ind, pos, pos, 'end');
        } else if (o.lang === 'html' && v[pos - 1] === '>') {
          // finish the pair: typing <p> adds </p> after the cursor
          const mt = /<([a-zA-Z][a-zA-Z0-9]*)(?:\s[^<>]*)?>$/.exec(v.slice(0, pos));
          if (mt && !/\/>$/.test(mt[0]) && VOID.indexOf(mt[1].toLowerCase()) < 0 && v.slice(pos, pos + mt[1].length + 3).toLowerCase() !== '</' + mt[1].toLowerCase() + '>') ta.setRangeText('</' + mt[1] + '>', pos, pos, 'start');
        } else if (o.lang === 'lua' && /^ +(end|else|until)$/.test(line + v[pos - 1]) && (pos === v.length || v[pos] === '\n') && line.length >= IND.length) {
          // Lua: typing the end of a block steps it back out to the level of the line that opened it
          const prevs = before.slice(0, before.lastIndexOf('\n') + 1).replace(/\n$/, '').split('\n').filter(l => l.trim()), prev = prevs[prevs.length - 1] || '';
          const body = (prev.match(/^ */) || [''])[0].length + (opener.test(prev) && !/^\s*(end|until)\b/.test(prev) ? IND.length : 0), at = pos - line.length - 1;
          if ((line.match(/^ */) || [''])[0].length >= body && body >= IND.length) { ta.setRangeText('', at, at + IND.length, 'start'); ta.setSelectionRange(pos - IND.length, pos - IND.length); }
        } else if (o.lang !== 'py' && o.lang !== 'mpy' && v[pos - 1] === '}' && /^ +$/.test(line) && line.length >= IND.length) {
          ta.setRangeText('', pos - 1 - IND.length, pos - 1, 'start'); ta.setSelectionRange(pos - IND.length, pos - IND.length);
        }
      }
      changed();
    });
    ta.addEventListener('keydown', e => {
      if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insert(IND); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (o.onRun) o.onRun(); }
      else if (e.key === 'Backspace' && ta.selectionStart === ta.selectionEnd) {
        const pos = ta.selectionStart, before = ta.value.slice(0, pos), line = before.slice(before.lastIndexOf('\n') + 1);
        if (line.length && /^ +$/.test(line) && line.length % IND.length === 0) { e.preventDefault(); ta.setRangeText('', pos - IND.length, pos, 'end'); changed(); }
      }
    });
    const keys = $('.keys', host), W = WORDS[o.lang];
    const sugBox = document.createElement('span'); sugBox.className = 'sugg'; keys.insertBefore(sugBox, keys.firstChild);
    let sugN = 0;
    /* Offer up to three ways to finish the word at the cursor: names already used in this code come first, then the language's own words. */
    suggest = () => {
      const pos = ta.selectionStart, v = ta.value, before = v.slice(0, pos), m = /[A-Za-z_][A-Za-z0-9_-]*$/.exec(before), list = [];
      if (m && document.activeElement === ta && pos === ta.selectionEnd && !/[A-Za-z0-9_]/.test(v.charAt(pos))) {
        const pre = m[0], low = pre.toLowerCase(), prev = before.charAt(before.length - pre.length - 1), names = [];
        (v.slice(0, pos - pre.length) + ' ' + v.slice(pos)).replace(/[A-Za-z_][A-Za-z0-9_]{2,}/g, w => { if (names.indexOf(w) < 0 && !W.stems[w.toLowerCase()]) names.push(w); return w; });
        const pool = o.lang === 'html' ? (prev === '<' || prev === '/' ? W.tags : W.words) : prev === '.' ? W.dot.concat(names) : names.concat(W.words), seen = {};
        for (let i = 0; i < pool.length && list.length < 3; i++) {
          const w = pool[i], k = w.toLowerCase();
          if (k.indexOf(low) === 0 && w.replace(/[^A-Za-z0-9_]+$/, '') !== pre && !seen[k]) { seen[k] = 1; list.push(w); }
        }
        sugN = pre.length;
      }
      const html = list.map(w => '<button type="button" tabindex="-1" class="sg" data-c="' + esc(w) + '" aria-label="Finish the word as ' + esc(w.trim()) + '">' + esc(w.trim()) + '</button>').join('');
      if (sugBox.innerHTML !== html) { sugBox.innerHTML = html; if (html) keys.scrollLeft = 0; }
    };
    ['keyup', 'click', 'focus'].forEach(ev => ta.addEventListener(ev, () => suggest()));
    ta.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== ta) sugBox.innerHTML = ''; }, 120));
    keys.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    keys.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c !== undefined) {
        const pos = ta.selectionStart, c = b.dataset.c, tag = o.lang === 'html' && />$/.test(c) ? c.slice(0, -1) : '';
        ta.setRangeText(c, pos - sugN, pos, 'end');
        // a finished HTML tag gets its closing partner, the same as when it's typed by hand
        if (tag && VOID.indexOf(tag) < 0) { const at = ta.selectionStart; ta.setRangeText('</' + tag + '>', at, at, 'start'); }
        changed(); ta.focus(); return;
      }
      insert(b.dataset.k === '⇥' ? IND : b.dataset.k); ta.focus();
    });
    runBtn.onclick = () => { if (o.onRun) o.onRun(); };
    if (stepBtn) stepBtn.onclick = () => o.onStep();
    if (o.swap) $('.tsw', host).onclick = e => { const b = e.target.closest('[data-view]'); if (b && b.dataset.view === 'term') o.swap(); };
    return {
      get value() { return ta.value; },
      set: v => { ta.value = v; ta.scrollTop = 0; ta.scrollLeft = 0; changed(); },
      busy: b => { runBtn.disabled = b; if (stepBtn) stepBtn.disabled = b; },
      mark: n => {
        markLine = n || 0;
        if (markLine) {
          const k = Math.min(markLine, tops.length) - 1, y = tops[k], lh = hts[k], h = ta.clientHeight - PADV;
          if (y < ta.scrollTop) ta.scrollTop = y; else if (y + lh > ta.scrollTop + h) ta.scrollTop = y + lh - h;
        }
        scroll();
      }
    };
  }

  /* ───────── console ───────── */
  function Console(host, idle, title) {
    host.innerHTML = '<div class="con"><div class="con-head"><span>' + (title || 'Console') + '</span><div class="con-act"></div></div>' +
      '<div class="con-body" aria-live="polite" tabindex="0" role="group" aria-label="' + esc(title || 'Console') + ' output"><p class="con-idle">' + (idle || 'Press Run to see what your code does.') + '</p></div></div>';
    const body = $('.con-body', host), act = $('.con-act', host);
    let buf = '', raf = 0, pre = null;
    const flush = () => {
      raf = 0; if (!buf) return;
      if (!pre) { pre = document.createElement('pre'); pre.className = 'con-out'; body.appendChild(pre); }
      pre.appendChild(document.createTextNode(buf)); buf = ''; body.scrollTop = body.scrollHeight;
    };
    const api = {
      clear() { if (raf) cancelAnimationFrame(raf); raf = 0; body.innerHTML = ''; pre = null; buf = ''; act.innerHTML = ''; },
      out(t) { buf += t; if (!raf) raf = requestAnimationFrame(flush); },
      flush() { if (raf) cancelAnimationFrame(raf); flush(); },
      add(html) { api.flush(); pre = null; const d = document.createElement('div'); d.innerHTML = html; body.appendChild(d); body.scrollTop = body.scrollHeight; return d; },
      error(f) {
        api.add('<div class="con-err">' + esc(f.name) + (f.line ? ' on line ' + f.line : '') + (f.detail ? ': ' + esc(f.detail) : '') + '</div>' +
          '<div class="con-tip">' + inline(f.tip) + '</div>');
      },
      diff(want, got) {
        api.add('<div class="con-diff"><div><span>Goal</span><pre>' + (want === '' ? '(nothing)' : esc(want)) + '</pre></div><div><span>Yours</span><pre>' + (got === '' ? '(nothing)' : esc(got)) + '</pre></div></div>');
      },
      input(prompt) {
        return new Promise(res => {
          const d = api.add('<pre class="con-out">' + esc(prompt) + '</pre><div class="con-in"><input autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Type your answer"><button type="button" class="key sm">Enter</button></div>');
          const i = $('input', d), b = $('button', d);
          const send = () => { const v = i.value; d.innerHTML = '<pre class="con-out">' + esc(prompt) + esc(v) + '</pre>'; res(v); };
          b.onclick = send; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
          i.focus();
        });
      },
      board(b) { api.flush(); const d = document.createElement('div'); body.insertBefore(d, body.firstChild); boardView(d, b); },
      action(label, fn) { act.innerHTML = '<button type="button" class="key sm k2" data-tutor>' + label + '</button>'; act.firstChild.onclick = fn; },
      reveal() { peek(host); }
    };
    return api;
  }
  /* A circuit drawn by the How computers work engine (sim-cw.js), with words for screen readers.
     A drawing too wide to read when shrunk to the screen (the bigger circuits of Level 2 and on) is kept larger, and slides sideways. */
  const drawHtml = d => { const wide = d.w > 430; return '<figure class="fig cw-fig' + (wide ? ' cw-wide' : '') + '"><div role="img"' + (wide ? ' tabindex="0"' : '') + ' aria-label="' + esc(d.alt).replace(/"/g, '&quot;') + '">' + d.svg + '</div><figcaption>' + esc(d.cap) + (wide ? ' Slide it sideways to see it all.' : '') + '</figcaption></figure>'; };
  /* mode: 'live' (the learner types any input), or an array of preset inputs */
  async function runInto(con, lang, code, mode, trace) {
    if (lang === 'html') { con.clear(); con.render(code); con.reveal(); return K.run(lang, code); }
    if (lang === 'xl') { con.clear(); const x = con.render(code); con.reveal(); return { out: '', screen: x.text || '', err: x.err, line: null, steps: [] }; }
    if (isRx(lang)) {
      con.clear();
      if (coarse() && document.activeElement && document.activeElement.blur) document.activeElement.blur();
      const m = await con.render(code); con.reveal();
      return { out: '', screen: (m.logs || []).join('\n'), err: m.err || null, line: m.line || null, steps: [] };
    }
    con.clear();
    if (coarse() && document.activeElement && document.activeElement.blur) document.activeElement.blur();
    let wait = null;
    const timer = setTimeout(() => { wait = con.add('<p class="con-note">Running…</p>'); }, 350);
    const unwait = () => { clearTimeout(timer); if (wait) { wait.remove(); wait = null; } };
    const opts = { onOut: t => { unwait(); con.out(t); }, trace: !!trace };
    if (con.setup) opts.setup = con.setup;
    if (con.cf) Object.assign(opts, con.cf);
    if (Array.isArray(mode)) opts.inputs = mode; else if (mode === 'live') opts.input = p => { unwait(); return con.input(p); };
    const r = await runCode(lang, code, opts);
    unwait(); con.flush();
    if (r.draw && !r.err) con.add(drawHtml(r.draw));
    const board = lang === 'mpy' && boardOf(r);
    if (board) con.board(board);
    if (r.err) con.error(K.friendly(lang, r.err, code));
    else if (!r.screen && !board) con.add('<p class="con-note">' + (isSql(lang) ? 'It ran, but there was nothing to show.' : 'Your code ran, but nothing was printed.') + '</p>');
    con.reveal();
    return r;
  }

  /* ───────── the practice Pico (Electronics) ─────────
     The board as it was at each moment of the run, played back at the speed it ran (faster for a long run), with the whole run as a
     timeline underneath. The pictures are drawn by K.el; this only moves through time. With reduced motion it shows the end at once. */
  const boardOf = r => { const b = r && r.board; return b && (b.log.length || Object.keys(b.used).length) ? b : null; };
  function boardView(host, b) {
    const E = K.el, T = E.span(b), speed = T > 12 ? T / 12 : 1, moves = b.log.length > 0, strip = E.strip(b, { head: true });
    host.className = 'brd';
    host.innerHTML = '<div class="brd-pic" role="img"></div>' + (strip ? '<div class="brd-strip" role="img" aria-label="' + esc(E.tell(b)) + '">' + strip + '</div>' : '') +
      (moves ? '<div class="brd-bar"><span class="brd-t" aria-hidden="true"></span><button type="button" class="key sm k2" data-replay>Play it again</button></div>' : '');
    const pic = $('.brd-pic', host), clock = $('.brd-t', host), head = $('[data-ph]', host);
    let shown = '', t0 = 0, raf = 0;
    const draw = t => {
      const svg = E.pic(b, t); if (svg !== shown) { pic.innerHTML = svg; shown = svg; }
      if (head) { const x = E.headX(b, t); head.setAttribute('x1', x); head.setAttribute('x2', x); }
      if (clock) clock.textContent = (Math.floor(t * 10) / 10).toFixed(1) + ' s';
    };
    const frame = now => { if (!host.isConnected) return; const t = (now - t0) / 1000 * speed; if (t >= T) { draw(T); raf = 0; return; } draw(t); raf = requestAnimationFrame(frame); };
    const play = () => { cancelAnimationFrame(raf); if (!moves || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { draw(T); return; } t0 = performance.now(); raf = requestAnimationFrame(frame); };
    pic.setAttribute('aria-label', E.now(b, T));
    if (moves) $('[data-replay]', host).onclick = play;
    draw(0); play();
  }

  /* ───────── step-through viewer ───────── */
  function Stepper(host, tr, o) {
    const N = tr.steps.length;
    let i = 0;
    host.innerHTML = '<div class="con stp"><div class="con-head"><span>Step through</span><div class="con-act"><button type="button" class="key sm k2" data-x>Done</button></div></div>' +
      '<div class="stp-body"><p class="stp-now" aria-live="polite"></p><div class="stp-vars"></div><div class="stp-out"><span>Printed so far</span><pre></pre></div></div>' +
      '<div class="stp-nav"><button type="button" class="key sm k2" data-b aria-label="Back one step">' + ICON.back + '</button><span class="stp-n"></span>' +
      '<button type="button" class="key sm wide" data-f><span>Next step</span>' + ICON.fwd + '</button></div></div>';
    const now = $('.stp-now', host), vars = $('.stp-vars', host), out = $('.stp-out pre', host), num = $('.stp-n', host), bb = $('[data-b]', host), bf = $('[data-f]', host);
    const draw = () => {
      const st = tr.steps[i], prev = {};
      if (i) tr.steps[i - 1].vars.forEach(v => { prev[v[0]] = v[1]; });
      if (!st.end) now.innerHTML = 'About to run <b>line ' + st.line + '</b>';
      else if (st.err) now.innerHTML = '<b class="bad">It stopped with an error' + (st.line ? ' on line ' + st.line : '') + '.</b> ' + inline(K.friendly(o.lang, st.err, o.code).tip);
      else now.innerHTML = tr.more ? 'That’s the first ' + (N - 1) + ' steps. The program carried on from here.' : '<b>Finished.</b> That’s the whole program.';
      vars.innerHTML = st.vars.length ? st.vars.map(v => '<div class="var' + (i && prev[v[0]] !== v[1] ? ' chg' : '') + '"><code>' + esc(v[0]) + '</code><code>' + esc(v[1]) + '</code></div>').join('')
        : '<p class="stp-none">No variables yet.</p>';
      const txt = tr.screen.slice(0, st.out);
      out.textContent = txt;
      out.parentNode.classList.toggle('empty', !txt);
      num.textContent = (i + 1) + ' / ' + N;
      bb.disabled = i === 0; bf.disabled = i === N - 1;
      o.onLine(st.end && !st.err ? 0 : st.line);
    };
    bb.onclick = () => { if (i > 0) { i--; draw(); } };
    bf.onclick = () => { if (i < N - 1) { i++; draw(); } };
    $('[data-x]', host).onclick = () => { o.onLine(0); o.onDone(); };
    draw();
    if (L) bump('step', 1, true); else questEvent('step', 1, true);
  }

  /* ───────── terminal ─────────
     The terminal courses' tasks and Playground: scrollback above, and one line to type on below, after the machine's own prompt.
     Enter runs that one command and shows what it did, straight away, then a fresh prompt.

     The engines run a whole script from the start each time, and are deterministic. So the session is kept as the list of lines entered
     so far, which is exactly the script the editor used to hold, and each Enter runs the engine on all of it (K.session) and adds what
     is new to the screen. That leaves one source of truth: the checker, the carried stage and the kept project all read the same text as
     before, and switching to the script view and back loses nothing. The text after the last line break is the line begun and not entered.

     o: lang, setup, title
        start      text already entered when the task opens (a carried stage, or a starter): shown apart, and what Start again goes back to
        value      the session to open with, when it isn't just the start (coming back from the script view; the Playground's saved session)
        from       where the start came from, for its heading ("the stage before")
        typeOnly   pasting and dropping are refused, as in a task's editor
        swap()     the learner asks for the script view (the switch is only shown when this is given)
        long       the session may run to 500 lines (the Playground); a task's stops at 200, which is as far as the checker reads
        onEnter(code, sess)   a line has been entered and run        onType()   the line being typed changed        onReset()   Start again */
  let termN = 0, termNow = null;      // termNow: the terminal on show, for the test scripts (window.__loop.term)
  const TERM_FOLD = 6, TERM_REPLAY = 40;
  const termName = lang => lang === 'rs' ? 'Console' : 'Terminal';
  /* The switch between the terminal and the script view. It sits at the head of both, in the same place. */
  const viewSwitch = (now, lang) => '<span class="tsw" role="group" aria-label="Terminal or script">' +
    [['term', termName(lang), 'One command at a time'], ['script', 'Script', 'Every command in one script, to run together']].map(v =>
      '<button type="button" data-view="' + v[0] + '" aria-pressed="' + (v[0] === now) + '" title="' + v[2] + '">' + v[1] + '</button>').join('') + '</span>';
  const termSplit = t => { t = String(t === undefined || t === null ? '' : t).replace(/\r/g, ''); const at = t.lastIndexOf('\n'); return { lines: at < 0 ? [] : t.slice(0, at).split('\n'), draft: at < 0 ? t : t.slice(at + 1) }; };
  function Term(host, o) {
    const lang = o.lang, id = 'term' + (++termN), title = o.title || termName(lang), W = WORDS[lang] || { words: [], stems: {} }, MAX = o.long ? 500 : 200;
    const st = termSplit(o.start), first = termSplit(o.value === undefined ? o.start : o.value);
    let lines = first.lines.slice(), sess = null, shown = '', oldShown = null, locked = false, hi = 0, kept = '', names = [], sugN = 0;
    const hist = [];
    const remember = l => { if (l.trim() && hist[hist.length - 1] !== l) hist.push(l); hi = hist.length; };
    lines.forEach(remember);
    host.innerHTML = '<div class="term">' +
      '<div class="term-head">' + (o.swap ? viewSwitch('term', lang) : '<span class="term-name">' + esc(title) + '</span>') +
        '<span class="term-btns"><span class="term-act"></span><button type="button" class="key sm k2" data-again>Start again</button></span></div>' +
      '<div class="term-screen"><div class="term-back" role="log" aria-live="polite" aria-label="' + esc(title) + ' output" tabindex="0">' +
        '<div class="term-old"></div><pre class="term-out"></pre><div class="term-x"></div></div>' +
        '<div class="term-line idle"><label class="term-pr" id="' + id + 'p" for="' + id + '"><span class="sr"></span><span class="term-pt"></span><i class="term-at"></i></label><i class="term-cur" aria-hidden="true"></i>' +
        '<textarea class="term-ta" id="' + id + '" rows="1" wrap="soft" enterkeyhint="go" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" aria-labelledby="' + id + 'p"></textarea></div></div>' +
      // Enter as a key of its own: a phone's keyboard may hide its Enter, label it oddly, or be closed altogether
      '<div class="keys" role="toolbar" aria-label="Enter, earlier commands, and symbols"><button type="button" tabindex="-1" class="hk ent" data-ent aria-label="Enter: run this line">Enter ⏎</button><span class="sugg"></span>' +
        '<button type="button" tabindex="-1" class="hk" data-h="-1" aria-label="The command before">↑</button><button type="button" tabindex="-1" class="hk" data-h="1" aria-label="The command after">↓</button>' +
        '<button type="button" tabindex="-1" class="hk" data-cc hidden aria-label="Give up this command, as Control and C would">^C</button>' +
        (KEYS[lang] || []).filter(k => k !== '⇥').map(k => '<button type="button" tabindex="-1" data-k="' + esc(k) + '">' + esc(k) + '</button>').join('') + '</div></div>';
    const box = host.firstChild, back = $('.term-back', box), oldBox = $('.term-old', box), out = $('.term-out', box), extra = $('.term-x', box), line = $('.term-line', box), ta = $('.term-ta', box),
      pt = $('.term-pt', box), said = $('.term-pr .sr', box), at = $('.term-at', box), keys = $('.keys', box), sugBox = $('.sugg', box), act = $('.term-act', box), cc = $('[data-cc]', box);
    const run0 = (l, n) => K.session(lang, l.slice(0, n).join('\n'), { setup: o.setup }), run = n => run0(lines, n);
    /* What the task started with: its screen, once, so that it can be shown apart from what the learner goes on to type. */
    const base = st.lines.length ? K.session(lang, st.lines.join('\n'), { setup: o.setup }).screen : '';
    /* Add to a block of the screen what a session's text has that the block doesn't show yet (`had` is what it shows). What is already there
       stays, so only what is new is added, which is also what a screen reader then hears. echo says which prompt and typed line the
       addition should begin with, so that they can be picked out (and fold at the edge, as they did while being typed). If the text no
       longer begins with what is shown (clear, cls), the block is drawn again. */
    /* The Linux courses' prompt is the folder and $, as the practice machine prints it; on screen it is drawn as Ubuntu's terminal draws
       it, sam@loop:~/projects$, the user and machine in green and the folder in blue. Other prompts (a router's, Windows', Git's $) are
       already the real thing, and are drawn as they are. */
    const SHP = /^([~\/]\S*)\$ $/, shp = isSh(lang);
    const pnode = p => {
      const n = document.createElement('span'), m = shp && SHP.exec(p);
      if (!m) { n.textContent = p; return n; }
      n.innerHTML = '<i class="pu">sam@loop</i>:<i class="pw">' + esc(m[1]) + '</i>$ ';
      return n;
    };
    function draw(pre, had, text, echo) {
      const put = (t, tag) => { if (!t) return; if (tag === 'span') pre.appendChild(pnode(t)); else if (tag) { const n = document.createElement(tag); n.textContent = t; pre.appendChild(n); } else if (shp && !echo) { t.split(/(\n)/).forEach(l => { const m = /^([~\/]\S*\$ )(.*)$/.exec(l); if (m) { pre.appendChild(pnode(m[1])); if (m[2]) { const b = document.createElement('b'); b.textContent = m[2]; pre.appendChild(b); } } else if (l) pre.appendChild(document.createTextNode(l)); }); } else pre.appendChild(document.createTextNode(t)); };
      const more = !!had && text.slice(0, had.length) === had, d = more ? text.slice(had.length) : text, nl = more && d.charAt(0) === '\n' ? '\n' : '', rest = d.slice(nl.length);
      if (!more) pre.textContent = '';
      if (echo && echo.p && rest.slice(0, echo.p.length) === echo.p) {
        const after = rest.slice(echo.p.length), typed = [echo.typed, echo.typed.trim()].filter(x => x && after.slice(0, x.length) === x)[0] || '';
        put(nl); put(echo.p, 'span'); put(typed, 'b'); put(after.slice(typed.length));
      } else put(d);
    }
    /* Put a session's screen on show. What the task started with is kept apart, above: dimmed, and folded away if it is long. */
    function show(s, echo) {
      const full = s.screen, old = base && full.slice(0, base.length) === base && (full.length === base.length || full.charAt(base.length) === '\n') ? base : '';
      const now = old ? full.slice(old.length + 1) : full;
      if (old !== oldShown) {
        oldShown = old; oldBox.innerHTML = '';
        if (old) {
          const pre = document.createElement('pre'), n = st.lines.filter(l => l.trim()).length;
          pre.className = 'term-out old' + (/\n$/.test(old) ? ' tgap' : '');
          if (st.lines.length > TERM_REPLAY) pre.textContent = old;
          else { let had = '', prev = run0(st.lines, 0); for (let k = 1; k <= st.lines.length; k++) { const cur = run0(st.lines, k); draw(pre, had, cur.screen, { p: prev.prompt, typed: prev.hide ? '' : st.lines[k - 1] }); had = cur.screen; prev = cur; } }
          if (old.split('\n').length > TERM_FOLD) {
            const d = document.createElement('details'); d.className = 'term-fold';
            d.innerHTML = '<summary><span>Already run' + (o.from ? ', from ' + esc(o.from) : '') + '</span><b>' + plural(n, 'line') + '</b></summary>';
            d.appendChild(pre); oldBox.appendChild(d);
          } else oldBox.appendChild(pre);
        }
      }
      draw(out, shown, now, echo);
      shown = now; out.classList.toggle('tgap', /\n$/.test(now)); out.hidden = !now;
    }
    /* The line to type on: the prompt, then the typing, which folds on to the next row as a terminal's does. The prompt is drawn under
       the typing layer, and the first row of typing starts where the prompt ends (measured, since a long prompt folds too). */
    function place() {
      const a = at.getBoundingClientRect(), b = line.getBoundingClientRect(), z = ZOOM || 1, row = parseFloat(getComputedStyle(line).lineHeight) || 21;
      if (!b.width) return;
      line.style.setProperty('--tx', Math.max(0, (a.left - b.left) / z) + 'px'); line.style.setProperty('--ty', Math.max(0, Math.round((a.top - b.top) / z / row) * row) + 'px');      // whole rows down, for a prompt that has folded
      grow();
    }
    function grow() { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, line.querySelector('.term-pr').offsetHeight) + 'px'; }
    const idle = () => line.classList.toggle('idle', !ta.value && document.activeElement !== ta && !locked);
    function prompt() {
      const closed = sess.closed;
      pt.textContent = ''; pt.appendChild(pnode(sess.prompt));
      if (lang === 'win' && !box.dataset.shell) box.dataset.shell = /^PS /.test(sess.prompt) ? 'ps' : 'cmd';      // a window opened as PowerShell is PowerShell's blue; typing powershell in Command Prompt keeps its black, as on Windows
      said.textContent = closed ? '' : sess.ask ? 'Your answer. ' : sess.more ? 'The next line. ' : 'Command line. ';
      line.hidden = closed; line.classList.toggle('hide', !!sess.hide); cc.hidden = !sess.more;
      ta.readOnly = locked || closed;
      place(); idle();
    }
    /* Under the screen: a tip for a command that has just failed, and anything else that isn't the machine talking. */
    function notes(tip) {
      extra.innerHTML = '';
      if (!lines.length && !base && !locked) extra.innerHTML = '<p class="term-idle">' + (o.idle || 'Type a command, then press Enter.') + '</p>';
      if (tip && sess.err && !sess.more) { const f = K.friendly(lang, sess.err, lines.join('\n')); if (f && f.tip) api.con.add('<div class="con-tip">' + inline(f.tip) + '</div>'); }
      if (sess.pend) api.con.add('<p class="term-note">' + (sess.pend === 'r' ? 'The PC will restart when the time is up.' : 'The PC will shut down when the time is up.') + '</p>');
      if (sess.closed) api.con.add('<p class="term-note">That closed the window. <b>Start again</b> opens a new one.</p>');
    }
    /* Output wider than the screen scrolls sideways. To be scrolled from a keyboard it has to be somewhere the Tab key can land (as code blocks are). */
    const wide = () => $$('pre', back).forEach(p => {
      const is = p.scrollWidth > p.clientWidth + 1;
      if (is && !p.hasAttribute('tabindex')) { p.tabIndex = 0; p.setAttribute('role', 'group'); p.setAttribute('aria-label', 'Output. It’s wider than the screen, and scrolls sideways.'); }
      else if (!is && p.hasAttribute('tabindex')) { p.removeAttribute('tabindex'); p.removeAttribute('role'); p.removeAttribute('aria-label'); }
    });
    const bottom = see => { wide(); back.scrollTop = back.scrollHeight; back.scrollLeft = 0; if (see) { try { (line.hidden ? back : line).scrollIntoView({ block: 'nearest' }); } catch (e) { } } };
    function gather() {       // names on the screen and in what was typed, newest first, for finishing a word (as Tab does in a real terminal)
      const seen = {}, all = [];
      (lines.join('\n') + '\n' + (sess ? sess.screen : '')).replace(/[A-Za-z_][A-Za-z0-9_.-]{2,}/g, w => { w = w.replace(/[.-]+$/, ''); if (w.length > 2) all.push(w); return w; });
      names = []; for (let i = all.length - 1; i >= 0 && names.length < 400; i--) if (!seen[all[i]]) { seen[all[i]] = 1; names.push(all[i]); }
    }
    /* Everything from the start: when the terminal opens, and after Start again. A short session is played a line at a time, so that
       each prompt and command is picked out as it would have been when typed. */
    function redraw() {
      back.setAttribute('aria-live', 'off'); setTimeout(() => back.setAttribute('aria-live', 'polite'), 120);      // what is there when it opens isn't news: only what comes after is read out
      shown = ''; out.textContent = '';
      const k0 = base && lines.length >= st.lines.length && st.lines.every((l, i) => lines[i] === l) ? st.lines.length : 0;
      sess = run(lines.length);
      if (lines.length - k0 > TERM_REPLAY || lines.length === k0) show(sess);
      else { let prev = run(k0); if (k0) show(prev); for (let n = k0 + 1; n <= lines.length; n++) { const cur = n === lines.length ? sess : run(n); show(cur, { p: prev.prompt, typed: prev.hide ? '' : lines[n - 1] }); prev = cur; } }
      prompt(); notes(false); gather(); bottom(false);
    }
    const setInput = v => { ta.value = v; grow(); idle(); suggest(); };
    /* Enter: the line joins the session, and the engine says what the screen shows now. */
    function enter(quiet) {
      if (locked || !sess || sess.closed) return false;
      const typed = ta.value.replace(/\s+$/, ''), was = sess;
      if (!typed.trim() && !(was.more || was.blank)) { setInput(''); return false; }       // nothing typed: nothing to run (in a here-document, an empty line is a line)
      if (lines.length >= MAX) { toast('That’s a long session. Start again for a fresh machine.'); return false; }
      lines.push(typed); if (!was.hide) remember(typed);
      hi = hist.length; kept = '';
      sess = run(lines.length);
      show(sess, { p: was.prompt, typed: was.hide ? '' : typed });
      setInput(''); prompt(); notes(true); gather(); bottom(true);
      if (o.onEnter && !quiet) o.onEnter(api.code, sess);
      return true;
    }
    function reset() {
      if (locked) return;
      lines = st.lines.slice(); redraw(); setInput(st.draft); hi = hist.length; kept = '';
      if (o.onReset) o.onReset();
    }
    function recall(d) {
      if (locked || !hist.length) return;
      const to = Math.max(0, Math.min(hist.length, hi + d)); if (to === hi) return;
      if (hi === hist.length) kept = ta.value;
      hi = to; setInput(hi === hist.length ? kept : hist[hi]);
      try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { }
    }
    function giveUp() {       // Control and C, in a loop or a here-document that isn't finished: its lines are let go
      if (locked || !sess || !sess.more) return;
      lines.splice(lines.length - sess.more, sess.more); redraw(); setInput(''); bottom(true);
      if (o.onType) o.onType();
    }
    /* Up to three ways to finish the word being typed: for the first word, commands; after that, names that are on the screen. */
    function suggest() {
      const pos = ta.selectionStart, v = ta.value, before = v.slice(0, pos), m = /[A-Za-z_][A-Za-z0-9_.-]*$/.exec(before), list = [];
      if (m && document.activeElement === ta && pos === ta.selectionEnd && !/[A-Za-z0-9_]/.test(v.charAt(pos)) && sess && !sess.hide && !locked) {
        const pre = m[0], low = pre.toLowerCase(), firstWord = !before.slice(0, before.length - pre.length).trim() && !sess.more && !sess.ask;
        const pool = firstWord ? W.words.concat(names) : names.concat(W.words), seen = {};
        for (let i = 0; i < pool.length && list.length < 3; i++) {
          const w = pool[i], k = w.toLowerCase();
          if (k.indexOf(low) === 0 && w.replace(/[^A-Za-z0-9_]+$/, '') !== pre && !seen[k]) { seen[k] = 1; list.push(w); }
        }
        sugN = pre.length;
      }
      const html = list.map(w => '<button type="button" tabindex="-1" class="sg" data-c="' + esc(w) + '" aria-label="Finish the word as ' + esc(w.trim()) + '">' + esc(w.trim()) + '</button>').join('');
      if (sugBox.innerHTML !== html) { sugBox.innerHTML = html; if (html) keys.scrollLeft = 0; keysEdge(keys); }
    }
    const finish = c => { const pos = ta.selectionStart; ta.setRangeText(c, pos - sugN, pos, 'end'); grow(); idle(); suggest(); if (o.onType) o.onType(); };
    const insert = t => { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); grow(); idle(); suggest(); if (o.onType) o.onType(); };
    // terminal tasks are typed, not pasted: typing a command out is how it's learned (their help shows commands to read, not to copy)
    if (o.typeOnly) ['paste', 'drop'].forEach(ev => ta.addEventListener(ev, e => { e.preventDefault(); toast('Type it in yourself. Typing a command out is how it sticks.'); }));
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); enter(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); recall(-1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); recall(1); }
      else if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) { const b = $('.sg', sugBox); if (b) { e.preventDefault(); finish(b.dataset.c); } }
      else if ((e.key === 'c' || e.key === 'C') && e.ctrlKey && !e.metaKey && ta.selectionStart === ta.selectionEnd && sess && sess.more) { e.preventDefault(); giveUp(); }
    });
    // a phone's keyboard may not send Enter as a key: a line break on its way in is Enter too
    ta.addEventListener('beforeinput', e => { if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); enter(); } });
    ta.addEventListener('input', e => {
      let v = ta.value;
      if (!e.isComposing) { const c = K.cleanTyped(v); if (c !== v) { const p = ta.selectionStart + (c.length - v.length); ta.value = c; try { ta.setSelectionRange(p, p); } catch (err) { } v = c; } }
      if (/[\n\r]/.test(v)) {                             // several lines at once (pasted into the Playground, or a line break that slipped past): each is entered in turn
        const parts = v.replace(/\r/g, '').split('\n'), last = parts.pop();
        for (let i = 0; i < parts.length && !locked; i++) { ta.value = parts[i]; if (!enter() && lines.length >= MAX) break; }
        if (!locked) setInput(last);
      }
      grow(); idle(); suggest(); if (o.onType) o.onType();
    });
    ['keyup', 'click', 'focus'].forEach(ev => ta.addEventListener(ev, () => { idle(); suggest(); }));
    ta.addEventListener('blur', () => { idle(); setTimeout(() => { if (document.activeElement !== ta) sugBox.innerHTML = ''; }, 120); });
    // a tap anywhere on the screen goes to the line being typed, as in a terminal window (unless text is being selected)
    $('.term-screen', box).addEventListener('click', e => {
      if (locked || e.target === ta || e.target.closest('summary, button, a')) return;
      const sel = window.getSelection && window.getSelection(); if (sel && !sel.isCollapsed) return;
      ta.focus();
    });
    keys.addEventListener('scroll', () => keysEdge(keys), { passive: true }); requestAnimationFrame(() => keysEdge(keys));
    keys.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });
    keys.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || locked) return;
      if (b.hasAttribute('data-ent')) enter(); else if (b.dataset.h) recall(+b.dataset.h); else if (b.hasAttribute('data-cc')) giveUp(); else if (b.dataset.c !== undefined) finish(b.dataset.c); else insert(b.dataset.k);
      ta.focus();
    });
    const head = $('.term-head', box);
    head.addEventListener('pointerdown', e => { if (e.target.closest('button')) e.preventDefault(); });      // the keyboard stays as it was: up if it was up
    head.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-again')) { reset(); toast(o.fresh || 'The machine is back as the task found it'); }
      else if (b.dataset.view === 'script' && o.swap) o.swap();
    });
    /* With the keyboard up there is only part of a screen left (fit, in 13-chrome.js, calls this). The scrollback takes what remains once
       the line being typed has its room, so that line stays in view however much has been printed; on the smallest screens the head goes too. */
    box.room = on => {
      box.classList.toggle('tight', on && main.clientHeight < 250);
      back.style.maxHeight = on ? Math.max(42, main.clientHeight - (box.offsetHeight - back.offsetHeight) - 22) + 'px' : '';
      back.scrollTop = back.scrollHeight;
    };
    if (typeof ResizeObserver === 'function') { let w = 0; new ResizeObserver(() => { if (line.offsetWidth !== w) { w = line.offsetWidth; place(); wide(); } }).observe(line); }
    oldBox.addEventListener('toggle', wide, true);      // what was folded away may be wide too
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (box.isConnected) place(); });
    const api = {
      box: box,
      get value() { return lines.join('\n') + (lines.length ? '\n' : '') + ta.value; },      // the session as a script: what the script view shows
      get code() { return lines.join('\n') + (lines.length ? '\n' : ''); },                  // the lines entered, without the one being typed
      get lines() { return lines.slice(); }, get sess() { return sess; }, get locked() { return locked; },
      set(v) { const p = termSplit(v); lines = p.lines.slice(); lines.forEach(remember); redraw(); setInput(p.draft); bottom(false); if (o.onType) o.onType(); },
      enter: enter, reset: reset, recall: recall, focus() { ta.focus(); },
      lock() { locked = true; box.classList.add('done'); ta.readOnly = true; sugBox.innerHTML = ''; $$('button', head).forEach(b => { b.disabled = true; }); idle(); if (document.activeElement === ta) ta.blur(); setTimeout(() => peek(box), 160); },
      /* The console's part, for the code that used to write to one: a comparison of outputs after a failed Check, a note, the tutor's button. */
      con: {
        clear() { extra.innerHTML = ''; act.innerHTML = ''; }, out() { }, flush() { },
        add(html) { const d = document.createElement('div'); d.innerHTML = html; extra.appendChild(d); bottom(false); return d; },
        error(f) { api.con.add('<div class="con-tip">' + inline(f.tip) + '</div>'); },
        diff(want, got) { $$('.con-diff', extra).forEach(x => x.parentNode.remove()); api.con.add('<div class="con-diff"><div><span>Goal</span><pre>' + (want === '' ? '(nothing)' : esc(want)) + '</pre></div><div><span>Yours</span><pre>' + (got === '' ? '(nothing)' : esc(got)) + '</pre></div></div>'); },
        input() { return Promise.resolve(''); },
        action(label, fn) { act.innerHTML = '<button type="button" class="key sm k2" data-tutor>' + label + '</button>'; act.firstChild.onclick = fn; },
        reveal() { peek(box); }
      }
    };
    redraw(); setInput(first.draft);
    termNow = api;
    return api;
  }

  /* ───────── sheet & tutor ───────── */
  let sheetNow = null;
  function openSheet(html) {
    const sh = $('#sheet'), from = document.activeElement; sh.hidden = false;
    sh.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">' + html + '</div>';
    const box = sh.firstChild, h = $('h3', box);
    if (h) { box.setAttribute('aria-label', h.textContent); h.setAttribute('aria-level', '2'); }
    scrollers(box);
    try { box.focus({ preventScroll: true }); } catch (e) { }
    const api = { el: box, onClose: null, close() {
      if (sh.hidden || sheetNow !== api) return;
      sh.hidden = true; sh.innerHTML = ''; sheetNow = null;
      if (api.onClose) api.onClose();
      // hand focus back to the button that opened it (never to a text box, which would pop the keyboard up)
      if (from && from.tagName === 'BUTTON' && document.contains(from)) { try { from.focus({ preventScroll: true }); } catch (e) { } }
    } };
    sheetNow = api;
    sh.onclick = e => { if (e.target === sh || e.target.closest('[data-close]')) api.close(); };
    return api;
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetNow) { e.preventDefault(); sheetNow.close(); } });
  /* A teaching card, shown again over a task that leans on it. The lesson's other cards are one tap away, in case the first isn't the one that's wanted. */
  /* A lesson's teaching cards, read again in a sheet. From the help after a miss it starts at the card the task leans on, with the
     lesson's other cards listed. From the lesson's back button (opt.only) it offers only the cards already reached, with Earlier and Later. */
  function lookBack(back, lang, opt) {
    opt = opt || {};
    const l = back.l, cards = l.steps.map((x, i) => [x, i]).filter(x => x[0].t === 'learn' && (!opt.only || opt.only.indexOf(x[1]) >= 0));
    const draw = i => {
      const c = l.steps[i], rest = cards.filter(x => x[1] !== i), at = cards.findIndex(x => x[1] === i);
      const nav = opt.only && cards.length > 1 ? '<div class="lb-nav">' +
        (at > 0 ? '<button type="button" class="key sm k2" data-card="' + cards[at - 1][1] + '">' + ICON.back + 'Earlier</button>' : '<span></span>') +
        (at < cards.length - 1 ? '<button type="button" class="key sm k2" data-card="' + cards[at + 1][1] + '">Later' + ICON.fwd + '</button>' : '') + '</div>' : '';
      return '<h3>' + esc(c.h) + '</h3><div class="sh-t lb"><div class="prose">' + rich(c.md || '') + '</div>' + (c.fig ? figHtml(c.fig) : '') +
        (c.code ? '<div class="code lines" tabindex="0" role="group" aria-label="Example code">' + codeLines(c.code, lang) + '</div>' : '') + (lang === 'xl' && c.code && c.sheet ? '<div class="xl-host lb-xl"></div>' : '') + '</div>' + nav +
        (rest.length ? '<p class="tag lb-more">' + (opt.only ? 'Cards so far in this lesson' : 'The other cards in this lesson') + '</p><div class="lb-list">' + rest.map(x => '<button type="button" class="key sm k2" data-card="' + x[1] + '">' + esc(x[0].h) + '</button>').join('') + '</div>' : '') +
        '<div class="acts"><button type="button" class="key k2 wide" data-close>' + esc(opt.close || 'Back to the task') + '</button></div>';
    };
    const sh = openSheet(draw(back.i));
    const dress = i => { const c = l.steps[i], x = $('.lb-xl', sh.el); if (x) xlExample(x, c, true); sh.el.setAttribute('aria-label', c.h); const h = $('h3', sh.el); if (h) h.setAttribute('aria-level', '2'); };
    dress(back.i);
    sh.el.addEventListener('click', e => { const b = e.target.closest('[data-card]'); if (!b) return; const i = +b.dataset.card; sh.el.innerHTML = draw(i); dress(i); sh.el.scrollTop = 0; try { sh.el.focus({ preventScroll: true }); } catch (err) { } });
  }
  /* Help with a terminal task's commands. First, what each command it uses does: the practice machine's manual page, or a line for each
     git command. Then, on request, the commands themselves, shown to be typed in: they can't be selected, and the task's terminal
     doesn't accept pasting (Editor's typeOnly). onReveal lets the task know the commands were shown. */
  const GIT_HELP = { init: 'start a repository in this folder', status: 'what has changed, and what is staged', add: 'stage changes, ready to be committed',
    commit: 'save what is staged, with a message after -m', log: 'the history of commits', diff: 'what has changed, line by line', branch: 'list, make or delete branches',
    switch: 'move to another branch (-c makes it first)', checkout: 'move to a branch or an older commit', merge: 'bring another branch’s commits into this one',
    restore: 'put a file back the way it was', remote: 'the copies of this repository kept elsewhere', push: 'send your commits to a remote', pull: 'fetch from a remote, and merge',
    fetch: 'download what’s new on a remote, without merging', clone: 'copy a whole repository', stash: 'put changes aside, and bring them back with pop',
    tag: 'give a commit a name, such as a release', revert: 'make a new commit that undoes an old one', reset: 'move the branch back to an earlier commit',
    show: 'one commit, in full', rebase: 'replay your commits on top of another branch', blame: 'who last changed each line', bisect: 'find the commit that broke something',
    reflog: 'everywhere the branch has pointed lately', config: 'settings, such as your name', rm: 'delete a file, and stage that', mv: 'rename a file, and stage that',
    'cherry-pick': 'copy one commit on to this branch' };
  const SHELL_WORDS = { for: 1, in: 1, do: 1, done: 1, if: 1, then: 1, else: 1, elif: 1, fi: 1, while: 1, until: 1, case: 1, esac: 1, function: 1, return: 1, local: 1, '{': 1, '}': 1 };
  function commandsOf(sol) {
    const out = [], seen = {};
    String(sol).split('\n').forEach(line => {
      line = line.replace(/(^|\s)#.*$/, '').trim(); if (!line) return;
      line.split(/\|\||&&|[|;]/).forEach(part => {
        let w = part.trim().replace(/^[({]\s*/, '').split(/\s+/); if (w[0] === 'sudo') w = w.slice(1);
        const cmd = w[0]; if (!cmd || SHELL_WORDS[cmd] || /[=$]/.test(cmd)) return;
        let key = cmd, text = '';
        if (cmd === 'git') { const sub = w.slice(1).find(x => !/^-/.test(x)); if (!sub || !GIT_HELP[sub]) return; key = 'git ' + sub; text = key + ': ' + GIT_HELP[sub]; }
        else text = K.sh.man ? K.sh.man(cmd) : '';
        if (!text || seen[key]) return; seen[key] = 1; out.push(text);
      });
    });
    return out;
  }
  function termHelp(s, lang, reveal, onReveal) {
    const mans = lang === 'rs' ? K.rs.help(s.sol, s.setup) : lang === 'win' ? K.win.help(s.sol, s.setup) : commandsOf(s.sol);
    const draw = () => '<h3>Help with the commands</h3><div class="sh-t th">' +
      (mans.length ? '<p>These are the commands this task uses, and what each one does. Work out how to put them together, then type them in.</p><div class="th-list">' +
        mans.map(t => {
          // a manual page's example lines are laid out in two columns, which don't fit a phone: each becomes the example, with its meaning under it
          const ls = t.split('\n'), ex = ls.slice(1).map(x => x.trim().split(/\s{2,}/)).filter(x => x[0]);
          return '<div class="th-man"><p><b>' + esc(ls[0]) + '</b></p>' + ex.map(x => '<div class="th-ex">' + (x.length > 1 ? '<code>' + esc(x[0]) + '</code><span>' + esc(x.slice(1).join(' ')) + '</span>' : '<span>' + esc(x[0]) + '</span>') + '</div>').join('') + '</div>';
        }).join('') + '</div>'
        : '<p>This task’s commands are all ones from earlier in the lesson.</p>') +
      (reveal ? '<p class="tag th-tag">The commands, to type in yourself</p><div class="code lines th-cmds" aria-label="The commands">' + codeLines(s.sol, lang) + '</div>' +
        '<p class="th-note">Pasting is switched off in the terminal for these tasks. Typing a command out is how it sticks.</p>'
        : '<div class="acts th-acts"><button type="button" class="key k2" data-reveal>Show me the commands</button></div>') +
      '</div><div class="acts"><button type="button" class="key wide" data-close>Back to the task</button></div>';
    const sh = openSheet(draw());
    if (reveal && onReveal) onReveal();
    sh.el.addEventListener('click', e => {
      if (!e.target.closest('[data-reveal]')) return;
      reveal = true; if (onReveal) onReveal(); sh.el.innerHTML = draw(); sh.el.scrollTop = 0;
    });
  }
  let SAMPLE = null;
  const GONE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
  const tutorRules = lang => 'You are the tutor inside a learn-to-code phone app. The learner is an adult and a complete beginner working through a ' + K.LANG[lang].name + ' course. ' +
    'Reply in British English, in plain friendly sentences, 90 words at most, with no headings and no bullet points. Put any code in backticks. ' +
    'Explain what went wrong in everyday words and point them towards the fix. Do not write out the whole corrected program unless their attempt is one small slip away. ' +
    'Only use ' + K.LANG[lang].name + ' features a beginner at this stage would know.';
  function lessonsSoFar() {
    if (!L || L.kind !== 'lesson') return '';
    const a = L.lesson.course.lessons;
    const upto = a.indexOf(L.lesson) + 1, from = Math.max(0, upto - 14);
    return '\nThey are on Level ' + L.lesson.unit.level.n + ' (' + L.lesson.unit.level.name + ') of the course' + (from ? ', with ' + from + ' earlier lessons behind them' : '') + '. Most recent lessons: ' + a.slice(from, upto).map(l => l.title).join(', ') + '.';
  }
  /* Research on AI tutors is blunt: handing over answers makes people worse once the help is gone, while a tutor that knows the answer
     but only gives hints does not. So the tutor is told the reference answer and forbidden from showing it. */
  const GUARD = '\nYou are given a reference answer so that your hints are accurate. Never show it, quote it or write out a complete answer, even if they ask for it directly. ' +
    'If they ask for the answer, say that working it out is the point and offer a more specific hint instead. Give one hint at a time, the smallest that gets them moving, and finish by saying what to try next.';
  const PLAN = lang => 'You are the tutor inside a learn-to-code phone app. The learner is an adult beginner about to attempt a ' + K.LANG[lang].name + ' task. ' +
    'Break the task into 3 to 5 short steps in plain British English, numbered, one line each. Say what each step achieves, not how to type it. Do not include any code, symbols or keywords at all.';
  async function askTutor(lang, details, o) {
    if (!SAMPLE) return;
    o = o || {};
    const sh = openSheet('<h3>' + (o.plan ? 'A plan for this task' : 'Tutor') + '</h3><div class="sh-t chat" aria-live="polite"></div>' +
      (o.plan ? '' : '<div class="ask" hidden><input class="tin" autocomplete="off" placeholder="Ask a follow-up question" aria-label="Ask a follow-up question"><button type="button" class="key sm" data-send disabled>Ask</button></div>') +
      '<div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
    const box = $('.sh-t', sh.el), ask = $('.ask', sh.el), inp = ask && $('input', ask), send = ask && $('[data-send]', ask), turns = [];
    let ctl = null, busy = false;
    sh.onClose = () => { if (ctl) ctl.abort(); };
    const base = (o.plan ? PLAN(lang) : tutorRules(lang) + (o.sol ? GUARD : '')) + lessonsSoFar() + (isSql(lang) ? '\n' + BY.sql.brief + (lang === 'tsql' ? ' The dialect is Microsoft SQL Server (T-SQL): TOP, LEN, ISNULL, GETDATE, variables that start with @, and stored procedures.' : '') : '') + '\n\n' + details +
      (o.sol ? '\n\nReference answer, for your eyes only:\n```\n' + o.sol + '\n```' : '');
    async function go1(question) {
      if (busy) return; busy = true;
      if (question) box.insertAdjacentHTML('beforeend', '<p class="me">' + esc(question) + '</p>');
      const out = document.createElement('div'); out.className = 'ai'; out.innerHTML = '<p class="thinking">Thinking</p>'; box.appendChild(out);
      box.parentNode.scrollTop = box.parentNode.scrollHeight;
      if (ask) { ask.hidden = true; }
      ctl = new AbortController();
      const prompt = base + turns.map(t => '\n\nThe learner then asked: ' + t.q + '\nYou replied: ' + t.a).join('') + (question ? '\n\nThe learner now asks: ' + question + '\nReply to that, keeping to the same rules.' : '');
      try {
        const r = await SAMPLE(prompt, { modelTier: 'quick', signal: ctl.signal, onText: u => { out.innerHTML = richAI(u.text, lang); } });
        out.innerHTML = richAI(r.text, lang);
        if (question) turns.push({ q: question, a: r.text });
        if (ask) {
          if (turns.length < 4) { ask.hidden = false; inp.value = ''; send.disabled = true; }
          else box.insertAdjacentHTML('beforeend', '<p class="muted">That’s as far as the tutor goes on one question. Have another go at it.</p>');
        }
      } catch (e) {
        const code = e && e.code;
        if (code === 'cancelled') return;
        if (GONE.indexOf(code) >= 0) {
          SAMPLE = null; out.innerHTML = '<p>The tutor isn’t switched on for this app, so it’s been hidden.</p>';
          $$('[data-tutor]').forEach(b => b.remove());
        } else if (code === 'rate_limited') out.innerHTML = '<p>The tutor is busy at the moment. Try again in a minute.</p>';
        else out.innerHTML = '<p>The tutor couldn’t answer just then. Close this and try again.</p>';
      }
      busy = false;
    }
    if (ask) {
      inp.oninput = () => { send.disabled = !inp.value.trim(); };
      inp.onkeydown = e => { if (e.key === 'Enter' && !send.disabled) { e.preventDefault(); send.click(); } };
      send.onclick = () => { const q = inp.value.trim().slice(0, 300); if (q) go1(q); };
    }
    go1('');
  }
  const tutorBtn = fn => SAMPLE ? [{ label: 'Explain', cls: 'k2', tutor: true, fn: fn }] : [];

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
    nav.innerHTML = [['dash', 'Home', ICON.home], ['home', 'Learn', ICON.learn], ['practice', 'Practise', ICON.review], ['play', 'Playground', ICON.code]].map(n =>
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
    const sh = openSheet('<div class="stk-top">' + blink(lit ? 'happy' : st ? '' : 'sad') + '<div><h3>' + st + '-day streak</h3><p>' + (lit ? 'Today is done.' : st ? 'Practise today to keep it going.' : 'One lesson starts a new streak.') + '</p></div></div>' +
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
  /* The row of courses on Practise and of languages in the Playground. It shows the ones in use, wrapped so that none is hidden, and a More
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
      if (line) $('.say p', main).textContent = line; moves.forEach(m => b.classList.remove(m)); void b.offsetWidth; b.classList.add(moves[k % moves.length]); };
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

  /* ───────── lesson engine ───────── */
  let L = null;
  function begin(kind, lesson, steps, lang) {
    L = { kind: kind, lesson: lesson, lang: lang, steps: steps, queue: steps.map((_, i) => i), done: 0, total: steps.length, miss: {}, rated: {}, carry: null, combo: 0, best: 0, qsnap: questSnap() };
    go('lesson');
  }
  /* A lesson opens with up to two due questions from earlier lessons, so old material keeps being retrieved. */
  function startLesson(l) {
    const t = dayNum(), warm = reviewPool(l.course)
      .filter(x => x.due <= t && S.mem[x.s.sid] && x.s.sid.indexOf(l.id + '.') !== 0 && x.s.t !== 'code' && x.s.t !== 'fix')
      .sort((a, b) => (a.due - b.due) || (a.r - b.r)).slice(0, 2).map(x => Object.assign({}, x.s, { tag: 'Warm-up from an earlier lesson' }));
    begin('lesson', l, warm.concat(l.steps), l.course.lang);
  }
  /* Once a question has been answered right a couple of times, the review asks for more: recall instead of recognition, writing instead of arranging. */
  async function upgrade(x, lang) {
    const s = x.s;
    if (x.str < 2) return s;
    if (s.t === 'choice' && s.code && s.opts[s.a].indexOf('\n') < 0 && (lang === 'py' || lang === 'mpy' || lang === 'js' || lang === 'ts' || lang === 'lua' || lang === 'sql')) {
      const r = await runCode(lang, s.code, { limit: 800 });
      if (!r.err && K.norm(r.out) === s.opts[s.a]) return { t: 'type', sid: s.sid, tag: 'Harder version: no options this time', q: 'Type exactly what this prints', code: s.code, answers: [s.opts[s.a]], why: s.why };
    }
    if (s.t === 'blank' && s.gaps.length === 1) return { t: 'type', sid: s.sid, tag: 'Harder version: type the missing piece', q: s.q, gap: s.code, answers: [s.gaps[0]], why: s.why };
    if (s.t === 'order' && !s.inline && s.out) {
      const kws = lang === 'py' || lang === 'mpy' ? ['if', 'elif', 'else', 'for', 'while', 'def', 'return'] : lang === 'lua' ? ['if', 'elseif', 'else', 'for', 'while', 'repeat', 'function', 'return'] : ['if', 'else', 'for', 'while', 'function', 'return'];
      const sol = s.lines.join('\n'), given = (lang === 'py' || lang === 'mpy' ? /^\w+\s*=[^=]/ : lang === 'lua' ? /^(local\s|\w+\s*=[^=])/ : /^(let|const)\s/).test(s.lines[0]) ? s.lines[0] + '\n' : '';
      return { t: 'code', sid: s.sid, tag: 'Harder version: write it from scratch', q: s.q, starter: given, expect: s.out,
        must: kws.filter(k => new RegExp('\\b' + k + '\\b').test(sol)).map(k => [new RegExp('\\b' + k + '\\b'), 'Use `' + k + '` here, the way the original did.']),
        hint: 'It ' + (given ? 'carries on' : 'starts') + ' with `' + s.lines[given ? 1 : 0].trim() + '`.', sol: sol, why: s.why };
    }
    return s;
  }
  /* A bonus for reviews: take an example the learner has seen, and ask what a variable ends up holding. */
  async function traceBonus(C) {
    const lang = C.lang, cands = [];
    if (lang !== 'py' && lang !== 'js' && lang !== 'ts' && lang !== 'lua') return null;
    C.lessons.forEach(l => { if (S.done[l.id]) l.steps.forEach(s => { if (s.t === 'learn' && s.code && !s.ins && s.code.indexOf('\n') > 0 && !/setTimeout|setInterval|Promise|\basync\b/.test(s.code)) cands.push(s); }); });
    shuffle(cands);
    for (let i = 0; i < Math.min(6, cands.length); i++) {
      const s = cands[i], tr = await runCode(lang, s.code, { trace: true, limit: 800 });
      if (tr.err || tr.steps.length < 3) continue;
      const first = {}, last = tr.steps[tr.steps.length - 1].vars;
      tr.steps.forEach(st => st.vars.forEach(v => { if (!(v[0] in first)) first[v[0]] = v[1]; }));
      const pick = shuffle(last.filter(v => !v[2] && first[v[0]] !== v[1] && /^(-?\d+(\.\d{1,2})?|True|False|true|false|'[^']{1,12}')$/.test(v[1])))[0];
      if (pick) return { t: 'type', tag: 'Bonus: run it in your head', q: 'When this has finished, what is the value of `' + pick[0] + '`?', code: s.code,
        answers: [pick[1], pick[1].replace(/^'|'$/g, '')], why: 'If that one was hard to follow, use Step on an example to watch each value change.' };
    }
    return null;
  }
  /* Being able to say what code does, in plain words, sits between tracing it and writing it. So reviews sometimes ask for exactly that. */
  async function explainBonus(C) {
    if (!SAMPLE || C.lang === 'html' || isRx(C.lang)) return null;
    const cands = [];
    C.lessons.forEach(l => { if (S.done[l.id]) l.steps.forEach(s => { if (s.t === 'learn' && s.code && s.out && !s.ins && (C.lang === 'sql' || s.code.split('\n').length > 2)) cands.push(s); }); });
    if (!cands.length) return null;
    const s = cands[Math.floor(Math.random() * cands.length)];
    return { t: 'explain', tag: 'Bonus: say it in your own words', q: C.lang === 'sql' ? 'In plain English, what does this query find out?' : 'In plain English, what does this code do overall?', code: s.code, out: s.out, ref: s.h + '. ' + s.md };
  }
  let starting = false;
  async function startSet(title, picks) {
    if (starting) return; starting = true;
    const C = cur(), steps = [];
    try {
      for (const x of picks) steps.push(await upgrade(x, C.lang));
      if (title === 'Review') { const first = SAMPLE && Math.random() < 0.5 ? explainBonus : traceBonus, extra = (await first(C)) || (await (first === traceBonus ? explainBonus : traceBonus)(C)); if (extra) steps.push(extra); }
    } catch (e) { }
    starting = false;
    begin('practice', { id: 'practice', title: title, course: C }, shuffle(steps), C.lang);
  }
  function startReview() {
    const C = cur(), t = dayNum(), pool = reviewPool(C);
    if (!pool.length) { toast('Finish a lesson first'); return; }
    pool.sort((a, b) => (a.due - b.due) || (a.str - b.str) || (a.r - b.r));
    const picked = [];
    let codeN = 0;
    pool.forEach(x => {
      if (picked.length >= 6) return;
      const isCode = x.s.t === 'code' || x.s.t === 'fix';
      if (isCode && codeN >= 2) return;
      if (x.due > t && picked.length >= 5) return;
      if (isCode) codeN++;
      picked.push(x);
    });
    startSet('Review', picked);
  }
  /* ── Rebuild: a finished Build comes back a week later as one task, from the editor it started with. No stages, one brief. ──
     The final stage's own checks judge it, so nothing new has to be written for any of the builds. */
  const REBUILD_GAP = 7;
  const stagesOf = l => l.steps.filter(s => s.t === 'code' || s.t === 'fix');
  const canRebuild = l => { if (!l.build || l.open || l.course.lang === 'xl') return false; const st = stagesOf(l); return st.length >= 2 && st.slice(1).every(s => s.carry); };
  const buildName = l => l.title.replace(/^(Build|Project):\s*/, '');
  function rebuilds(C) {
    const t = dayNum(), ready = [], wait = [];
    let done = 0;
    C.lessons.forEach(l => {
      const d = S.done[l.id]; if (!d || !canRebuild(l)) return;
      if (S.rb[l.id]) { done++; return; }
      const age = d.d ? t - d.d : 999;                    // finished before dates were kept: long enough ago
      (age >= REBUILD_GAP ? ready : wait).push({ l: l, age: age });
    });
    ready.sort((a, b) => b.age - a.age); wait.sort((a, b) => b.age - a.age);
    return { ready: ready, wait: wait, done: done };
  }
  function rebuildStep(l) {
    const st = stagesOf(l), first = st[0], last = st[st.length - 1];
    // a build that was written as a script, in the editor, is rebuilt as one; a build of commands is rebuilt in the terminal (see the note on terminal tasks in 18-step-code.js)
    return Object.assign({}, last, { carry: false, sid: null, tag: 'From a blank page', q: 'Rebuild ' + buildName(l) + ', in one go', asScript: st.some(x => x.asScript),
      md: 'You built this in ' + st.length + ' stages. This time there are none. Here’s everything it has to do.\n\n' + st.map((x, i) => (i + 1) + '. ' + x.q.replace(/^Stage \d+\.\s*/, '')).join('\n\n'),
      starter: first.starter || '', hint: 'Build it in the same order as before, and ' + (isTerm(l.course.lang) ? 'look at what each part does as you go.' : 'press Run after each part.') + (first.hint ? ' The first part: ' + first.hint : '') });
  }
  function startRebuild(l) { begin('rebuild', { id: 'rebuild', title: buildName(l), course: l.course, src: l }, [rebuildStep(l)], l.course.lang); }
  function startWeak() {
    const pool = reviewPool(cur()).filter(x => S.mem[x.s.sid] && x.str === 0).sort((a, b) => a.r - b.r).slice(0, 6);
    if (!pool.length) { toast('No weak spots right now'); return; }
    startSet('Weak spots', pool);
  }
  const PRE = { react: 'JavaScript', next: 'React', tsql: 'SQL', cf: 'JavaScript', sec: 'Linux', ai: 'Python', ts: 'JavaScript', el: 'Python' };   // courses that build on another
  const COURSE_SAYS = { tsql: 'T-SQL, variables and stored procedures', cf: 'Run your code close to every visitor', next: 'Turn React into a full website', git: 'Save, share and undo your work', excel: 'Formulas that do the sums for you', python: 'Programs, automation and data', js: 'Web pages that do things', sql: 'Ask questions of a database', web: 'How web pages are built and styled', react: 'Build interfaces from components' };
  /* Fourteen courses are too many for one flat list, so they are shown in groups wherever a course is chosen. */
  const GROUPS = [['Programming', ['python', 'js', 'ts', 'lua']], ['Web', ['web', 'react', 'next', 'cf']], ['Data', ['sql', 'tsql', 'excel']], ['AI', ['ai']], ['Systems and security', ['git', 'linux', 'net', 'sec']], ['Hardware', ['pc', 'rs', 'it', 'cw', 'el']]];
  const grouped = () => { const seen = {}, out = GROUPS.map(g => [g[0], g[1].filter(id => BY[id]).map(id => (seen[id] = 1, BY[id]))]).filter(g => g[1].length), rest = COURSES.filter(c => !seen[c.id]); if (rest.length) out.push(['More', rest]); return out; };
  function firstThing() { const l = cur().lang; return l === 'pc' ? 'we’ll look inside a PC' : l === 'cw' ? 'we’ll switch on your first bits' : isTerm(l) ? 'we’ll type your first command' : l === 'xl' ? 'we’ll write your first formula' : 'we’ll write your first line of code'; }
  /* Every course, grouped. From the home screen it switches course. Practise and the Playground pass `pick`, to choose what they are showing
     without leaving, and the Playground passes its own heading and the course whose language is in the editor. */
  function courseSheet(o) {
    o = o || {};
    const now = o.sel || S.course;
    const sh = openSheet('<h3>' + (o.title || 'Courses') + '</h3><div class="sh-t"><p>' + (o.lead || 'Switch whenever you like. Your progress in each one is kept.') + '</p></div><div class="ideas">' +
      grouped().map(g => [g[0], g[1].filter(c => !o.langs || canon(c.lang) === c)]).filter(g => g[1].length).map(g => '<p class="nu grp"># ' + esc(g[0]) + '</p>' + g[1].map(c => { const n = doneCount(c); return '<button type="button" class="nrow crs' + (c.id === now ? ' on' : '') + '" data-pick="' + c.id + '"' + (c.id === now ? ' aria-current="true"' : '') + '>' + artTile(c) + '<b>' + esc(c.name) + '</b><small>' + esc(c.says || COURSE_SAYS[c.id] || '') + (n ? ' · ' + n + ' of ' + c.lessons.length + ' done' : ' · ' + c.lessons.length + ' lessons' + (PRE[c.id] ? ' · best after ' + PRE[c.id] : '')) + '</small>' + (n ? '<i class="nbar"><i style="width:' + Math.round(n / c.lessons.length * 100) + '%"></i></i>' : '') + '</button>'; }).join('')).join('') +
      '</div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
    sh.el.onclick = e => { const b = e.target.closest('[data-pick]'); if (!b) return; sh.close(); if (o.pick) { o.pick(BY[b.dataset.pick]); return; } if (b.dataset.pick !== S.course) { S.course = b.dataset.pick; save(true); } go('home'); };
  }
  function checkpointSheet(u) {
    const C = cur(), all = u.lessons.every(l => S.done[l.id]), lv = u.level === true;
    const name = lv ? 'Level ' + u.n + ' test' : 'Unit ' + (C.units.indexOf(u) + 1) + ' checkpoint', nq = lv ? 9 : 6, nc = lv ? 3 : 2;
    const sh = openSheet('<h3>' + name + '</h3><div class="sh-t"><p>' + (lv ? 'Twelve questions from across the whole ' + esc(u.name) + ' level, three of them coding tasks. Get at least nine right first time to pass.'
      : 'Eight questions from across “' + esc(u.title) + '”, two of them coding tasks. Get at least six right first time to pass.') + '</p>' +
      (all ? '' : '<p>Passing ticks off every lesson in this ' + (lv ? 'level' : 'unit') + ', so it’s the quick route if you know this already.</p>') + '</div>' +
      '<div class="acts"><button type="button" class="key k2" data-close>Not now</button><button type="button" class="key wide" data-start>Start ' + (lv ? 'the test' : 'checkpoint') + '</button></div>');
    $('[data-start]', sh.el).onclick = () => {
      sh.close();
      const quick = [], code = [];
      u.lessons.forEach(l => l.steps.forEach(s => { if (s.t === 'learn' || s.t === 'open' || s.t === 'do' || s.carry || s.long || (l.build && s.t === 'code')) return; (s.t === 'code' || s.t === 'fix' ? code : quick).push(s); }));
      begin('checkpoint', { id: 'cp', title: name, course: C, unit: u }, shuffle(quick).slice(0, nq).concat(shuffle(code).slice(0, nc)), C.lang);
    };
  }
  async function startChallenge() {
    if (!SAMPLE) return;
    const C = cur(), lang = C.lang, LN = K.LANG[lang].name, known = C.lessons.filter(l => S.done[l.id]);
    if (!known.length) { toast('Finish a lesson first'); return; }
    const sh = openSheet('<h3>Fresh challenge</h3><div class="sh-t"><p class="thinking">Writing you a new task</p></div><div class="acts"><button type="button" class="key k2 wide" data-close>Cancel</button></div>');
    const box = $('.sh-t', sh.el), ctl = new AbortController();
    sh.onClose = () => ctl.abort();
    const prompt = lang === 'sql' ? 'Write one small SQL exercise for an adult beginner learning SQL on their phone. ' + C.brief + '\n' +
      'They have covered only these lessons: ' + known.map(l => l.title).join(', ') + '.\nUse only features those lessons would have taught. ' +
      'The answer must be a single SELECT query that returns between 1 and 6 rows and at most 3 columns. Keep each line of the query under 34 characters.\n' +
      'Reply with only a JSON object with these string fields: "title" (2 to 4 words), "task" (one or two plain sentences in British English saying what to show, naming any column headings the result must use), ' +
      '"starter" (an empty string), "solution" (the query), "hint" (one sentence).'
      : 'Write one small coding exercise for an adult beginner who is learning ' + LN + ' on their phone.\n' +
      'They have covered only these lessons: ' + known.map(l => l.title).join(', ') + '.\nUse only features those lessons would have taught. ' +
      'The finished program must print between 1 and 6 short lines, must not ask for any input, and must not use randomness, dates or times, so its output is always the same. Keep every line of code under 34 characters. ' +
      'Choose an everyday or game-flavoured scenario, and make it more interesting than printing a fixed message.\n' +
      'Reply with only a JSON object with these string fields: "title" (2 to 4 words), "task" (one or two plain sentences in British English telling the learner what the program should do), ' +
      '"starter" (code the learner begins with, such as variables to use, or an empty string), "solution" (a complete working program that begins with the starter), "hint" (one sentence).';
    const fail = msg => { box.innerHTML = '<p>' + msg + '</p>'; $('[data-close]', sh.el).firstChild.textContent = 'Close'; };
    const dud = 'That one didn’t come out right. Close this and try another.';
    try {
      const ch = await SAMPLE.json(prompt, { modelTier: 'quick', cache: false, signal: ctl.signal });
      const ok = ch && ['title', 'task', 'solution'].every(k => typeof ch[k] === 'string' && ch[k].trim());
      if (!ok) { fail(dud); return; }
      const starter = typeof ch.starter === 'string' && ch.starter.trim() ? ch.starter.replace(/\s+$/, '') + '\n' : '';
      const r = await runCode(lang, ch.solution, { limit: 2500 });
      const want = K.norm(r.out);
      const r0 = starter ? await runCode(lang, starter, { limit: 2500 }) : { out: '' };
      if (ctl.signal.aborted) return;
      if (r.err || !want || want.split('\n').length > 10 || K.norm(r0.out) === want) { fail(dud); return; }
      sh.onClose = null; sh.close();
      begin('challenge', { id: 'challenge', title: ch.title.trim().slice(0, 40), course: C },
        [{ t: 'code', q: ch.task.trim(), starter: starter, expect: want, hint: typeof ch.hint === 'string' ? ch.hint : '', sol: ch.solution }], lang);
    } catch (e) {
      const code = e && e.code;
      if (code === 'cancelled') return;
      if (GONE.indexOf(code) >= 0) { SAMPLE = null; fail('Challenges need permission to ask Claude, and that isn’t switched on for this app.'); }
      else if (code === 'rate_limited') fail('Claude is busy at the moment. Try again in a minute.');
      else fail(dud);
    }
  }
  function viewLesson() {
    topEl.innerHTML = '<div class="ltop"><button type="button" class="x" aria-label="Leave">' + ICON.x + '</button><button type="button" class="x lb-open" aria-label="Look back at earlier cards" hidden>' + ICON.back + '</button><div class="prog" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="' + L.total + '" aria-valuenow="0"><i style="width:3%"></i></div><span class="combo" hidden></span></div>';
    $('.x', topEl).onclick = () => {
      const sh = openSheet('<h3>Leave now?</h3><div class="sh-t"><p>You’ll lose your place and start from the beginning next time.</p></div>' +
        '<div class="acts"><button type="button" class="key k2" data-leave>Leave</button><button type="button" class="key wide" data-close>Keep going</button></div>');
      $('[data-leave]', sh.el).onclick = () => { const back = L.kind === 'lesson' ? 'home' : 'practice'; sh.close(); L = null; go(back); };
    };
    $('.lb-open', topEl).onclick = lookBackHere;
    renderStep();
  }
  /* The back button: the lesson's teaching cards that have been reached so far, to read again without losing your place. */
  function seenCards(cur) {
    if (!L || L.kind !== 'lesson' || !L.lesson) return [];
    const own = L.lesson.steps;
    return Object.keys(L.seen || {}).map(Number).filter(i => i !== cur && L.steps[i] && L.steps[i].t === 'learn')
      .map(i => own.indexOf(L.steps[i])).filter(i => i >= 0).sort((a, b) => a - b);
  }
  function lookBackHere() {
    const idx = L.queue[0], list = seenCards(idx); if (!list.length) return;
    const here = L.lesson.steps.indexOf(L.steps[idx]), before = list.filter(i => here < 0 || i < here);
    lookBack({ l: L.lesson, i: before.length ? before[before.length - 1] : list[list.length - 1] }, L.lang, { only: list, close: 'Back to the lesson' });
  }
  function setProg() {
    const p = $('.prog', topEl); if (!p) return;
    p.setAttribute('aria-valuenow', L.done); p.firstChild.style.width = Math.max(3, L.done / L.total * 100) + '%';
  }
  function renderStep() {
    const idx = L.queue[0], s = L.steps[idx];
    foot.className = ''; foot.innerHTML = ''; main.scrollTop = 0; setProg();
    (L.seen || (L.seen = {}))[idx] = 1;
    const lb = $('.lb-open', topEl); if (lb) lb.hidden = !seenCards(idx).length;
    main.innerHTML = '<h1 class="sr">' + esc(L.lesson.title) + ', step ' + (L.done + 1) + ' of ' + L.total + '</h1><article class="step" data-lang="' + L.lang + '"></article>'; fit();
    const stepEl = main.lastChild;
    ({ learn: stepLearn, choice: stepChoice, blank: stepBlank, order: stepOrder, code: stepCode, fix: stepCode, type: stepType, spot: stepSpot, explain: stepExplain, open: stepOpen, do: stepDo })[s.t](s, stepEl, idx);
    app.dataset.two = stepEl.classList.contains('two') ? '1' : '0';
    // a spreadsheet question shows the sheet it's asking about
    if (L.lang === 'xl' && s.sheet && !/^(learn|code|fix)$/.test(s.t)) { const qEl = $('.q', stepEl); if (qEl) qEl.insertAdjacentHTML('afterend', '<div class="xl-host ask">' + xlGrid(K.xl.evaluate(K.xl.build(s.sheet, null, s.names))) + '</div>'); }
    if (s.tag) stepEl.insertAdjacentHTML('afterbegin', '<p class="tag">' + esc(s.tag) + '</p>');
    reach();
  }
  function pass() { L.queue.shift(); L.done++; setProg(); if (L.queue.length) renderStep(); else finish(); }
  function again() { L.queue.push(L.queue.shift()); renderStep(); }
  function footBtn(label, fn, disabled) {
    foot.className = ''; foot.innerHTML = '<button type="button" class="key wide"' + (disabled ? ' disabled' : '') + '><span>' + label + '</span></button>';
    const b = foot.firstChild; b.onclick = fn; return b;
  }
  /* A keyboard user must be able to scroll the page even when nothing on it can take focus, as when every answer has just been marked. */
  function reach() {
    scrollers(main);
    const stuck = main.scrollHeight > main.clientHeight + 1 && !main.querySelector('button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), [tabindex="0"]');
    main.tabIndex = stuck ? 0 : -1;
  }
  function footFb(ok, title, html, buttons) {
    foot.className = 'fb ' + (ok ? 'ok' : 'bad');
    foot.innerHTML = '<div class="fb-h">' + (ok ? ICON.check : ICON.x) + esc(title) + fbBlink(ok) + '</div>' + (html ? '<div class="fb-t">' + html + '</div>' : '') + '<div class="fb-acts"></div>';
    const acts = $('.fb-acts', foot);
    buttons.forEach(b => {
      const e = document.createElement('button'); e.type = 'button'; e.className = 'key ' + (b.cls || ''); e.innerHTML = '<span>' + b.label + '</span>';
      if (b.tutor) e.setAttribute('data-tutor', ''); e.onclick = b.fn; acts.appendChild(e);
    });
    // The panel has just taken space from the page: keep the marked answer in view rather than hidden behind it.
    const seen = $('.opt.right, .cl.right, .opt.wrong, .cl.wrong', main);
    if (seen && seen.scrollIntoView) seen.scrollIntoView({ block: 'nearest' });
    const right = $('.opt.right, .cl.right', main);
    if (right && right.scrollIntoView) right.scrollIntoView({ block: 'nearest' });
    reach();
  }
  const PRAISE = ['Correct', 'Nice one', 'Spot on', 'That’s it', 'Good work'];
  function score(s, idx, ok) { if (!L.rated[idx]) { L.rated[idx] = 1; rate(s, ok); } if (!ok) L.miss[idx] = 1; }
  function showCombo() {
    const c = $('.combo', topEl); if (!c) return;
    c.hidden = L.combo < 2; c.textContent = '×' + L.combo;
    c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
  }
  function good(s, idx, extra) {
    const first = !L.miss[idx];
    score(s, idx, true);
    if (first) { L.combo++; L.best = Math.max(L.best, L.combo); bump('combo', L.combo, true); }
    SND.ok(); showCombo();
    const title = first && (L.combo === 3 || L.combo === 5 || L.combo === 10) ? L.combo + ' in a row' : (first ? PRAISE : RECOVER)[Math.floor(Math.random() * (first ? PRAISE : RECOVER).length)];
    footFb(true, title, s.why ? '<p>' + inline(s.why) + '</p>' : '', (extra || []).concat([{ label: 'Continue', cls: 'ok wide', fn: pass }]));
  }
  function wrong(s, idx, answerHtml, tutorFn) {
    SND.bad(); score(s, idx, false); L.combo = 0; showCombo();
    footFb(false, 'Not quite', (answerHtml || '') + (s.why ? '<p>' + inline(s.why) + '</p>' : ''),
      tutorBtn(tutorFn).concat([{ label: 'Got it', cls: 'bad wide', fn: again }]));
  }
  /* Find the bug: tap the line that is wrong. */
  function stepSpot(s, el, idx) {
    const lang = L.lang;
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2><div class="code lines pick" role="radiogroup">' + hl(s.code, lang).split('\n').map((l, i) =>
      '<button type="button" class="cl" role="radio" aria-checked="false" data-l="' + (i + 1) + '"><span class="n">' + (i + 1) + '</span>' + (l || ' ') + '</button>').join('') + '</div>';
    const lines = $$('.cl', el);
    let sel = 0;
    const btn = footBtn('Check', () => {
      lines.forEach(x => { const n = +x.dataset.l; x.disabled = true; x.classList.remove('on'); if (n === s.a) x.classList.add('right'); else if (n === sel) x.classList.add('wrong'); });
      if (sel === s.a) good(s, idx);
      else wrong(s, idx, '', () => askTutor(lang, 'Find-the-bug question: ' + s.q + '\nCode:\n```\n' + s.code + '\n```\nThey picked line ' + sel + '. The bug is on line ' + s.a + '.\nExplain why.'));
    }, true);
    lines.forEach(b => { b.onclick = () => { sel = +b.dataset.l; lines.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); btn.disabled = false; }; });
  }
  /* Explain in plain English, marked for meaning by the tutor. If the tutor can't be reached, the question is simply skipped. */
  function stepExplain(s, el, idx) {
    const lang = L.lang;
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2>' + codeBox(s.code, lang) +
      '<textarea class="tin say" rows="3" placeholder="One or two sentences is plenty" aria-label="Your explanation"></textarea>';
    const ta = $('.say', el);
    const btn = footBtn('Check', async () => {
      const answer = ta.value.trim().slice(0, 400);
      ta.disabled = true; footBtn('Reading your answer…', () => { }, true);
      let v = null;
      try {
        v = await SAMPLE.json('You are marking a beginner’s answer in a learn-to-code app. They were shown this ' + K.LANG[lang].name + ' code and asked to say, in plain English, what it does overall.\n' +
          'Code:\n```\n' + s.code + '\n```\nWhat it produces:\n' + s.out + '\nWhat the lesson said about it: ' + s.ref + '\nTheir answer: "' + answer + '"\n' +
          'Mark it generously, on meaning and not on wording or spelling. "yes" if it captures what the code achieves overall. "partly" if it is on the right lines but misses something that matters, or only narrates line by line. "no" if it is wrong or says nothing. ' +
          'Reply with only a JSON object with three string fields: "verdict" (yes, partly or no), "note" (one short, kind sentence to the learner in British English about what was right or missing), "model" (one plain sentence saying what the code does overall).',
          { modelTier: 'quick', cache: false });
      } catch (e) { if (e && GONE.indexOf(e.code) >= 0) SAMPLE = null; }
      if (!L) return;
      if (!v || !/^(yes|partly|no)$/.test(String(v.verdict))) { toast('The tutor couldn’t mark that one, so it’s been skipped'); pass(); return; }
      const body = '<p>' + esc(String(v.note || '')) + '</p><p><b>One way to put it:</b> ' + esc(String(v.model || '')) + '</p>';
      if (v.verdict === 'no') { SND.bad(); L.miss[idx] = 1; L.combo = 0; showCombo(); footFb(false, 'Not quite', body, [{ label: 'Continue', cls: 'bad wide', fn: pass }]); }
      else { SND.ok(); footFb(true, v.verdict === 'yes' ? 'Well put' : 'On the right lines', body, [{ label: 'Continue', cls: 'ok wide', fn: pass }]); }
    }, true);
    ta.oninput = () => { btn.disabled = ta.value.trim().length < 8; };
  }
  /* A typed answer: recall rather than recognition. */
  function stepType(s, el, idx) {
    const lang = L.lang;
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2>' + (s.gap || s.code ? '<pre class="code">' + (s.gap ? s.gap.split('___').map(p => hl(p, lang)).join('<span class="gap ask">?</span>') : hl(s.code, lang)) + '</pre>' : '') +
      '<input class="tin" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Type your answer" aria-label="Your answer">';
    const inp = $('.tin', el), clean = v => K.cleanTyped(String(v)).trim().replace(/'/g, '"').replace(/\s+/g, ' ');
    const btn = footBtn('Check', () => {
      inp.disabled = true;
      const ok = s.answers.some(a => clean(a) === clean(inp.value));
      inp.classList.add(ok ? 'right' : 'wrong');
      if (ok) good(s, idx);
      else wrong(s, idx, '<p>The answer is <code class="ic">' + esc(s.answers[0]) + '</code></p>', () => askTutor(lang, 'Question: ' + s.q + '\nCode:\n```\n' + (s.gap || s.code || '') + '\n```\nThey typed: ' + inp.value + '\nCorrect answer: ' + s.answers[0] + '\nExplain why.'));
    }, true);
    inp.oninput = () => { btn.disabled = !inp.value.trim(); };
    inp.onkeydown = e => { if (e.key === 'Enter' && !btn.disabled) { e.preventDefault(); btn.click(); } };
  }
  const cfOf = (s, reqs) => ({ reqs: reqs, vars: s.vars, kv: s.kv, d1: s.d1, net: s.net, r2: s.r2, dos: s.dos, queues: s.queues, assets: s.assets, workerFirst: s.workerFirst, cache: s.cache, limits: s.limits });   // what a Worker step runs against
  const goalBox = (label, text) => '<div class="goal-box"><span>' + esc(label) + '</span><pre>' + esc(text) + '</pre></div>';

  const figHtml = id => { const f = typeof LOOP_FIGS !== 'undefined' && LOOP_FIGS[id]; return f ? '<figure class="fig' + (f.img ? ' photo' : '') + '">' + (f.img ? '<img src="' + f.img + '" width="' + f.w + '" height="' + f.h + '" alt="' + esc(f.alt).replace(/"/g, '&quot;') + '" decoding="async">' : '<div role="img" aria-label="' + esc(f.alt).replace(/"/g, '&quot;') + '">' + f.svg + '</div>') + '<figcaption>' + esc(f.cap) + (f.by ? '<a class="fig-by" href="' + esc(f.by.page) + '" target="_blank" rel="noopener">' + (f.by.who ? 'Photo: ' + esc(f.by.who) + ', Wikimedia Commons, ' : 'Photo from Wikimedia Commons, ') + esc(f.by.lic) + '</a>' : '') + '</figcaption></figure>' : ''; };
  function stepLearn(s, el) {
    const lang = L.lang;
    el.innerHTML = '<h2 class="q">' + esc(s.h) + '</h2><div class="prose">' + rich(s.md) + '</div>' + (s.fig ? figHtml(s.fig) : '') +
      (s.code ? '<div class="snip"><div class="code lines" tabindex="0" role="group" aria-label="Example code">' + codeLines(s.code, lang) + '</div><div class="snip-host"><div class="snip-out"><span>Console</span><pre class="wait">Run the example to see what it prints.</pre></div></div></div>' : '');
    if (!s.code || s.norun) { if (s.norun) { const sh = $('.snip-host', el); if (sh) sh.remove(); } footBtn('Continue', pass); return; }
    if (lang === 'html' || isRx(lang)) { $('.snip-out span', el).textContent = 'Preview'; $('.snip-out pre', el).textContent = isRx(lang) ? 'Run the example to see it work.' : 'Run the example to see the page.'; }
    else if (isSql(lang)) { $('.snip-out span', el).textContent = 'Result'; $('.snip-out pre', el).textContent = 'Run the example to see the answer.'; }
    else if (lang === 'git') { $('.snip-out span', el).textContent = 'Terminal'; $('.snip-out pre', el).textContent = 'Run the example to see what Git says.'; }
    else if (lang === 'rs') { $('.snip-out span', el).textContent = 'Console'; $('.snip-out pre', el).textContent = 'Run the example to see what the device says.'; }
    else if (lang === 'win') { $('.snip-out span', el).textContent = 'Terminal'; $('.snip-out pre', el).textContent = 'Run the example to see what Windows says.'; }
    else if (lang === 'cf') { $('.snip-out span', el).textContent = 'Response'; $('.snip-out pre', el).textContent = 'Run the example to send the request.'; }
    else if (isSh(lang)) { $('.snip-out span', el).textContent = 'Terminal'; $('.snip-out pre', el).textContent = 'Run the example to see what the terminal says.'; }
    else if (lang === 'pc') { $('.snip-out span', el).textContent = 'Build check'; $('.snip-out pre', el).textContent = 'Run the example to check the build.'; }
    else if (lang === 'cw') { $('.snip-out span', el).textContent = 'Output'; $('.snip-out pre', el).textContent = 'Run the example to see what it does.'; }
    else if (lang === 'xl') { $('.snip-host', el).innerHTML = '<div class="snip-out pvw"><span>Sheet</span><div class="xl-host"></div><div class="xl-note"></div></div>'; xlExample($('.xl-host', el), s, false); }
    const host = $('.snip-host', el), markLine = n => $$('.cl', el).forEach(c => c.classList.toggle('on', +c.dataset.l === n));
    let shown = '', typeErr = false, drawn = null, cwStop = false, cwAsm = false, board = null;   // a TypeScript example stopped by a type error never ran, so there is nothing to step through; drawn, cwStop and cwAsm: a How computers work circuit's drawing, whether it stopped, and whether the program never got past the assembler (so, like a TypeScript type error, there is nothing to step through) with a message
    const withBoard = (b, text) => { const o = $('.snip-out', host), old = $('.brd', host); if (old) old.remove(); if (!o) return; $('pre', o).hidden = !!b && !text; if (!b) return; const d = document.createElement('div'); o.insertBefore(d, $('pre', o)); boardView(d, b); };
    const showOut = () => {
      host.innerHTML = '<div class="snip-out"><span>' + (isSql(lang) ? 'Result' : lang === 'rs' ? 'Console' : isTerm(lang) ? 'Terminal' : lang === 'pc' ? 'Build check' : lang === 'cw' ? 'Output' : lang === 'cf' ? 'Response' : 'Console') + '</span><pre></pre>' + '<div class="snip-acts">' + (s.code.indexOf('\n') > 0 && (lang === 'py' || lang === 'js' || lang === 'lua' || (lang === 'ts' && !typeErr) || (lang === 'cw' && !cwAsm && K.cw.isProgram(s.code, s.setup))) ? '<button type="button" class="key sm k2 snip-step">' + ICON.steps + 'Step through it</button>' : '') + '<button type="button" class="key sm k2 snip-edit">Change it</button></div></div>';
      $('pre', host).textContent = shown; withBoard(board, shown);
      if (drawn) $('pre', host).insertAdjacentHTML('afterend', drawHtml(drawn));
      if (lang === 'cw') $('pre', host).classList.toggle('bad', cwStop);
      $('.snip-edit', host).onclick = () => {
        const box = $('.snip > .code', el), eh = document.createElement('div');
        eh.className = 'ed-host tink'; box.replaceWith(eh);
        host.innerHTML = '<div class="snip-out"><span>' + (isSql(lang) ? 'Result' : lang === 'rs' ? 'Console' : isTerm(lang) ? 'Terminal' : lang === 'pc' ? 'Build check' : lang === 'cw' ? 'Output' : lang === 'cf' ? 'Response' : 'Console') + '</span><pre></pre><div class="snip-acts"><button type="button" class="key sm k2 snip-back">Put it back</button></div></div>';
        $('pre', host).textContent = shown; withBoard(board, shown);
        if (drawn) $('pre', host).insertAdjacentHTML('afterend', drawHtml(drawn));
        const ed = Editor(eh, { value: s.code, lang: lang, file: lang === 'rs' ? 'console' : isTerm(lang) ? 'terminal' : lang === 'pc' ? 'parts list' : 'example.' + K.LANG[lang].ext, min: Math.min(10, s.code.split('\n').length + 1), max: 10, onRun: async () => {
          ed.busy(true);
          const code = ed.value, r = await runCode(lang, code, Object.assign({ inputs: s.ins || [] }, s.setup ? { setup: s.setup } : {}, lang === 'cf' ? cfOf(s, s.req) : {}));
          ed.busy(false);
          const pre = $('pre', host); if (!pre) return;
          const got = K.norm(r.screen);
          if (lang === 'mpy') withBoard(boardOf(r), got || r.err);
          if (r.err) { const f = K.friendly(lang, r.err, code); pre.textContent = (got ? got + '\n' : '') + f.name + (f.line ? ' on line ' + f.line : '') + (f.detail ? ': ' + f.detail : '') + '\n' + String(f.tip).replace(/`/g, ''); }
          else pre.textContent = got || 'Nothing was printed.';
          if (lang === 'cw') { const old = $('.cw-fig', host); if (old) old.remove(); if (r.draw && !r.err) pre.insertAdjacentHTML('afterend', drawHtml(r.draw)); }
          pre.classList.toggle('bad', !!r.err); peek(host);
        } });
        $('.snip-back', host).onclick = () => { eh.outerHTML = '<div class="code lines" tabindex="0" role="group" aria-label="Example code">' + codeLines(s.code, lang) + '</div>'; showOut(); };
        toast('Change anything, then press Run');
      };
      const sb = $('.snip-step', host);
      if (sb) sb.onclick = async () => {
        sb.disabled = true;
        const tr = await runCode(lang, s.code, Object.assign({ trace: true, inputs: s.ins || [] }, lang === 'cw' && s.setup ? { setup: s.setup } : {}));
        if (tr.steps.length < 2) { sb.disabled = false; toast('This one can’t be stepped through'); return; }
        Stepper(host, tr, { lang: lang, code: s.code, onLine: markLine, onDone: showOut });
        peek(host);
      };
    };
    const b = footBtn(ICON.play + ' Run the example', async () => {
      b.disabled = true;
      if (lang === 'html') {
        host.innerHTML = '<div class="snip-out pvw"><span>Preview</span><div class="pv-frame"></div></div>';
        renderPage($('.pv-frame', host), s.code); peek(host); footBtn('Continue', pass);
        return;
      }
      if (lang === 'xl') {
        const x = xlExample($('.xl-host', host), s, true), bad = x.order.find(k => x.ev.kinds[k] === 'e');
        if (bad) $('.xl-note', host).innerHTML = '<div class="con-tip">' + esc(bad + ' shows ' + x.ev.vals[bad] + '. ' + (K.xl.TIPS[x.ev.vals[bad]] || '')) + '</div>';
        peek(host); footBtn('Continue', pass);
        return;
      }
      if (isRx(lang)) {
        host.innerHTML = '<div class="snip-out pvw"><span>Preview</span><div class="pv-frame"></div><pre class="pv-log" hidden></pre></div>';
        const logEl = $('.pv-log', host);
        const m = await (lang === 'next' ? mountNext : mountJsx)($('.pv-frame', host), s.code, { css: s.css, net: s.net, env: s.env, cookies: s.cookies, headers: s.headers, path: s.path, show: s.show, onLog: t => { logEl.hidden = false; logEl.textContent += t + '\n'; } });
        if (!L) return;
        if (m.err) { $('.pv-frame', host).hidden = lang !== 'next' || !m.page; logEl.hidden = false; logEl.textContent = friendlyNext(m.err, s.code, m.line).tip.replace(/`/g, ''); }
        peek(host); footBtn('Continue', pass);
        return;
      }
      $('.snip-out pre', el).textContent = 'Running…';
      const r = await runCode(lang, s.code, Object.assign({ inputs: s.ins || [] }, s.setup ? { setup: s.setup } : {}, lang === 'cf' ? cfOf(s, s.req) : {}));
      shown = isTerm(lang) || lang === 'pc' || lang === 'cf' || lang === 'tsql' || lang === 'cw' ? K.norm(r.screen) : (r.err || !r.screen) ? s.out : K.norm(r.screen);
      if (lang === 'tsql' && r.err && r.err !== 'ENGINE') shown = (shown ? shown.replace(/\s+$/, '') + '\n\n' : '') + 'Error: ' + K.friendly(lang, r.err).detail;      // an example that is stopped on purpose shows what SQL Server said
      if (lang === 'cf' && r.err && r.err !== 'ENGINE' && /^[A-Za-z]*Error:/.test(String(r.err))) { const fe = K.friendly(lang, r.err, s.code); shown = (shown ? shown.replace(/\s+$/, '') + '\n' : '') + 'The Worker threw an error:\n' + fe.name + ': ' + fe.detail; }      // and a Worker that falls over shows what it threw
      // a TypeScript example that stops on purpose shows what the compiler said, as tsc would print it, or what stopped it running
      if (lang === 'ts' && r.err && r.err !== 'ENGINE') { const fe = K.friendly(lang, r.err, s.code), sc = K.norm(r.screen); typeErr = /^error TS/.test(r.err); shown = /^error TS/.test(r.err) ? sc : (sc ? sc + '\n' : '') + fe.name + ': ' + fe.detail + (fe.line ? ' on line ' + fe.line : ''); }
      // a Lua example that stops on purpose shows what the lua command would print
      if (lang === 'lua' && r.err && r.err !== 'ENGINE') { const sc = K.norm(r.screen); shown = (sc ? sc + '\n' : '') + 'lua: ' + r.err; }
      // a circuit or program that stops on purpose shows why, and a circuit that runs is drawn
      if (lang === 'cw') { drawn = r.err ? null : r.draw || null; cwStop = !!r.err && r.err !== 'ENGINE'; cwAsm = cwStop && /^Program\b/.test(r.err); if (r.err) { const fe = K.friendly(lang, r.err, s.code), sc = K.norm(r.screen); shown = (sc ? sc + '\n\n' : '') + fe.name + (fe.line ? ' on line ' + fe.line : '') + ': ' + fe.detail; } }
      // the practice Pico: the board plays back what happened, and an error reads as Thonny's Shell would show it
      if (lang === 'mpy') { const sc = K.norm(r.screen); board = boardOf(r); shown = r.err && r.err !== 'ENGINE' ? (sc ? sc + '\n' : '') + 'Traceback (most recent call last):\n  File "<stdin>", line ' + (r.line || 1) + ', in <module>\n' + String(r.err).replace(/ on line \d+$/, '') : r.err ? s.out || '' : sc; }
      showOut(); peek(host);
      footBtn('Continue', pass);
    });
  }

  /* ── Open-ended projects: a brief and a checklist, with no single right answer ──
     Each item of step.checks has `text` (shown) and one or more tests, all of which must hold:
       re / not   the code matches (or doesn't match) a pattern, comments aside
       out        what the program shows matches a pattern          lines   it shows at least this many lines
       probe+want code added at the end, whose own output must equal a string or match a pattern
                  (in a terminal course the probe is a command; in SQL it is a query)
       dom        page rules, as in web lessons                     rules   a PC parts brief (see sim-pc.js)
       flow       React and Next.js: a script of presses, typing and page rules, as in their lessons
       reqs+expect  Cloudflare: requests to send, and for each one { status, body, header: [name, pattern] } (or null to skip it)
     Nothing is marked wrong along the way: the list just fills in. */
  const PROBE = '@@PROBE@@';
  async function openProbe(lang, s, code, probe) {
    if (lang === 'cw') { const got = K.cw.probe(code, s.setup, probe); return got === null ? null : K.norm(got).trim(); }
    if (lang === 'rs' || lang === 'win') { const sim = K[lang].run(code, { setup: s.setup }).sim; return K.norm(probe.split('\n').map(l => sim.probe(l)).join('\n')).trim(); }
    if (isSh(lang) || lang === 'git') {
      const sim = (lang === 'git' ? K.git.run(code, { setup: s.setup }) : K.sh.run(code, { world: lang, setup: s.setup })).sim;
      return K.norm(probe.split('\n').map(l => sim.exec(l)).join('\n')).trim();
    }
    const mark = lang === 'py' || lang === 'lua' ? 'print("' + PROBE + '")' : lang === 'js' || lang === 'ts' ? 'console.log("' + PROBE + '");' : "SELECT '" + PROBE + "' AS probe;";
    const gap = lang === 'tsql' ? '\nGO\n' : isSql(lang) ? '\n;\n' : '\n';      // in T-SQL a procedure's body runs to the end of its batch, so the probe gets a batch of its own
    const r = await runCode(lang, code.replace(/\s*$/, '') + gap + mark + (lang === 'tsql' ? gap : '\n') + probe, s.setup ? { setup: s.setup } : {});
    const out = String(r.screen || r.out || ''), at = out.lastIndexOf(PROBE);
    return r.err || at < 0 ? null : K.norm(out.slice(at + PROBE.length)).trim();
  }
  async function openTest(lang, s, code, r) {
    const src = K.stripComments(code, lang), screen = K.norm(String(r.screen || r.out || '')), res = [];
    let host = null, page = null;
    for (const c of s.checks) {
      let ok = true;
      try {
        if (c.re) ok = [].concat(c.re).every(x => x.test(src));
        if (ok && c.not) ok = ![].concat(c.not).some(x => x.test(src));
        if (ok && c.out) ok = c.out.test(screen);
        if (ok && c.lines) ok = !r.err && screen.split('\n').filter(x => x.trim()).length >= c.lines;
        if (ok && c.probe !== undefined) { const got = await openProbe(lang, s, code, c.probe); ok = got !== null && (typeof c.want === 'string' ? got === c.want : c.want.test(got)); }
        if (ok && c.dom) {
          if (!host) { host = document.createElement('div'); host.style.cssText = 'position:absolute;left:-9999px;top:0;width:320px;visibility:hidden'; document.body.appendChild(host); page = renderPage(host, code).page; }
          ok = !domFail(page, c.dom.map(d => Object.assign({ msg: 'no' }, d)));
        }
        if (ok && c.rules) ok = K.pc.check({ rules: c.rules }, code).ok;
        if (ok && c.board) ok = !r.err && !!c.board(K.el.view(r.board));         // the practice Pico: a test of what happened on the board
        if (ok && c.flow) ok = (await (lang === 'next' ? checkNext : checkJsx)({ flow: c.flow, net: s.net, stored: s.stored, env: s.env, cookies: s.cookies, headers: s.headers, css: s.css }, code)).ok;
        if (ok && c.reqs) {
          const w = await runCode('cf', code, cfOf(s, c.reqs)), ex = w.exchanges || [];
          ok = (c.expect || []).every((e, i) => !e || (ex[i] && !ex[i].err && (e.status === undefined || ex[i].status === e.status) &&
            (e.body === undefined || (typeof e.body === 'string' ? ex[i].body === e.body : e.body.test(ex[i].body))) && (!e.header || e.header[1].test(ex[i].headers[e.header[0].toLowerCase()] || ''))));
        }
      } catch (e) { ok = false; }
      res.push(!!ok);
    }
    if (host) host.remove();
    return res;
  }
  function stepOpen(s, el, idx) {
    const lang = L.lang, n = s.checks.length;
    // The brief and the checklist fold away after the first check, so that the editor is on the first screen. One tap opens them again.
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2><details class="op-fold" open><summary><span>The brief and the checklist</span><b class="op-count">0 of ' + n + ' done</b></summary>' +
      '<div class="prose">' + rich(s.md || '') + '</div>' +
      '<ul class="oplist" aria-label="What it needs">' + s.checks.map(c => '<li><i></i><span>' + inline(c.text) + '<b class="sr"></b></span></li>').join('') + '</ul></details>' +
      '<p class="op-next" aria-live="polite"></p><div class="op-acts"></div><div class="ed-host"></div><div class="con-host"></div>';
    const items = $$('.oplist li', el), next = $('.op-next', el), acts = $('.op-acts', el), fold = $('.op-fold', el), count = $('.op-count', el);
    let folded = false, done = false, testN = 0;
    // in a terminal course the project is a terminal session (unless the script view is on), and the list fills in as the commands are entered
    const begin0 = isTerm(lang) ? termStart(s, '') : s.starter || '';
    const bench = Bench($('.ed-host', el), $('.con-host', el), { value: begin0, start: begin0, lang: lang, file: L.lesson.course.main, css: s.css || '', setup: s.setup || '', min: 6, max: 14,
      net: s.net || null, stored: s.stored || null, env: s.env || null, cookies: s.cookies || null, headers: s.headers || null, cf: lang === 'cf' ? cfOf(s, s.reqs) : null,
      onEnter: (code, sess) => { if (!sess.more) setTimeout(() => check(false), 0); } });
    let tries = 0;
    const way = () => openSheet('<h3>One way to do it</h3><div class="sh-t"><p>There’s no single right answer to a project. This is one version that meets the brief, to compare with yours.</p><pre class="code sm">' + hl(s.sol, lang) + '</pre></div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
    if (SAMPLE) {
      acts.insertAdjacentHTML('beforeend', '<button type="button" class="key sm k2" data-tutor data-review>Ask for a review</button>');
      $('[data-review]', acts).onclick = () => askTutor(lang, 'They are building an open-ended project, so there is no single right answer.\nBrief: ' + s.q + '\n' + (s.md || '') + '\nWhat it needs:\n' + s.checks.map(c => '- ' + c.text).join('\n') +
        '\nTheir work so far:\n```\n' + bench.ed.value + '\n```\nReview it as a friendly senior colleague would: say what works, then the one or two changes that would improve it most. Do not rewrite it for them.');
    }
    /* pressed: the Check button. Without it, this is the quiet look after each command in a terminal, which ticks the list and says no more. */
    async function check(pressed) {
      if (bench.busy || done) return;
      if (pressed && bench.term) bench.term.enter(true);
      const code = bench.term ? bench.term.code : bench.ed.value, mine = ++testN;
      if (!code.trim()) { if (pressed) toast(bench.term ? 'Type a command first' : 'Write something first'); return; }
      const r = await bench.run([]); if (!r || !L || done || mine !== testN) return;
      if (r.err && /^ENGINE/.test(String(r.err))) { if (pressed) toast('That couldn’t be checked just now. Try again in a moment.'); return; }
      const res = await openTest(lang, s, code, r);
      if (!L || !el.isConnected || done || mine !== testN) return;
      res.forEach((ok, i) => { items[i].classList.toggle('ok', ok); $('.sr', items[i]).textContent = ok ? ', done' : ', still to do'; });
      const got = res.filter(Boolean).length;
      count.textContent = got + ' of ' + n + ' done';
      if (pressed && !folded && got < n) { folded = true; fold.open = false; }
      if (got === n) {
        done = true; next.textContent = ''; L.carry = code; bump('code', 1);
        if (bench.term) bench.term.lock();
        good(s, idx, s.sol ? [{ label: 'One way', cls: 'k2', fn: way }] : null);
        return;
      }
      if (!pressed) return;
      tries++;
      const miss = s.checks[res.indexOf(false)];
      next.innerHTML = '<b>' + got + ' of ' + n + ' done.</b> Next: ' + inline(miss.tip || miss.text);
      if (tries >= 3 && s.sol && !$('[data-way]', acts)) { acts.insertAdjacentHTML('beforeend', '<button type="button" class="key sm k2" data-way>Stuck? See one way</button>'); $('[data-way]', acts).onclick = way; }
      if (next.scrollIntoView) next.scrollIntoView({ block: 'center' });
    }
    footBtn('Check my project', () => check(true));
  }
  /* Things to do on a real computer. The app can't see them, so the learner ticks each one off, and nothing is marked. */
  function stepDo(s, el) {
    el.innerHTML = '<h2 class="q">' + esc(s.h) + '</h2><div class="prose">' + rich(s.md || '') + '</div>' +
      (s.code ? '<pre class="code docode">' + hl(s.code, s.as || 'sh') + '</pre>' : '') +
      '<ul class="dolist">' + s.items.map((t, i) => '<li><button type="button" class="doit" role="checkbox" aria-checked="false" data-i="' + i + '"><i></i><span>' + inline(t) + '</span></button></li>').join('') + '</ul>' +
      '<p class="muted donote">Tick each one as you do it. If you’re away from your computer, carry on and come back to this lesson later.</p>';
    const boxes = $$('.doit', el);
    const sync = () => { const all = boxes.every(b => b.getAttribute('aria-checked') === 'true'), btn = footBtn(all ? 'Done' : 'I’ll do this later', pass); btn.classList.toggle('k2', !all); };
    boxes.forEach(b => { b.onclick = () => { b.setAttribute('aria-checked', b.getAttribute('aria-checked') === 'true' ? 'false' : 'true'); sync(); }; });
    sync();
  }
  function stepChoice(s, el, idx) {
    const lang = L.lang, order = shuffle(s.opts.map((_, i) => i));
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2>' + (s.fig ? figHtml(s.fig) : '') + (s.code ? codeBox(s.code, lang) : '') +
      '<div class="opts" role="radiogroup">' + order.map(i => '<button type="button" class="opt' + (s.mono ? ' mono' : '') + '" role="radio" aria-checked="false" data-i="' + i + '">' + (s.mono ? hl(s.opts[i], lang) : inline(s.opts[i])) + '</button>').join('') + '</div>';
    let sel = null;
    const opts = $$('.opt', el);
    const btn = footBtn('Check', () => {
      opts.forEach(x => { const i = +x.dataset.i; x.classList.remove('sel'); x.disabled = true; if (i === s.a) x.classList.add('right'); else if (i === sel) x.classList.add('wrong'); });
      if (sel === s.a) good(s, idx);
      else wrong(s, idx, '', () => askTutor(lang, 'Question: ' + s.q + (s.code ? '\nCode shown:\n```\n' + s.code + '\n```' : '') + '\nOptions: ' + s.opts.join(' | ') + '\nThey chose: ' + s.opts[sel] + '\nCorrect answer: ' + s.opts[s.a] + '\nExplain why the correct answer is right and what the mix-up probably was.'));
    }, true);
    opts.forEach(b => { b.onclick = () => { sel = +b.dataset.i; opts.forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-checked', x === b); }); btn.disabled = false; }; });
  }

  function stepBlank(s, el, idx) {
    const lang = L.lang, parts = s.code.split('___'), fill = s.gaps.map(() => null), opts = shuffle(s.opts.slice());
    let locked = false;
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2><pre class="code"></pre><div class="bank">' +
      opts.map((o, i) => '<button type="button" class="cap" data-o="' + i + '">' + esc(o) + '</button>').join('') + '</div>';
    const code = $('.code', el), caps = $$('.cap', el);
    const filled = () => parts.map((p, i) => p + (i < s.gaps.length ? s.gaps[i] : '')).join('');
    const btn = footBtn('Check', () => {
      locked = true;
      const ok = fill.every((o, i) => opts[o] === s.gaps[i]);
      draw(ok);
      caps.forEach(c => { c.disabled = true; });
      if (ok) good(s, idx);
      else wrong(s, idx, '<pre class="code sm">' + hl(filled(), lang) + '</pre>', () => askTutor(lang, 'Fill-the-gap question: ' + s.q + '\nCode with a gap:\n```\n' + s.code + '\n```\nThey put: ' + fill.map(o => opts[o]).join(', ') + '\nCorrect: ' + s.gaps.join(', ') + '\nExplain why.'));
    }, true);
    function draw(result) {
      code.innerHTML = parts.map((p, i) => hl(p, lang) + (i < s.gaps.length ? '<button type="button" class="gap' + (fill[i] !== null ? ' filled' : '') +
        (result === undefined ? '' : opts[fill[i]] === s.gaps[i] ? ' right' : ' wrong') + '" data-g="' + i + '" aria-label="Gap' + (fill[i] !== null ? ', filled with ' + esc(opts[fill[i]]) : ', empty') + '">' + (fill[i] !== null ? esc(opts[fill[i]]) : '&nbsp;') + '</button>' : '')).join('');
      caps.forEach(c => { const u = fill.indexOf(+c.dataset.o) >= 0; c.classList.toggle('used', u); c.disabled = u; });
      btn.disabled = fill.indexOf(null) >= 0;
    }
    el.onclick = e => {
      if (locked) return;
      const g = e.target.closest('.gap'), c = e.target.closest('.cap');
      if (g) { fill[+g.dataset.g] = null; draw(); }
      else if (c && !c.disabled) { const i = fill.indexOf(null); if (i >= 0) { fill[i] = +c.dataset.o; draw(); } }
    };
    draw();
  }

  function stepOrder(s, el, idx) {
    const lang = L.lang, want = s.lines.join('\n');
    let items = s.lines.concat(s.extra || []).map((t, i) => ({ t: t, i: i }));
    for (let k = 0; k < 6; k++) { shuffle(items); if (items.length < 2 || items.slice(0, s.lines.length).map(x => x.t).join('\n') !== want) break; }
    const picked = [];
    let locked = false;
    const cls = 'cap' + (s.inline ? '' : ' line');
    el.innerHTML = '<h2 class="q">' + inline(s.q) + '</h2>' + (s.out ? goalBox('It should print', s.out) : '') +
      '<div class="build' + (s.inline ? ' inline' : '') + '" aria-label="Your code"></div><div class="bank' + (s.inline ? '' : ' col') + '"></div>';
    const build = $('.build', el), bank = $('.bank', el);
    const btn = footBtn('Check', () => {
      locked = true;
      const ok = picked.map(p => p.t).join('\n') === want;
      build.classList.add(ok ? 'right' : 'wrong'); $$('.cap', el).forEach(c => { c.disabled = true; });
      if (ok) good(s, idx);
      else wrong(s, idx, '<pre class="code sm">' + hl(s.inline ? s.lines.join('') : want, lang) + '</pre>', () => askTutor(lang, 'Put-the-code-in-order question: ' + s.q + (s.out ? '\nIt should print:\n' + s.out : '') + '\nThey built:\n```\n' + picked.map(p => p.t).join(s.inline ? '' : '\n') + '\n```\nCorrect:\n```\n' + (s.inline ? s.lines.join('') : want) + '\n```\nExplain why the order matters here.'));
    }, true);
    function draw() {
      build.innerHTML = picked.length ? picked.map((p, k) => '<button type="button" class="' + cls + '" data-b="' + k + '">' + hl(p.t, lang) + '</button>').join('')
        : '<span class="ph">' + (s.inline ? 'Tap the pieces below, in order' : 'Tap the lines below, in order') + '</span>';
      bank.innerHTML = items.map(it => { const u = picked.indexOf(it) >= 0; return '<button type="button" class="' + cls + (u ? ' used' : '') + '" data-k="' + it.i + '"' + (u ? ' disabled' : '') + '>' + hl(it.t, lang) + '</button>'; }).join('');
      btn.disabled = picked.length < s.lines.length;
    }
    el.onclick = e => {
      if (locked) return;
      const c = e.target.closest('.cap'); if (!c || c.disabled) return;
      if (c.dataset.b !== undefined) picked.splice(+c.dataset.b, 1);
      else picked.push(items.find(it => it.i === +c.dataset.k));
      draw();
    };
    draw();
  }

  /* ── Terminal tasks: a session of commands, or a script to edit? ──
     In the six terminal courses a task is played in a terminal (Term): type a command, press Enter, see what it did. Some tasks are
     truly a script to edit, and keep the editor (s.asScript):
       a `fix`, which is a broken script to mend, and a tidy-up with a line limit, which is a script to shorten;
       a task whose model answer changes what the task starts with, instead of only adding to it: a template to fill in, a script that
         grows inside a here-document, a rewrite. In a terminal, what has been entered can't be edited;
       an earlier stage of the same build, if a later stage will change a line that it wrote: then there is one clean script to edit,
         and not a session with every slip still in it.
     Everything else is commands to enter, one after another. A starter whose last line is begun and not finished (no line break after
     it, and the model answer carries it on) is left on the terminal's line, ready to be finished. */
  const solLines = t => { t = String(t || '').replace(/\s+$/, ''); return t ? t.split('\n') : []; };
  /* Where a task's model answer first departs from what the task starts with: -1 if it only adds to it. */
  function departs(s) {
    const a = solLines(s.starter), b = solLines(s.sol);
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) continue;
      return i === a.length - 1 && !/\n\s*$/.test(s.starter) && b[i] !== undefined && b[i].indexOf(a[i]) === 0 ? -1 : i;
    }
    return -1;
  }
  const ownScript = s => s.t !== 'code' || !s.sol || !!s.maxLines || departs(s) >= 0;
  COURSES.forEach(c => {
    if (!isTerm(c.lang)) return;
    c.lessons.forEach(l => {
      let chain = [];
      const settle = () => {
        chain.forEach((y, k) => {
          if (!ownScript(y)) return;
          y.asScript = true;
          const d = y.t === 'code' && y.sol && !y.maxLines ? departs(y) : 0;
          chain.slice(0, k).forEach(x => { if (solLines(x.sol).length > d) x.asScript = true; });
        });
        chain = [];
      };
      l.steps.forEach(s => { if (s.t !== 'code' && s.t !== 'fix') return; if (!s.carry) settle(); chain.push(s); });
      settle();
    });
  });
  /* What a terminal task starts with, as text: every line that is already entered ends with a line break, and a line begun and not
     finished comes last, without one. */
  function termStart(s, carried) {
    if (carried) return /\n$/.test(carried) ? carried : carried.replace(/\s*$/, '\n');
    const t = String(s.starter || ''), a = solLines(t), b = solLines(s.sol);
    if (!a.length) return '';
    return a.length && a[a.length - 1] !== b[a.length - 1] && !/\n\s*$/.test(t) ? a.slice(0, -1).map(l => l + '\n').join('') + a[a.length - 1] : a.join('\n') + '\n';
  }

  /* An editor wired to a console that can swap to the step-through viewer. In a terminal course it is a terminal instead, unless the task
     is a script to edit (o.script) or the learner has asked for the script view (S.script, the switch at the head of both): the same text
     is in whichever is showing, and callers read it the same way (bench.ed.value, bench.run, bench.con). */
  function Bench(edHost, conHost, o) {
    const canTerm = isTerm(o.lang) && !o.script;
    let impl = null;
    const make = value => { impl = canTerm && !S.script ? termBench(edHost, conHost, Object.assign({}, o, { value: value }), swap) : editBench(edHost, conHost, Object.assign({}, o, { value: value }), canTerm ? swap : null); };
    function swap() {
      if (impl.busy) return;
      const text = impl.ed.value;
      S.script = !S.script; save(true); make(text); fit();
      toast(S.script ? 'Script view: write the commands, then press Run' : 'Terminal: one command at a time');
      if (o.onSwap) o.onSwap();
    }
    make(o.value);
    return { get ed() { return impl.ed; }, get con() { return impl.con; }, get busy() { return impl.busy; }, get term() { return impl.term || null; }, run: mode => impl.run(mode) };
  }
  /* The terminal's side of a bench. Nothing is run by a Run button: each Enter has already run its command. `run` hands back what the
     whole session comes to, for the checker, as the editor's Run did. */
  function termBench(edHost, conHost, o, swap) {
    conHost.innerHTML = '';
    const changed = () => { if (o.onChange) o.onChange(t.value); };
    const t = Term(edHost, { lang: o.lang, setup: o.setup, start: o.start === undefined ? '' : o.start, value: o.value, from: o.from, typeOnly: !!o.typeOnly, swap: swap, fresh: o.fresh, long: !!o.long,
      onType: changed, onReset: changed,
      onEnter: (code, sess) => { changed(); if (o.afterRun) o.afterRun(code, { err: sess.err, screen: sess.screen, out: sess.screen }, t.con); if (o.onEnter) o.onEnter(code, sess); } });
    return { term: t, con: t.con, busy: false,
      ed: { get value() { return t.value; }, set: v => t.set(v), busy() { }, mark() { } },
      run() { return runCode(o.lang, t.code, { setup: o.setup }); } };
  }
  function editBench(edHost, conHost, o, swap) {
    let con = makeOut(conHost, o.idle, o.lang, o.xl), busy = false, stepping = false;
    con.css = o.css || ''; con.setup = o.setup || ''; con.net = o.net || null; con.cf = o.cf || null; con.stored = o.stored || null; con.env = o.env || null; con.cookies = o.cookies || null; con.headers = o.headers || null; con.show = o.show || null;
    const closeStep = () => { if (!stepping) return; stepping = false; ed.mark(0); con = makeOut(conHost, o.idle, o.lang, o.xl); };
    const ed = Editor(edHost, {
      value: o.value, file: o.file, lang: o.lang, min: o.min || 4, max: o.max || 12, typeOnly: !!o.typeOnly, swap: swap,
      onRun: () => api.run('live'),
      onStep: o.lang !== 'py' && o.lang !== 'js' && o.lang !== 'ts' && o.lang !== 'lua' && o.lang !== 'cw' ? null : async () => {
        if (busy) return;
        const code = ed.value;
        if (!code.trim()) { toast(o.lang === 'pc' ? 'Write a parts list first' : isTerm(o.lang) ? 'Type a command first' : 'Write some code first'); return; }
        closeStep(); busy = true; ed.busy(true);
        const tr = await runInto(con, o.lang, code, o.ins || 'live', true);
        busy = false; ed.busy(false);
        if (tr.steps.length < 2) { if (o.lang === 'cw' && !tr.err) toast('Only a program for the CPU can be stepped through'); return; }
        stepping = true;
        Stepper(conHost, tr, { lang: o.lang, code: code, onLine: n => ed.mark(n), onDone: closeStep });
        peek(conHost);
      },
      onChange: v => { closeStep(); if (o.onChange) o.onChange(v); }
    });
    const api = {
      ed: ed, get con() { return con; }, get busy() { return busy; },
      async run(mode) {
        if (busy) return null;
        closeStep(); busy = true; ed.busy(true);
        const code = ed.value, r = await runInto(con, o.lang, code, mode, false);
        busy = false; ed.busy(false);
        if (o.afterRun) o.afterRun(code, r, con);
        return r;
      }
    };
    return api;
  }

  function stepCode(s, el, idx) {
    const lang = L.lang, xl = lang === 'xl', goal = s.hideGoal ? null : xl ? xlGoal(s) : (s.goal || s.expect);
    const live = isTerm(lang) && !!s.sol && !s.asScript;      // commands to enter in a terminal; if not, a script in the editor
    const startCode = live ? termStart(s, s.carry && L.carry ? L.carry : '') : s.carry && L.carry ? L.carry.replace(/\s*$/, '\n') : (s.starter || '');
    const rx = isRx(lang), web = lang === 'html' || rx;
    el.classList.add('two');
    el.innerHTML = '<div class="pane-l"><h2 class="q">' + inline(s.q) + '</h2>' + (s.md ? '<details class="op-fold" open><summary><span>What it has to do</span></summary><div class="prose">' + rich(s.md) + '</div></details>' : '') + (web ? (s.sol && !s.hideGoal ? '<div class="goal-box"><span>' + esc(s.goalNote || (rx ? 'It should work like this. Try it.' : 'It should look like this')) + '</span><div class="pv-frame"></div></div>' : '')
      : goal ? goalBox(s.goalNote || (isSql(lang) || xl ? 'It should show' : 'It should print'), goal) : '') + '</div><div class="pane-r"><div class="ed-host"></div><div class="con-host"></div></div>';
    if ((isSh(lang) || lang === 'git' || lang === 'rs' || lang === 'cw' || lang === 'win') && !s.hideGoal && !s.goal && s.sol) { const want = lang === 'git' ? K.git.goal(s) : lang === 'rs' || lang === 'win' ? K[lang].goal(s) : lang === 'cw' ? K.cw.goal(s) : K.sh.goal(s, lang); if (want) $('.pane-l', el).insertAdjacentHTML('beforeend', goalBox(s.goalNote || 'It should show', want)); }
    // the practice Pico: the goal is what the model answer does on the board, as a timeline, and what it prints
    if (lang === 'mpy' && !s.hideGoal && !s.goal && s.expect === undefined && s.sol) runCode(lang, s.sol, { setup: s.setup }).then(r => {
      const pl = $('.pane-l', el); if (!L || !pl || !pl.isConnected || r.err) return;
      const g = K.el.goal(r); if (g) pl.insertAdjacentHTML('beforeend', '<div class="goal-box brd-goal"><span>' + esc(s.goalNote || (r.board && (r.board.log.length || r.board.fs || r.board.visits || r.board.mqtt) ? 'It should do this' : 'It should print')) + '</span>' + g + '</div>');
    });
    if (lang === 'tsql' && !s.hideGoal && s.sol) runCode(lang, s.sol + (s.verify ? '\n;\n' + s.verify : '')).then(r => {
      const eh = $('.ed-host', el); if (!L || !eh || !eh.isConnected || r.err) return;
      const shown = s.verify || s.last ? ((r.parts || []).slice(-1)[0] || {}) : null, text = K.norm(shown ? (shown.table || shown.text || '') : r.out);
      if (text) $('.pane-l', el).insertAdjacentHTML('beforeend', goalBox(s.goalNote || 'It should show', text));
    });
    if (web && $('.goal-box .pv-frame', el)) { if (rx) (lang === 'next' ? mountNext : mountJsx)($('.goal-box .pv-frame', el), s.sol, { css: s.css, net: s.net, env: s.env, cookies: s.cookies, headers: s.headers, path: s.goalPath }); else renderPage($('.goal-box .pv-frame', el), s.sol); }
    if (SAMPLE && s.sol) {
      $('.pane-l', el).insertAdjacentHTML('beforeend', '<button type="button" class="key sm k2 plan" data-tutor>Plan it first</button>');
      $('.plan', el).onclick = () => askTutor(lang, 'Task: ' + s.q + (s.expect && !web ? '\nIt should produce:\n' + s.expect : '') + (s.starter ? '\nThey start with:\n```\n' + s.starter + '\n```' : ''), { plan: true, sol: s.sol });
    }
    const limited = (p, code) => Promise.resolve(p).then(res => res && res.ok ? K.overLimit(lang, s, code) || res : res);       // a tidy-up has to get shorter, as well as still work
    const judge = (code, r) => xl ? Promise.resolve(K.xl.check(s, code)) : rx ? limited((lang === 'next' ? checkNext : checkJsx)(s, code), code) : web ? limited(checkHtml(s, code), code) : K.checkCode(lang, s, code, s.verify ? null : r, (c, o) => runCode(lang, c, s.setup && isSql(lang) ? Object.assign({ setup: s.setup }, o) : o));
    let fails = 0, shown = false, hinted = false;
    // a terminal task has help with its commands at any time: what each one does, then the commands themselves, to read and type in
    const term = isTerm(lang) && !!s.sol, showCmds = () => termHelp(s, lang, true, () => { shown = true; });
    if (term) {
      $('.pane-l', el).insertAdjacentHTML('beforeend', '<button type="button" class="key sm k2 thelp" data-thelp>Help with the commands</button>');
      $('.thelp', el).onclick = () => termHelp(s, lang, false, () => { shown = true; });
    }
    const reset = () => footBtn('Check', check);
    let done = false, quietN = 0;
    /* In a terminal the task is judged quietly after each command, with the same checker as the Check button. The moment it passes, the
       task completes as if Check had been pressed. A command that doesn't get there is not a miss: only a pressed Check can be. */
    const quiet = (code, sess) => {
      const mine = ++quietN, box = bench.term && bench.term.box;
      if (box) box.classList.toggle('judging', !sess.more && !!code.trim());      // (the test scripts wait for this to go before they type the next command)
      if (sess.more || !code.trim()) return;
      setTimeout(async () => {                             // once what the command printed is on the screen
        let res = null;
        if (mine === quietN && !done && L && el.isConnected) res = await judge(code, null);
        if (mine === quietN && box) box.classList.remove('judging');
        if (mine === quietN && !done && L && el.isConnected && res && res.ok) won(code);
      }, 0);
    };
    const bench = Bench($('.ed-host', el), $('.con-host', el), {
      script: !live, start: startCode, from: s.carry && L.carry ? 'the stage before' : '', onEnter: quiet,
      value: startCode, lang: lang, typeOnly: isTerm(lang), file: xl ? (s.asName ? 'Name Manager: ' + s.asName : 'fx  ' + (s.fill ? s.fill[0] : s.cell)) : L.lesson.course.main, ins: s.ins || null, css: s.css || '',
      xl: xl ? { sheet: s.sheet, cell: s.cell, fill: s.fill, names: s.names, asName: s.asName, use: s.use } : null, min: xl ? 1 : 0, max: xl ? 3 : 0, setup: s.setup || '', net: s.net || null, stored: s.stored || null, env: s.env || null, cookies: s.cookies || null, headers: s.headers || null, show: s.show || null, cf: lang === 'cf' ? cfOf(s, s.reqs) : null,
      idle: s.ins ? 'Press Run to try it and type your own answers.' : null,
      onChange: () => { if (foot.classList.contains('bad')) reset(); lim(); }
    });
    // tidy-up tasks have a line limit: a counter beside the editor shows how far there is to go
    if (s.maxLines) $('.ed-host', el).insertAdjacentHTML('beforebegin', '<p class="lim" aria-live="polite"></p>');
    function lim() {
      const box = $('.lim', el); if (!box || !bench.ed) return;
      const n = K.stripComments(bench.ed.value, lang).split('\n').filter(l => l.trim()).length, okN = n <= s.maxLines;
      box.className = 'lim' + (okN ? ' ok' : '');
      box.innerHTML = '<b>' + plural(n, 'line') + '</b>' + (okN ? ', inside the limit of ' + s.maxLines : '. The aim is ' + s.maxLines + ' or fewer') + '<small>Blank lines and comments aren’t counted</small>';
    }
    lim();
    const describe = (res, code) => 'Task: ' + s.q + (s.expect ? '\nExpected output:\n' + s.expect : '') + '\nTheir code:\n```\n' + code + '\n```\n' +
      (res.kind === 'err' ? 'It crashed with: ' + res.res.err : res.kind === 'out' ? 'It printed:\n' + res.got : res.kind === 'empty' ? 'It printed nothing.' :
        res.kind === 'must' || res.kind === 'dom' ? 'The app wanted: ' + res.msg :
          (res.kind === 'vary' ? 'With ' + res.name + ' = ' + res.val : 'When the user typed ' + (res.ins || []).join(' then ')) + ' it ' + (res.got === null ? 'crashed' : 'printed "' + res.got + '"') + ' but should print "' + res.want + '".');
    function won(code) {
      done = true; quietN++;
      L.carry = code; bump('code', 1);
      if (bench.term) { bench.term.box.classList.remove('judging'); bench.term.lock(); }
      const same = code.replace(/\s+/g, '') === (s.sol || '').replace(/\s+/g, '');
      good(s, idx, s.sol && !same ? [{ label: 'Another way', cls: 'k2', fn: () => openSheet('<h3>Another way to write it</h3><div class="sh-t"><p>Yours works. Here’s a second version to compare it with.</p><pre class="code sm">' + hl(s.sol, lang) + '</pre></div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>') }] : null);
    }
    async function check() {
      if (bench.busy || done) return;
      if (bench.term) { quietN++; bench.term.box.classList.remove('judging'); bench.term.enter(true); }      // a command typed and not yet entered is entered first, and this press does the judging
      const code = bench.term ? bench.term.code : bench.ed.value;
      if (!code.trim()) { toast(lang === 'pc' ? 'Write a parts list first' : isTerm(lang) ? 'Type a command first' : 'Write some code first'); return; }
      const r = await bench.run(s.ins || []); if (!r || !L || done) return;
      const res = await judge(code, r);
      if (!L || done) return;
      if (res.ok) { won(code); return; }
      if (res.kind === 'err' && /^ENGINE/.test(String(res.res.err))) {
        // nothing ran, so this isn't a wrong answer: no penalty, and the next press tries the download again
        footFb(false, 'That couldn’t be checked', '<p>' + inline(res.res.err === 'ENGINE' ? 'The part of the app that runs code didn’t download, which usually means a patchy connection. Your answer hasn’t been marked wrong.' : 'Code isn’t being allowed to run where this page is open. Your answer hasn’t been marked wrong.') + '</p>', [{ label: 'Try again', cls: 'bad wide', fn: reset }]);
        return;
      }
      fails++; SND.bad(); score(s, idx, false); L.combo = 0; showCombo();
      if (fails === 1 && $('.op-fold', el)) $('.op-fold', el).open = false;      // a long brief steps aside once it has been read
      const con = bench.con, say = v => v === null ? 'crashes' : v === '' ? 'prints nothing' : 'prints ' + v.replace(/\n/g, ', ');
      let title = 'Not quite', msg = '';
      if (res.kind === 'dom') { title = 'Not there yet'; msg = res.msg; }
      else if (res.kind === 'err') { title = 'It hit an error'; msg = isSql(lang) ? 'The message underneath says what went wrong. Fix it and check again.' : 'The console shows which line and what it means. Fix it and check again.'; }
      else if (res.kind === 'empty') { title = 'Nothing was printed'; msg = 'Your code ran, but it needs to print something.'; }
      else if (res.kind === 'out') {
        if (res.want !== null) { con.diff(res.want, res.got); con.reveal(); }
        msg = res.want === null ? 'That isn’t quite the output this task is after. Read the task again.'
          : res.near ? 'So close. The words are right, but check the capitals, spaces and punctuation. Output has to match exactly.' : isSql(lang) ? (s.verify ? 'The table isn’t right yet. Compare what it should hold with what yours holds, underneath.' : 'Your result doesn’t match the goal yet. Compare the two underneath.') : bench.term ? 'Your output doesn’t match the goal yet. Compare the two, under what you typed.' : 'Your output doesn’t match the goal yet. Compare the two in the console.';
      }
      else if (res.kind === 'must') { title = 'Right output, different route'; msg = res.msg; }
      else if (res.kind === 'vary') { title = 'Nearly'; msg = 'It works for the value in your code. But with `' + res.name + ' = ' + res.val + '` it ' + say(res.got) + ', and it should ' + (res.want === '' ? 'print nothing' : 'print ' + res.want.replace(/\n/g, ', ')) + '.'; }
      else { title = 'Nearly'; msg = 'It works for that answer. But when the user types ' + res.ins.join(' then ') + ', it ' + say(res.got) + ', and it should print ' + res.want.replace(/\n/g, ', ') + '.'; }
      /* Help comes in three steps. The first miss says what is wrong, and no more (a task can add a nudge of its own). The hint, which says
         how to go about it, is one tap away, and is given unasked from the second miss. The answer comes last: as pieces to arrange and then
         in full, or, for the long tasks, in full after four misses. */
      const acts = tutorBtn(() => askTutor(lang, describe(res, code), { sol: s.sol }));
      const hintHtml = s.hint ? '<p class="hint"><b>Hint:</b> ' + inline(s.hint) + '</p>' : '';
      const giveHint = !!s.hint && (hinted || fails >= 2);
      if (giveHint) hinted = true;
      if (s.hint && !giveHint) acts.push({ label: 'Show a hint', cls: 'k2', fn: e => { hinted = true; const t = $('.fb-t', foot); if (t && !$('.hint.h2', t)) t.insertAdjacentHTML('beforeend', hintHtml.replace('class="hint"', 'class="hint h2"')); const b = e && e.currentTarget; if (b) b.remove(); reach(); } });
      // a terminal task never fills in or arranges its answer: the commands are shown to be typed in (pasting is off in its terminal)
      const answer = term ? { label: 'Show the commands', cls: 'k2', fn: showCmds } : { label: 'Show answer', cls: 'k2', fn: () => { shown = true; bench.ed.set(s.sol); reset(); toast('Answer filled in. Read it through, then check it.'); } };
      if (s.long) { if (fails >= 4 && (term || !shown) && s.sol) acts.push(answer); }
      else if (fails === 2 && s.sol && !term && s.sol.split('\n').filter(x => x.trim()).length > 1) acts.push({ label: 'Give me the pieces', cls: 'k2', fn: pieces });
      else if (fails >= 2 && (term || !shown) && s.sol) acts.push(answer);
      acts.push({ label: 'Try again', cls: 'bad wide', fn: reset });
      const card = s.back && !s.long ? s.back.l.steps[s.back.i] : null, first = fails === 1 && !giveHint;
      const backHtml = !card ? '' : '<p class="hint bk">' + (first && !s.nudge ? '<b>A nudge:</b> this uses what you met in ‘' + esc(card.h) + '’. <button type="button" class="bk-btn" data-back>Read it again</button>' : '<button type="button" class="bk-btn" data-back>Read ‘' + esc(card.h) + '’ again</button>') + '</p>';
      // in a terminal, what has been entered can't be taken back, so a session that has gone astray needs to know about Start again
      const againHtml = bench.term && fails >= 2 ? '<p class="hint ta">In a tangle? <b>Start again</b>, at the top of the terminal, puts the machine back as the task found it.</p>' : '';
      footFb(false, title, '<p>' + inline(msg) + '</p>' + (s.nudge && first ? '<p class="hint"><b>A nudge:</b> ' + inline(s.nudge) + '</p>' : '') + backHtml + (giveHint ? hintHtml : '') + againHtml, acts);
      const bb = $('[data-back]', foot); if (bb) bb.onclick = () => lookBack(s.back, lang);
    }
    /* Stuck twice? Swap writing for arranging: every line of a working answer, shuffled. */
    function pieces() {
      const items = shuffle(s.sol.split('\n').filter(x => x.trim()).map((t, i) => ({ t: t, i: i }))), picked = [], host = $('.ed-host', el);
      host.innerHTML = '<p class="tag">Every line you need is here. Tap them into order.</p><div class="build"></div><div class="bank col"></div>';
      const build = $('.build', host), bank = $('.bank', host);
      let btn = null;
      const setCheck = () => { btn = footBtn('Check', run); btn.disabled = picked.length < items.length; };
      const draw = () => {
        build.innerHTML = picked.length ? picked.map((p, k) => '<button type="button" class="cap line" data-b="' + k + '">' + hl(p.t, lang) + '</button>').join('') : '<span class="ph">Tap the lines below, in order</span>';
        bank.innerHTML = items.map(it => { const u = picked.indexOf(it) >= 0; return '<button type="button" class="cap line' + (u ? ' used' : '') + '" data-k="' + it.i + '"' + (u ? ' disabled' : '') + '>' + hl(it.t, lang) + '</button>'; }).join('');
        if (btn) btn.disabled = picked.length < items.length;
      };
      host.onclick = e => {
        const c = e.target.closest('.cap'); if (!c || c.disabled) return;
        if (c.dataset.b !== undefined) picked.splice(+c.dataset.b, 1); else picked.push(items.find(it => it.i === +c.dataset.k));
        if (foot.classList.contains('bad')) setCheck();
        draw();
      };
      async function run() {
        const code = picked.map(p => p.t).join('\n');
        const r = await runInto(bench.con, lang, code, s.ins || [], false); if (!L) return;
        const res = await judge(code, r); if (!L) return;
        if (res.ok) { L.carry = code; bump('code', 1); good(s, idx); }
        else { SND.bad(); footFb(false, 'Not in the right order yet', '<p>Look at what it printed, move the lines around and try again.</p>', [{ label: 'Try again', cls: 'bad wide', fn: setCheck }]); }
      }
      setCheck(); draw(); main.scrollTop = 0;
    }
    reset();
  }

  /* Bank some XP and work out everything that follows from it: quests, streak, freezes, levels, unlocks. */
  function award(xp, snap) {
    const beforeXp = todayXp(), lvl0 = levelOf(totalXp()), st0 = streak(), k = dkey();
    if (xp > 0) S.days[k] = (S.days[k] || 0) + xp;
    const quest = questSettle(snap), st = streak();
    let froze = false;
    if (LG.earnsFreeze(st0, st, S.frz, S.frzAt)) { S.frz++; S.frzAt = st; froze = true; }
    note = null;
    save(true); SND.done();
    const lvl = levelOf(totalXp()), unlocked = THEMES.find(t => t.lvl > lvl0 && t.lvl <= lvl);
    return { xp: xp, quest: quest, goalHit: LG.goalHit(beforeXp, todayXp(), S.goal), streak: st, streakUp: st > st0, froze: froze,
      level: lvl > lvl0 ? lvl : 0, theme: unlocked ? unlocked.name : '', sgHit: !!S.sg && st0 < S.sg && st >= S.sg };
  }
  function finish() {
    const missN = Object.keys(L.miss).length, acc = Math.round((L.total - missN) / L.total * 100), lesson = L.lesson, C = lesson.course;
    const wkWas = S.calm || weekly().done, fits0 = fitsOpen();
    let xp = 10, passed = true, levelUp = null;
    if (L.kind === 'lesson') {
      const prev = S.done[lesson.id], lv = lesson.unit.level, was = levelDone(lv);
      xp = prev ? 5 : 15;
      S.done[lesson.id] = { n: ((prev && prev.n) || 0) + 1, best: Math.max(acc, (prev && prev.best) || 0), d: (prev && prev.d) || dayNum() };
      if (lesson.build && typeof L.carry === 'string' && L.carry.trim()) S.proj[lesson.id] = L.carry.slice(0, 20000);   // keep what was built
      bump('lesson', 1); weekly(); S.wk.n++;
      if (!was && levelDone(lv)) levelUp = lv;
    } else if (L.kind === 'checkpoint') {
      passed = acc >= 75;
      const lv = lesson.unit.level === true ? lesson.unit : lesson.unit.level, was = levelDone(lv);
      xp = passed && !S.cp[lesson.unit.id] ? (lesson.unit.level === true ? 50 : 20) : 5;
      if (passed) {
        S.cp[lesson.unit.id] = Math.max(acc, S.cp[lesson.unit.id] || 0);
        lesson.unit.lessons.forEach(l => { if (!S.done[l.id]) S.done[l.id] = { n: 1, best: acc, d: dayNum() }; });
        if (!was && levelDone(lv)) levelUp = lv;
      }
    } else if (L.kind === 'rebuild') {
      xp = 20; S.rb[lesson.src.id] = dayNum();
      if (typeof L.carry === 'string' && L.carry.trim()) S.proj[lesson.src.id] = L.carry.slice(0, 20000);   // the Playground keeps the newer version
    } else if (L.kind === 'practice') bump('review', 1);
    else if (L.kind === 'puzzle') { xp = 15; S.pz[C.id + ':' + lesson.puzzle.id] = dkey(); bump('puzzle', 1); }
    const perfect = !missN, bonus = (perfect && passed ? 5 : 0) + Math.min(3, Math.floor(L.best / 3));
    const formNote = L.kind === 'lesson' || L.kind === 'practice' ? noteForm(acc) : '';
    if (perfect) bump('perfect', 1);
    const r = Object.assign(award(xp + bonus, L.qsnap), { acc: acc, perfect: perfect, combo: L.best, kind: L.kind, passed: passed, title: lesson.title, lang: L.lang,
      courseDone: L.kind === 'lesson' && !nextLesson(C), courseName: C.name, say: formNote || blinkSay(C, perfect ? 'win' : 'miss'),
      levelUp: levelUp ? { id: levelUp.id, n: levelUp.n, name: levelUp.name, next: C.levels[levelUp.n] ? C.levels[levelUp.n].name : '' } : null });
    const fitNew = fitsOpen().filter(id => fits0.indexOf(id) < 0)[0];
    r.weekWon = !wkWas && weekly().done; r.fit = fitNew ? FITS.find(f => f.id === fitNew).name : '';
    L = null; go('result', r);
  }

  /* ───────── result ───────── */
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
    const party = !fail && (r.perfect || r.sgHit || r.level || mile || r.quest.bonus || r.kind === 'puzzle' || lu || r.weekWon);
    const hues = ['var(--key)', 'var(--kw)', 'var(--str)', 'var(--num)', 'var(--ok)'];
    let bits = '';
    if (party) for (let i = 0; i < 18; i++) bits += '<i style="left:' + (4 + (i * 53) % 92) + '%;background:' + hues[i % 5] + ';animation-delay:' + ((i * 37) % 60) / 100 + 's"></i>';
    main.innerHTML = '<div class="res">' + (party ? '<div class="confetti" aria-hidden="true">' + bits + '</div>' : '') +
      '<div class="res-hero hero"><div class="res-top">' + blink(fail ? 'sad droop' : lu || r.weekWon ? 'happy spin' : r.perfect ? 'happy cheer' : 'happy') + '<h1 class="res-h">' + head + '</h1></div><p class="res-sub">' + sub + '</p></div>' +
      '<div class="con res-con"><div class="con-head"><span>Console</span></div><div class="con-body">' +
      '<div class="rl"><span class="t-c">' + (js ? '&gt;' : '&gt;&gt;&gt;') + '</span> <span class="t-b">' + fn + '</span>(<span class="t-s">"' + esc(r.title) + '"</span>)' + (js ? ';' : '') + '</div>' +
      (r.rows ? r.rows.map(x => row(x[0], esc(String(x[1])))).join('') : '') +
      row('xp', '+' + (r.xp + r.quest.bonus), 'xp') + (r.rows ? '' : row('accuracy', r.acc + '%') + (r.combo >= 3 ? row('combo', r.combo + ' in a row') : '')) +
      row('streak', plural(r.streak, 'day')) + row('today', todayXp() + ' / ' + S.goal + ' XP') +
      r.quest.done.map(t => row('quest', esc(t))).join('') + (r.quest.bonus ? row('bonus', 'all quests done') : '') +
      (r.froze ? row('freeze', '+1 for a 5-day run') : '') + (r.level ? row('level', r.level + ', ' + titleOf(r.level)) : '') + (r.theme ? row('unlocked', esc(r.theme) + ' key colour') : '') + (r.fit ? row('unlocked', 'Blink’s ' + esc(r.fit.toLowerCase())) : '') + (r.weekWon ? row('week', 'challenge done') : '') +
      '</div></div><div class="week">' + weekHtml() + '</div></div>';
    if (S.calm) {
      $$('.res-con .rl.kv', main).forEach(x => { if (/^(xp|streak|today|quest|bonus|freeze|level|unlocked|combo)$/.test($('span', x).textContent)) x.remove(); });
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
    const puzzle = !PUZZLES.some(x => x.sol[C.lang]) ? '' : '<section class="card"><h2>Today’s puzzle</h2>' + (!pz ? '<p>Finish Unit 1 and a new puzzle will be waiting here every day.</p>'
      : puzzleSolved(C, pz) ? '<p><b>' + esc(pz.title) + '</b> is solved. A new one arrives tomorrow.</p>'
        : '<p><b>' + esc(pz.title) + '.</b> ' + esc(pz.task) + '</p><button type="button" class="key wide" data-puzzle><span>Solve it</span></button>') + '</section>';
    const rb = rebuilds(C), rbl = rb.ready[0] || rb.wait[0];
    const rebuild = !C.lessons.some(canRebuild) ? '' : '<section class="card"><h2>From a blank page</h2>' +
      (rb.ready.length ? '<p><b>' + esc(buildName(rbl.l).replace(/^./, m => m.toUpperCase())) + '</b> is ready to rebuild. No stages this time: one brief and the editor you started with. It’s the best test of whether you can build it, not only follow it.</p>' +
          '<button type="button" class="key wide" data-rebuild="' + rbl.l.id + '"><span>Rebuild it</span></button>' + (rb.ready.length > 1 ? '<p class="muted rb-more">' + plural(rb.ready.length - 1, 'more build') + ' waiting after this one.</p>' : '')
        : rb.wait.length ? '<p>A build you’ve finished comes back here a week later, to be rebuilt in one go. <b>' + esc(buildName(rbl.l).replace(/^./, m => m.toUpperCase())) + '</b> is ready in ' + plural(REBUILD_GAP - rbl.age, 'day') + '.</p>' +
          '<button type="button" class="key k2 wide" data-rebuild="' + rbl.l.id + '"><span>Rebuild it early</span></button>'
        : rb.done ? '<p>Every build you’ve finished has been rebuilt. The next one will come back a week after you finish it.</p>'
        : '<p>Finish a Build lesson, and a week later it comes back here to be rebuilt in one go: one brief, no stages.</p>') + '</section>';
    const speed = '<section class="card"><h2>Speed round</h2><p>Sixty seconds of quick-fire questions. ' + (best ? 'Your best is ' + best + '.' : 'See how many you can get.') + '</p>' +
      '<button type="button" class="key k2 wide" data-speed' + (speedPool(C).length >= 8 ? '' : ' disabled') + '><span>Start a speed round</span></button></section>';
    const notesList = term => {
      const t = (term || '').trim().toLowerCase();
      const hit = l => !t || (l.title + ' ' + l.blurb + ' ' + l.steps.filter(x => x.t === 'learn').map(x => x.h + ' ' + x.md + ' ' + (x.code || '')).join(' ')).toLowerCase().indexOf(t) >= 0;
      return C.units.map((u, ui) => {
        const ls = u.lessons.filter(l => S.done[l.id] && l.steps.some(x => x.t === 'learn') && hit(l));
        return ls.length ? '<h3 class="nu">Unit ' + (ui + 1) + ': ' + esc(u.title) + '</h3>' + ls.map(l =>
          '<button type="button" class="nrow" data-note="' + l.id + '"><b>' + esc(l.title) + '</b><small>' + esc(l.blurb) + '</small></button>').join('') : '';
      }).join('') || '<p class="muted">Nothing in your notes matches that.</p>';
    };
    const notes = !known.length ? '<p class="muted">The notes from each lesson you finish are kept here to look back on.</p>'
      : (known.length > 3 ? '<input class="tin find" type="search" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Search your notes" aria-label="Search your notes">' : '') + '<div class="nlist">' + notesList('') + '</div>';
    main.innerHTML = '<div class="page"><h1 class="vh">Practise</h1>' + langSeg(C.id, 'data-c') + puzzle +
      '<section class="card"><h2>Review</h2>' + review + '<button type="button" class="key wide" data-review' + (known.length ? '' : ' disabled') + '><span>' + (due || !known.length ? 'Start review' : 'Practise anyway') + '</span></button>' +
      (weak ? '<button type="button" class="key k2 wide" data-weak><span>Fix ' + plural(weak, 'weak spot') + '</span></button>' : '') + '</section>' + rebuild + speed +
      (SAMPLE && C.lang !== 'html' ? '<section class="card"><h2>Fresh challenge</h2><p>A new coding task, written on the spot to fit what you’ve covered so far. Claude writes it, so it counts towards your Claude usage.</p>' +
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

  /* ───────── playground ───────── */
  let pgT = 0;
  const projectsFor = lang => ALL.filter(l => l.build && typeof S.proj[l.id] === 'string' && l.course.lang === lang);
  function viewPlay() {
    renderTop();
    const lang = PG[S.pgLang] ? S.pgLang : 'py';
    main.innerHTML = '<div class="page play" data-lang="' + lang + '"><div class="pane-l"><div class="vh-row"><h1 class="vh">Playground</h1><span class="vh-acts">' + (projectsFor(lang).length ? '<button type="button" class="key sm k2" data-projects>Projects</button>' : '') + '<button type="button" class="key sm k2" data-ideas>Ideas</button></span></div><p class="lead">' + (isTerm(lang) && !S.script ? 'Type any command you like. Nothing in here is marked.' : 'Write anything you like. Nothing in here is marked.') + '</p>' + langSeg(lang, 'data-pl') + pjCard(lang) + '</div><div class="pane-r"><div class="ed-host"></div><div class="con-host"></div></div></div>';
    const pjc = $('.pj-card', main); if (pjc) pjc.addEventListener('click', tickTap);
    // in a terminal course the Playground is a terminal: what is kept is the session, which is the same text as the script it used to be
    const bench = Bench($('.ed-host', main), $('.con-host', main), {
      cf: lang === 'cf' ? { vars: { SHOP_NAME: 'Tea Shop' }, kv: { STORE: { greeting: 'Hello from KV' } } } : null,
      start: '', fresh: 'A fresh start', long: true, onSwap: () => { const p = $('.lead', main); if (p) p.textContent = S.script ? 'Write anything you like. Nothing in here is marked.' : 'Type any command you like. Nothing in here is marked.'; },
      value: S.pg[lang], lang: lang, file: 'playground.' + K.LANG[lang].ext, min: 8, max: 16,
      idle: isSql(lang) ? 'The tables are games, studios and sales. Press Run to see the answer.' : '',
      onChange: v => { S.pg[lang] = v; clearTimeout(pgT); pgT = setTimeout(() => save(false), 600); },
      afterRun: (code, r, con) => {
        save(true); if (code.trim()) questEvent('play', 1, true);
        if (SAMPLE && code.trim()) con.action('Explain', () => askTutor(lang, 'They are experimenting freely in the playground.\nTheir code:\n```\n' + code + '\n```\n' +
          (r.err ? 'It crashed with: ' + r.err + '\nExplain what caused the error and how to fix it.' : (lang === 'html' ? '' : 'It showed:\n' + (r.screen || '(nothing)') + '\n') + 'Briefly explain what the code does, and suggest one small thing to try next.')));
      }
    });
    $('.seg2', main).onclick = e => {
      if (e.target.closest('[data-more]')) { courseSheet({ title: 'Choose a language', lead: 'The Playground keeps what you’ve written in each one.', langs: true, sel: (canon(lang) || {}).id, pick: c => { if (c.lang !== lang) { S.pgLang = c.lang; save(false); go('play'); } } }); return; }
      const b = e.target.closest('[data-pl]'); if (!b || b.dataset.pl === lang) return;
      S.pgLang = b.dataset.pl; save(false); go('play');
    };
    const pjb = $('[data-projects]', main);
    if (pjb) pjb.onclick = () => {
      const list = projectsFor(lang);
      const sh = openSheet('<h3>Your projects</h3><div class="sh-t"><p>Everything you’ve built in the Build lessons is kept here. Open one to run it, change it or carry on with it.</p></div><div class="ideas">' +
        list.map(l => '<button type="button" class="nrow" data-proj="' + l.id + '"><b>' + esc(l.title.replace(/^(Build|Final project|Project): /, '').replace(/^./, ch => ch.toUpperCase())) + '</b><small>' + esc(l.course.name) + ' · ' + S.proj[l.id].split('\n').length + ' lines</small></button>').join('') +
        '</div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
      sh.el.onclick = e => {
        const b = e.target.closest('[data-proj]'); if (!b) return;
        const code = S.proj[b.dataset.proj], now = (S.pg[lang] || '').trim();
        const load = () => { S.pg[lang] = code; save(false); go('play'); toast('Project opened'); };
        if (!now || now === code.trim() || now === (PG[lang] || '').trim()) { sh.close(); load(); return; }
        sh.el.innerHTML = '<h3>Replace what’s in the Playground?</h3><div class="sh-t"><p>Opening this project replaces the code that’s there now.</p></div><div class="acts"><button type="button" class="key k2" data-close>Cancel</button><button type="button" class="key wide" data-yes>Open it</button></div>';
        $('[data-yes]', sh.el).onclick = () => { sh.close(); load(); };
      };
    };
    $('[data-ideas]', main).onclick = () => {
      const sh = openSheet('<h3>Ideas to try</h3><div class="sh-t"><p>' + (bench.term ? 'Pick one to run it in the terminal, then carry on from where it leaves off. It replaces what’s there now.' : 'Pick one to load it into the editor, then change it and see what happens. It replaces what’s there now.') + '</p></div><div class="ideas">' +
        IDEAS[lang].map((d, i) => '<button type="button" class="nrow" data-idea="' + i + '"><b>' + esc(d[0]) + '</b><small>' + esc(d[1]) + '</small></button>').join('') +
        '</div><div class="acts"><button type="button" class="key k2 wide" data-close>Close</button></div>');
      sh.el.onclick = e => { const b = e.target.closest('[data-idea]'); if (!b) return; sh.close(); bench.ed.set(IDEAS[lang][+b.dataset.idea][2]); main.scrollTop = 0; };
    };
  }
  const IDEAS = {
    cw: [
      ['A half adder', 'Add two bits, and see the sum and the carry', 'inputs a b\ns = XOR a b\nc = AND a b\n'],
      ['A letter in lights', 'Eight lights make a byte, and a byte can be a letter', 'b7 = 0\nb6 = 1\nb5 = 0\nb4 = 0\nb3 = 1\nb2 = 0\nb1 = 1\nb0 = 1\n'],
      ['A bit that remembers', 'Two NOR gates feeding each other: a latch', 'inputs s r\ntry 10 00 01 00\nq = NOR r qn\nqn = NOR s q\n'],
      ['Count down', 'A program for the CPU, with a loop', 'loop: LOAD n\nJUMPZ done\nOUT\nSUB one\nSTORE n\nJUMP loop\ndone: HALT\nn: DATA 5\none: DATA 1\n'],
      ['Inside the CPU', 'The program as numbers in memory, and the registers after each step', 'listing\ntrace\nLOAD x\nADD y\nOUT\nHALT\nx: DATA 7\ny: DATA 5\n']
    ],
    mpy: [
      ['Blink', 'The Pico’s own LED, on and off for ever', 'from machine import Pin\nimport time\n\nled = Pin("LED", Pin.OUT)\nwhile True:\n    led.toggle()\n    time.sleep(0.5)\n'],
      ['Follow the button', 'The red LED is on while the button is held', 'from machine import Pin\nimport time\n\nled = Pin(15, Pin.OUT)\nbutton = Pin(16, Pin.IN, Pin.PULL_UP)\nwhile True:\n    led.value(button.value() == 0)\n    time.sleep_ms(10)\n'],
      ['Read the light', 'Print the light sensor once a second', 'from machine import ADC\nimport time\n\nlight = ADC(26)\nwhile True:\n    print(light.read_u16())\n    time.sleep(1)\n'],
      ['Turn the knob', 'The knob sets how bright the red LED is', 'from machine import Pin, ADC, PWM\nimport time\n\nknob = ADC(27)\nled = PWM(Pin(15), freq=1000)\nwhile True:\n    led.duty_u16(knob.read_u16())\n    time.sleep_ms(100)\n'],
      ['A tune', 'Three notes on the buzzer', 'from machine import Pin, PWM\nimport time\n\nbuzzer = PWM(Pin(18))\nfor hz in [262, 330, 392]:\n    buzzer.freq(hz)\n    buzzer.duty_u16(32768)\n    time.sleep(0.4)\nbuzzer.duty_u16(0)\n'],
      ['A screen', 'The temperature, on the display', 'from machine import Pin, I2C\nfrom ssd1306 import SSD1306_I2C\nimport time\n\ni2c = I2C(0, sda=Pin(4), scl=Pin(5))\noled = SSD1306_I2C(128, 64, i2c)\nwhile True:\n    data = i2c.readfrom_mem(0x18, 0x05, 2)\n    temp = (data[0] & 0x0F) * 16\n    temp += data[1] / 16\n    oled.fill(0)\n    oled.text("Temp", 0, 0)\n    words = str(round(temp, 1)) + " C"\n    oled.text(words, 0, 16)\n    oled.show()\n    time.sleep(0.5)\n'],
      ['A wave', 'The servo, from one end to the other and back', 'from machine import Pin, PWM\nimport time\n\nservo = PWM(Pin(17), freq=50)\nfor ns in [500_000, 2_500_000, 500_000]:\n    servo.duty_ns(ns)\n    time.sleep(1)\n'],
      ['A rainbow', 'Seven colours along the LED strip', 'from machine import Pin\nfrom neopixel import NeoPixel\n\nnp = NeoPixel(Pin(22), 8)\ncolours = [(40, 0, 0), (40, 15, 0), (40, 40, 0),\n           (0, 40, 0), (0, 0, 40), (15, 0, 40),\n           (30, 0, 30), (0, 0, 0)]\nfor i in range(8):\n    np[i] = colours[i]\nnp.write()\n'],
      ['Where am I?', 'Sentences from the GPS, once it has a fix', 'from machine import Pin, UART\n\ngps = UART(0, baudrate=9600, tx=Pin(0),\n           rx=Pin(1), timeout=1000)\nwhile True:\n    line = gps.readline()\n    if line and line.startswith(b"$GPRMC"):\n        print(line.decode().strip())\n'],
      ['A log that lasts', 'Light readings in a CSV file on the Pico’s drive', 'from machine import ADC\nimport time\n\nlight = ADC(26)\nwith open("light.csv", "w") as f:\n    f.write("seconds,light\\n")\nfor s in range(5):\n    reading = light.read_u16()\n    with open("light.csv", "a") as f:\n        f.write(f"{s},{reading}\\n")\n    time.sleep(1)\nwith open("light.csv") as f:\n    print(f.read())\n'],
      ['On the Wi-Fi', 'Join HomeWiFi, then fetch the weather', 'import network\nimport time\nimport requests\nfrom secrets import SSID, PASSWORD\n\nwlan = network.WLAN(network.STA_IF)\nwlan.active(True)\nwlan.connect(SSID, PASSWORD)\nwhile not wlan.isconnected():\n    time.sleep(0.1)\nprint("Connected", wlan.ipconfig("addr4")[0])\nURL = "http://weather.example/now.json"\nr = requests.get(URL)\nprint(r.json())\nr.close()\n'],
      ['Two at once', 'Two LEDs at their own speeds, as asyncio tasks', 'import asyncio\nfrom machine import Pin\n\nasync def blink(led, every):\n    while True:\n        led.toggle()\n        await asyncio.sleep(every)\n\nasync def main():\n    asyncio.create_task(blink(Pin(15, Pin.OUT), 0.5))\n    asyncio.create_task(blink(Pin(13, Pin.OUT), 0.2))\n    while True:\n        await asyncio.sleep(1)\n\nasyncio.run(main())\n']
    ],
    win: [
      ['Who and where', 'The PC’s name, who’s signed in, and its address', 'hostname\nwhoami\nver\nipconfig\n'],
      ['Test the network', 'From the PC outwards, in order', 'ipconfig\nping -n 2 127.0.0.1\nping -n 2 192.168.1.1\nping -n 2 1.1.1.1\nping -n 2 www.loop.example\n'],
      ['What’s running', 'The programs using the most memory', 'tasklist /fi "memusage gt 100000"\nsysteminfo | find "Memory"\n'],
      ['Tidy a folder', 'A folder, a copy, and a look', 'cd Documents\nmkdir Old\ncopy notes.txt Old\ndir Old\n'],
      ['PowerShell', 'Objects: filtered, sorted and laid out', 'powershell\nGet-Service | Where-Object Status -eq Stopped\nGet-Process | Sort-Object WS -Descending | Select-Object -First 5\nGet-NetIPConfiguration\n']
    ],
    rs: [
      ['Wake the router up', 'Give it a name and an address, and switch its interface on', 'enable\nconfigure terminal\nhostname R1\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\nend\nshow ip interface brief\nping 192.168.1.10\n'],
      ['Ask for help', 'Put ? after anything to see what can come next', 'enable\n?\nshow ?\nconfigure terminal\ninterface ?\n'],
      ['Ping the office', 'Bring the router up, then reach the PCs on both sides', 'enable\nconfigure terminal\ninterface g0/0\nip address 192.168.1.1 255.255.255.0\nno shutdown\ninterface g0/1\nip address 192.168.2.1 255.255.255.0\nno shutdown\nend\nping 192.168.1.10\nping 192.168.2.10\nshow ip route\n'],
      ['Save, restart, check', 'See what a restart keeps, and what it loses', 'enable\nconfigure terminal\nhostname R1\nend\ncopy running-config startup-config\nconfigure terminal\nhostname LOST\nend\nreload\nno\nenable\nshow running-config | include hostname\n']
    ],
    sh: [
      ['Look around', 'See what’s on the machine', 'pwd\nls -l\nls -a\ncat notes.txt\ncat /etc/os-release\n'],
      ['Count things', 'Pipes that turn a log into a summary', "cut -d' ' -f3 /var/log/app.log | sort | uniq -c | sort -rn\n"],
      ['Install something', 'Add a program, then use it', 'sudo apt install cowsay\ncowsay "I live in a terminal"\n'],
      ['A tiny script', 'Write a script, make it runnable, and run it', 'echo \'echo "Hello from my script"\' > hi.sh\nchmod +x hi.sh\n./hi.sh\n']
    ],
    net: [
      ['Who am I?', 'This machine’s addresses, private and public', 'ip addr\nip route\ncurl ifconfig.me\n'],
      ['Follow a request', 'Name to address, then the route there', 'nslookup loop.example\ntraceroute loop.example\ncurl -I https://loop.example\n'],
      ['What’s on my network?', 'The devices this machine has seen', 'ip neigh\nping -c 2 printer.home\n']
    ],
    sec: [
      ['Fingerprints', 'A tiny change gives a completely different hash', 'echo -n "password" | sha256sum\necho -n "Password" | sha256sum\n'],
      ['Secret message', 'Encoding is not encryption', 'echo "Meet at noon" | base64\necho "TWVldCBhdCBub29uCg==" | base64 -d\n'],
      ['What’s listening?', 'The doors this machine has open', 'ss -tln\nsudo ufw status\n']
    ],
    pc: [
      ['Office PC', 'A quiet build with no graphics card', 'cpu: am5-6\nboard: am5-matx\nram: ddr5-16\nstorage: nvme-1000\npsu: 450\ncase: matx\n'],
      ['Gaming PC', 'A mid-range card needs more power', 'cpu: am5-8\nboard: am5-atx\nram: ddr5-32\ngpu: mid\nstorage: nvme-2000\npsu: 650\ncase: atx\ncooler: tower\n'],
      ['What’s in the shop?', 'List the options for any part', 'cpu: ?\ngpu: ?\npsu: ?\n'],
      ['Firmware settings', 'Memory speed, Windows 11 and virtual machines', 'cpu: am5-8\nboard: am5-atx\nram: ddr5-32\nstorage: nvme-1000\npsu: 550\ncase: atx\ncooler: tower\nexpo: on\ntpm: on\nsecureboot: on\nvirtualisation: on\n']
    ],
    tsql: [
      ['A variable and a query', 'Change one value and the report follows', "DECLARE @max INT = 15;\n\nSELECT title, price\nFROM games\nWHERE price <= @max\nORDER BY price;\n\nPRINT CONCAT('Games at ', @max, ' or under');\n"],
      ['A counting loop', 'WHILE, with a running total', "DECLARE @i INT = 1, @total INT = 0;\n\nWHILE @i <= 5\nBEGIN\n  SET @total += @i;\n  SET @i += 1;\nEND\n\nPRINT CONCAT('1 to 5 adds up to ', @total);\n"],
      ['A procedure', 'Save a query, then call it twice', "CREATE PROCEDURE GamesByGenre\n  @genre NVARCHAR(50)\nAS\nBEGIN\n  SELECT title, price\n  FROM games\n  WHERE genre = @genre\n  ORDER BY price;\nEND;\nGO\n\nEXEC GamesByGenre 'Puzzle';\nEXEC GamesByGenre @genre = 'Racing';\n"]
    ],
    cf: [
      ['Two routes', 'Different answers for different addresses', '// try: GET /\n// try: GET /about\n// try: GET /nope\n\nexport default {\n  async fetch(request) {\n    const url = new URL(request.url);\n    if (url.pathname === "/") {\n      return new Response("Home");\n    }\n    if (url.pathname === "/about") {\n      return new Response("About us");\n    }\n    return new Response("Not found", { status: 404 });\n  },\n};\n'],
      ['A visit counter', 'Remember a number in KV', '// try: GET /\n// try: GET /\n// try: GET /\n\nexport default {\n  async fetch(request, env) {\n    const old = await env.STORE.get("visits");\n    const visits = Number(old || 0) + 1;\n    await env.STORE.put("visits", String(visits));\n    return new Response("Visit number " + visits);\n  },\n};\n'],
      ['An echo', 'Send back whatever a POST sends', '// try: POST /\n\nexport default {\n  async fetch(request) {\n    if (request.method !== "POST") {\n      return new Response("Send a POST", { status: 405 });\n    }\n    return Response.json({ method: request.method, at: new URL(request.url).pathname });\n  },\n};\n']
    ],
    next: [
      ['Two pages and a menu', 'A layout with links that stay put', "// app/layout.js\nimport Link from 'next/link';\n\nexport default function RootLayout({ children }) {\n  return (\n    <html lang=\"en\">\n      <body>\n        <nav>\n          <Link href=\"/\">Home</Link>{\" \"}\n          <Link href=\"/about\">About</Link>\n        </nav>\n        {children}\n      </body>\n    </html>\n  );\n}\n\n// app/page.js\nexport default function Home() {\n  return <h1>Home</h1>;\n}\n\n// app/about/page.js\nexport default function About() {\n  return <h1>About us</h1>;\n}\n"],
      ['Any name you like', 'One file that answers many addresses', "// app/page.js\nimport Link from 'next/link';\n\nexport default function Home() {\n  return <Link href=\"/hello/world\">Say hello</Link>;\n}\n\n// app/hello/[name]/page.js\nexport default async function Hello({ params }) {\n  const { name } = await params;\n  return <h1>Hello, {name}</h1>;\n}\n"],
      ['Your own API', 'A route handler and a page that reads it', "// app/api/time/route.js\nexport async function GET() {\n  return Response.json({ day: \"Monday\" });\n}\n\n// app/page.js\nexport default async function Home() {\n  const res = await fetch(\"http://localhost:3000/api/time\");\n  const data = await res.json();\n  return <h1>Today is {data.day}</h1>;\n}\n"]
    ],
    git: [
      ['Three commits', 'Build up a short history and read it back', 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add menu"\necho "Jam" >> menu.txt\ngit commit -am "Add jam"\necho "Open 9 to 5" > hours.txt\ngit add .\ngit commit -m "Add hours"\ngit log --oneline\n'],
      ['A branch and a merge', 'Work on the side, then bring it back', 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add menu"\ngit switch -c drinks\necho "Cola" >> menu.txt\ngit commit -am "Add cola"\ngit switch main\ngit merge drinks\ngit log --oneline\n'],
      ['A conflict', 'Two branches change the same line', 'git init\necho "Tea" > menu.txt\ngit add .\ngit commit -m "Add menu"\ngit switch -c hot\necho "Coffee" > menu.txt\ngit commit -am "Coffee"\ngit switch main\necho "Juice" > menu.txt\ngit commit -am "Juice"\ngit merge hot\ncat menu.txt\n']
    ],
    xl: [
      ['Shopping total', 'Add up a column, then work out the average', 'A1: Item\nB1: Price\nA2: Tea\nB2: 3\nA3: Jam\nB3: 2\nA4: Milk\nB4: 1.5\nA5: Total\nB5: =SUM(B2:B4)\nA6: Average\nB6: =ROUND(AVERAGE(B2:B4), 2)\n'],
      ['Pass or fail', 'An IF in every row', 'A1: Name\nB1: Mark\nC1: Result\nA2: Ann\nB2: 72\nC2: =IF(B2>=50, "Pass", "Fail")\nA3: Bo\nB3: 41\nC3: =IF(B3>=50, "Pass", "Fail")\nA4: Passes\nB4: =COUNTIF(C2:C3, "Pass")\n'],
      ['Price lookup', 'Find a price by typing a name', 'A1: Item\nB1: Price\nA2: Tea\nB2: 3\nA3: Jam\nB3: 2\nA5: Find\nB5: Jam\nA6: Price\nB6: =XLOOKUP(B5, A2:A3, B2:B3, "Not sold")\n']
    ],
    jsx: [
      ['Counter', 'A button that counts its presses', "import { useState } from 'react';\n\nexport default function App() {\n  const [count, setCount] = useState(0);\n  return (\n    <div>\n      <p>{count}</p>\n      <button onClick={() => setCount(count + 1)}>Add</button>\n      <button onClick={() => setCount(0)}>Reset</button>\n    </div>\n  );\n}\n"],
      ['Name badge', 'A box that greets whoever types', "import { useState } from 'react';\n\nexport default function App() {\n  const [name, setName] = useState(\"\");\n  return (\n    <div>\n      <input value={name}\n        onChange={(e) => setName(e.target.value)}\n        placeholder=\"Your name\" />\n      <h2>Hello, {name || \"you\"}!</h2>\n    </div>\n  );\n}\n"],
      ['Shopping list', 'Add items and watch the list grow', "import { useState } from 'react';\n\nexport default function App() {\n  const [text, setText] = useState(\"\");\n  const [items, setItems] = useState([\"Tea\"]);\n\n  function add() {\n    if (text === \"\") return;\n    setItems([...items, text]);\n    setText(\"\");\n  }\n\n  return (\n    <div>\n      <input value={text}\n        onChange={(e) => setText(e.target.value)} />\n      <button onClick={add}>Add</button>\n      <ul>\n        {items.map((item, i) => <li key={i}>{item}</li>)}\n      </ul>\n    </div>\n  );\n}\n"]
    ],
    sql: [
      ['Price list', 'Every game, cheapest first', 'SELECT title, price FROM games\nORDER BY price;\n'],
      ['Genre summary', 'Count and average price for each genre', 'SELECT genre, COUNT(*) AS number,\n       AVG(price) AS average\nFROM games\nGROUP BY genre;\n'],
      ['Who made what', 'Join the games to their studios', 'SELECT games.title, studios.name\nFROM games\nLEFT JOIN studios\n  ON games.studio_id = studios.id;\n'],
      ['Your own table', 'Create a table, fill it and query it', "CREATE TABLE films (title TEXT, year INTEGER);\nINSERT INTO films VALUES\n  ('Night Train', 1999),\n  ('Slow Tide', 2010);\nSELECT * FROM films\nORDER BY year;\n"]
    ],
    html: [
      ['Business card', 'A styled card with a name and a job', '<style>\n  .card {\n    border: 2px solid teal;\n    border-radius: 12px;\n    padding: 16px;\n    font-family: sans-serif;\n    text-align: center;\n  }\n  h1 { color: teal; }\n</style>\n<div class="card">\n  <h1>Your Name</h1>\n  <p>Learner of code</p>\n</div>\n'],
      ['Traffic lights', 'Three coloured circles made with CSS', '<style>\n  .light {\n    width: 50px;\n    height: 50px;\n    border-radius: 50%;\n    margin: 8px;\n  }\n  .red { background-color: crimson; }\n  .amber { background-color: orange; }\n  .green { background-color: seagreen; }\n</style>\n<div class="light red"></div>\n<div class="light amber"></div>\n<div class="light green"></div>\n'],
      ['Photo row', 'Pictures side by side with flex', '<style>\n  .row { display: flex; gap: 12px; }\n</style>\n<div class="row">\n  <img src="cat.png" alt="A cat" width="70">\n  <img src="dog.png" alt="A dog" width="70">\n  <img src="sun.png" alt="The sun" width="70">\n</div>\n'],
      ['Recipe', 'Headings, lists and some emphasis', '<h1>Cheese on toast</h1>\n<p>Ready in <strong>five</strong> minutes.</p>\n<h2>You need</h2>\n<ul>\n  <li>Bread</li>\n  <li>Cheese</li>\n</ul>\n<h2>Method</h2>\n<ol>\n  <li>Toast one side</li>\n  <li>Add cheese and grill</li>\n</ol>\n']
    ],
    py: [
      ['Guess the number', 'A game that uses random, input and a while loop', 'import random\n\nsecret = random.randint(1, 20)\nguess = 0\ntries = 0\nwhile guess != secret:\n    guess = int(input("Guess 1 to 20: "))\n    tries += 1\n    if guess < secret:\n        print("Too low")\n    elif guess > secret:\n        print("Too high")\nprint("Got it in", tries, "tries")\n'],
      ['Times table', 'Ask for a number and print its table', 'n = int(input("Which table? "))\nfor i in range(1, 13):\n    print(i, "x", n, "=", i * n)\n'],
      ['Bill splitter', 'Share a bill, with a tip, between friends', 'bill = float(input("Bill total? "))\npeople = int(input("How many people? "))\ntip = bill * 0.1\neach = (bill + tip) / people\nprint("Tip:", round(tip, 2))\nprint("Each pays:", round(each, 2))\n'],
      ['Text banner', 'Put a frame of stars around any message', 'text = input("Message? ")\nedge = "*" * (len(text) + 4)\nprint(edge)\nprint("*", text, "*")\nprint(edge)\n'],
      ['Dice tally', 'Roll a dice 60 times and count each face', 'import random\n\ncounts = {}\nfor roll in range(60):\n    face = random.randint(1, 6)\n    if face in counts:\n        counts[face] += 1\n    else:\n        counts[face] = 1\nfor face in sorted(counts):\n    print(face, "#" * counts[face])\n']
    ],
    lua: [
      ['Times table', 'Print any times table with a loop', 'local n = 7\nfor i = 1, 12 do\n  print(i .. " x " .. n .. " = " .. i * n)\nend\n'],
      ['A shopping list', 'A table of items, with a loop that adds up the cost', 'local basket = {\n  { name = "tea", price = 3 },\n  { name = "jam", price = 2 },\n  { name = "bread", price = 1.5 },\n}\n\nlocal total = 0\nfor _, item in ipairs(basket) do\n  print(item.name, item.price)\n  total = total + item.price\nend\nprint("Total:", total)\n'],
      ['Count the words', 'How often each word appears in a sentence', 'local text = "the cat sat on the mat"\nlocal counts = {}\nfor word in text:gmatch("%a+") do\n  counts[word] = (counts[word] or 0) + 1\nend\nprint("the:", counts["the"])\nprint("cat:", counts["cat"])\n'],
      ['Guess the number', 'Type your guesses into the console', 'local secret = 42\nlocal tries = 0\nwhile true do\n  io.write("Your guess: ")\n  local guess = tonumber(io.read())\n  tries = tries + 1\n  if guess == secret then\n    print("Got it in " .. tries .. "!")\n    break\n  elseif guess and guess < secret then\n    print("Higher")\n  else\n    print("Lower")\n  end\nend\n'],
    ],
    ts: [
      ['A typed shopping list', 'A Record of prices, and a basket that only takes what is on sale', 'type Item = "tea" | "milk" | "jam";\nconst prices: Record<Item, number> = { tea: 3, milk: 1, jam: 2 };\nconst basket: Item[] = ["tea", "jam", "milk", "tea"];\nlet total = 0;\nfor (const item of basket) {\n  total += prices[item];\n}\nconsole.log("Total:", total);\n'],
      ['Shapes', 'A union of shapes, and a switch that handles each', 'type Shape =\n  | { kind: "circle"; r: number }\n  | { kind: "square"; side: number };\n\nfunction area(s: Shape): number {\n  switch (s.kind) {\n    case "circle": return Math.PI * s.r ** 2;\n    case "square": return s.side ** 2;\n  }\n}\n\nconsole.log(area({ kind: "square", side: 3 }));\nconsole.log(area({ kind: "circle", r: 1 }).toFixed(2));\n'],
      ['Break a type on purpose', 'See what TypeScript says, then fix it', 'type Film = { title: string; year: number };\n\nconst up: Film = { title: "Up", year: "2009" };\nconsole.log(up.title, up.year);\n'],
      ['A box for anything', 'A generic function that works with any type', 'function firstOf<T>(items: T[]): T | undefined {\n  return items[0];\n}\n\nconsole.log(firstOf([3, 1, 2]));\nconsole.log(firstOf(["tea", "jam"]));\nconsole.log(firstOf([]));\n']
    ],
    js: [
      ['Times table', 'Print any times table with a loop', 'const n = 7;\nfor (let i = 1; i <= 12; i++) {\n  console.log(`${i} x ${n} = ${i * n}`);\n}\n'],
      ['FizzBuzz', 'The classic interview puzzle, in full', 'for (let n = 1; n <= 30; n++) {\n  if (n % 15 === 0) {\n    console.log("FizzBuzz");\n  } else if (n % 3 === 0) {\n    console.log("Fizz");\n  } else if (n % 5 === 0) {\n    console.log("Buzz");\n  } else {\n    console.log(n);\n  }\n}\n'],
      ['Shopping list', 'An object of prices and an array for the basket', 'const prices = { tea: 3, milk: 1, jam: 2 };\nconst basket = ["tea", "jam", "milk", "tea"];\nlet total = 0;\nfor (const item of basket) {\n  console.log(item, prices[item]);\n  total += prices[item];\n}\nconsole.log("Total:", total);\n'],
      ['Temperature table', 'Convert Celsius to Fahrenheit in steps of five', 'for (let c = 0; c <= 40; c += 5) {\n  const f = c * 9 / 5 + 32;\n  console.log(`${c}C is ${f}F`);\n}\n'],
      ['Word counter', 'Split a sentence and measure each word', 'const text = "little and often beats cramming";\nconst words = text.split(" ");\nconsole.log(words.length, "words");\nfor (const w of words) {\n  console.log(w, w.length);\n}\n']
    ]
  };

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

  /* ───────── things of the learner's own ─────────
     A running project (one stage for each unit) and a "Try it for real" card (one for each unit from Level 2 upwards), both ticked off by the learner;
     a search across every lesson and teaching card; a challenge for the week; outfits for Blink; text size and contrast; and a certificate for each level.
     The words for the projects and cards are in ext-zzyours.js and ext-zzyours2.js. */
  ICON.find = ico('<circle cx="10.5" cy="10.5" r="6.2"/><path d="m15.2 15.2 4.8 4.8"/>', 18);
  ICON.proj = ico('<path d="M12 3.2 19.8 7.4v9.2L12 20.8l-7.8-4.2V7.4z"/><path d="M4.2 7.4 12 11.6l7.8-4.2M12 11.6v9.2"/>', 18);
  ICON.real = ico('<rect x="3" y="4.5" width="18" height="12" rx="2.4"/><path d="M8.5 20.3h7M12 16.5v3.8"/>', 18);
  ICON.cert = ico('<circle cx="12" cy="9.2" r="5.6"/><path d="M8.8 13.8 7.6 21l4.4-2.4 4.4 2.4-1.2-7.2"/>', 18);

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
  function helloScreen() {
    const C = cur(), nx = nextLesson(C), part = dayPart(new Date().getHours()), st = streak(), tx = todayXp(), due = dueCount(C), form = formSay(), asleep = daysAway() >= 3;
    const who = S.name ? esc(S.name.trim().split(/\s+/)[0]) : '';
    const head = part === 'night' ? (who ? 'Still up, ' + who + '?' : 'Hello, night owl') : (part === 'evening' ? 'Good evening' : part === 'afternoon' || part === 'midday' ? 'Good afternoon' : 'Good morning') + (who ? ', ' + who : '');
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
    if (asleep) setTimeout(() => { const b = $('.blink', sh.el); if (b) b.className = b.className.replace('sleepy', 'happy wake'); }, 1300);
    S.hi = Date.now();
    try { sessionStorage.setItem('loop.hi', '1'); } catch (e) { /* see helloDue */ }
    save(true);
    try { $('[data-next]', sh.el).focus({ preventScroll: true }); } catch (e) { }
  }
  const helloMaybe = back => { if (helloDue(back)) helloScreen(); };
  /* ───────── start ───────── */
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.ctrlKey || e.metaKey) return;
    const t = e.target.tagName;
    if (t === 'TEXTAREA' || t === 'INPUT' || t === 'BUTTON' || !$('#sheet').hidden) return;
    const b = $('#foot .key.wide'); if (b && !b.disabled) { e.preventDefault(); b.click(); }
  });
  let lastDay = dkey(), obSheet = null;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && dkey() !== lastDay) { lastDay = dkey(); settle(); if (view === 'home' || view === 'stats' || view === 'practice') go(view); }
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
  settle();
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
  initCloud();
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
  window.__loop = { term: () => termNow && termNow.box.isConnected ? termNow : null, hello: () => helloScreen(), merge: R => { mergeState(R); return S; }, tidy: tidy, weekly: weekly, look: applyLook, finishNow: () => { if (L) { L.queue = []; finish(); } }, pwa: () => ({ on: PWA, standalone: standalone(), canPrompt: !!installEvt }), state: () => S, go: go, run: runCode, tier: () => engineTier, L: () => L, view: () => view, start: id => startLesson(ALL.find(l => l.id === id)), lessons: () => ALL.map(l => l.id), checkHtml: checkHtml, checkJsx: checkJsx, mountJsx: mountJsx, checkNext: checkNext, mountNext: mountNext, Editor: Editor, rebuild: { can: canRebuild, start: startRebuild, list: rebuilds, step: rebuildStep }, openTest: (id, code) => { const l = ALL.find(x => x.id === id), lang = l.course.lang, st = l.steps.find(x => x.t === 'open'); return (isRx(lang) ? Promise.resolve({}) : runCode(lang, code, lang === 'cf' ? cfOf(st, st.reqs) : st.setup ? { setup: st.setup } : {})).then(r => openTest(lang, st, code, r)); }, all: () => ALL,
    settle: () => { note = null; settle(); return note; }, streak: streak, review: startReview, weak: startWeak, quests: quests,
    puzzle: () => todaysPuzzle(cur()), bonus: () => traceBonus(cur()), speed: () => SP, speedPool: () => speedPool(cur()).length };
})();

